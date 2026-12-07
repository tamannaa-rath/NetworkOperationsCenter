<#
  RBAC smoke test for the NOC backend.

  Before running:
    1. Fresh DB:  docker compose down -v ; docker compose up -d      (repo root)
    2.            npm run migrate ; npm run seed                      (backend/)
    3. Server:    npm run dev                                         (backend/, separate terminal)

  Run from backend/:
    powershell -ExecutionPolicy Bypass -File .\tests\rbac-test.ps1
    powershell -ExecutionPolicy Bypass -File .\tests\rbac-test.ps1 -RegisterMode public

  Expected permissions:
    GET    /api/devices        admin, operator, viewer
    POST   /api/devices        admin, operator
    DELETE /api/devices/:id    admin
    GET    /api/audit-logs     admin
    GET    /api/users          admin
    POST   /api/auth/register  -RegisterMode admin-only : admin only
                               -RegisterMode public     : anyone, no token

    To run it from backend/ in the VS Code terminal, with the server running in another terminal:
    powershell -ExecutionPolicy Bypass -File .\tests\rbac-test.ps1

    What to expect right now:
    - In admin-only mode, the viewer and operator register checks will fail until you add authorize("admin") to the register route.
    - If you pick public registration, remove authenticate from that route and run with -RegisterMode public.

    
#>

param(
  [string]$BaseUrl = "http://localhost:3000",
  [string]$Password = "ChangeMe123!",
  [ValidateSet("admin-only", "public")]
  [string]$RegisterMode = "admin-only"
)

$script:Pass = 0
$script:Fail = 0

function Invoke-Api {
  param([string]$Method, [string]$Path, [string]$Token, $Body)
  $headers = @{}
  if ($Token) { $headers.Authorization = "Bearer $Token" }
  $params = @{ Uri = "$BaseUrl$Path"; Method = $Method; Headers = $headers; UseBasicParsing = $true; ErrorAction = "Stop" }
  if ($null -ne $Body) { $params.Body = ($Body | ConvertTo-Json); $params.ContentType = "application/json" }
  try {
    $r = Invoke-WebRequest @params
    return [pscustomobject]@{ Status = [int]$r.StatusCode; Body = $r.Content }
  } catch {
    $resp = $_.Exception.Response
    if (-not $resp) { return [pscustomobject]@{ Status = 0; Body = $_.Exception.Message } }
    return [pscustomobject]@{ Status = [int]$resp.StatusCode; Body = $_.ErrorDetails.Message }
  }
}

function Expect {
  param([string]$Label, $Result, [string]$Expected)   # "200", "401", "403", or "2xx"
  if ($Expected -eq "2xx") { $ok = $Result.Status -ge 200 -and $Result.Status -lt 300 }
  else { $ok = $Result.Status -eq [int]$Expected }
  if ($ok) {
    $script:Pass++
    Write-Host "PASS  $Label -> $($Result.Status)" -ForegroundColor Green
  } else {
    $script:Fail++
    Write-Host "FAIL  $Label -> got $($Result.Status), expected $Expected" -ForegroundColor Red
    if ($Result.Body) { Write-Host "      $($Result.Body)" -ForegroundColor DarkGray }
  }
}

function Pass-Check([string]$Msg) { $script:Pass++; Write-Host "PASS  $Msg" -ForegroundColor Green }
function Fail-Check([string]$Msg) { $script:Fail++; Write-Host "FAIL  $Msg" -ForegroundColor Red }

function Get-Token {
  param([string]$Email, [string]$Pwd)
  $r = Invoke-Api -Method Post -Path "/api/auth/login" -Body @{ email = $Email; password = $Pwd }
  Expect "Login $Email" $r "200"
  if ($r.Status -ne 200) { return $null }
  return ($r.Body | ConvertFrom-Json).accessToken
}

function Get-Id {
  param([string]$Json)
  try { $o = $Json | ConvertFrom-Json } catch { return $null }
  if ($o.id) { return $o.id }
  if ($o.device -and $o.device.id) { return $o.device.id }
  if ($o.data -and $o.data.id) { return $o.data.id }
  return $null
}

function Test-NewUser {
  param($RegResult)
  if ($RegResult.Status -ne 201) { return }
  $regRole = ($RegResult.Body | ConvertFrom-Json).user.role
  if ($regRole -ceq "viewer") { Pass-Check "new user role is 'viewer'" }
  else { Fail-Check "new user role is '$regRole', expected 'viewer'" }
  $email = ($RegResult.Body | ConvertFrom-Json).user.email
  $newToken = Get-Token $email $Password
  if ($newToken) { Expect "GET /api/users (new user)" (Invoke-Api Get "/api/users" $newToken) "403" }
}

function Invoke-RbacTests {
  Write-Host "Target: $BaseUrl   Register mode: $RegisterMode" -ForegroundColor DarkGray

  Write-Host "`n=== 1. Authentication ===" -ForegroundColor Cyan
  Expect "GET /api/devices (no token)"  (Invoke-Api Get "/api/devices")                   "401"
  Expect "GET /api/devices (bad token)" (Invoke-Api Get "/api/devices" "not.a.real.token") "401"
  Expect "Login with wrong password"    (Invoke-Api Post "/api/auth/login" $null @{ email = "admin@noc.local"; password = "wrong-password" }) "401"

  $ADMIN    = Get-Token "admin@noc.local"    $Password
  $OPERATOR = Get-Token "operator@noc.local" $Password
  $VIEWER   = Get-Token "viewer@noc.local"   $Password

  if (-not $ADMIN) {
    Write-Host "`nAdmin login failed; stopping. Check the server terminal for the error." -ForegroundColor Red
    return
  }

  Write-Host "`n=== 2. /api/auth/me returns the right role ===" -ForegroundColor Cyan
  foreach ($pair in @(@("admin", $ADMIN), @("operator", $OPERATOR), @("viewer", $VIEWER))) {
    $role = $pair[0]; $token = $pair[1]
    if (-not $token) { Write-Host "SKIP  /me as $role (no token)" -ForegroundColor Yellow; continue }
    $r = Invoke-Api Get "/api/auth/me" $token
    Expect "GET /api/auth/me ($role)" $r "200"
    if ($r.Status -eq 200) {
      $got = ($r.Body | ConvertFrom-Json).role
      if ($got -ceq $role) { Pass-Check "role is '$got'" } else { Fail-Check "role is '$got', expected '$role'" }
    }
  }

  Write-Host "`n=== 3. Devices: read ===" -ForegroundColor Cyan
  Expect "GET /api/devices (admin)"    (Invoke-Api Get "/api/devices" $ADMIN)    "200"
  Expect "GET /api/devices (operator)" (Invoke-Api Get "/api/devices" $OPERATOR) "200"
  Expect "GET /api/devices (viewer)"   (Invoke-Api Get "/api/devices" $VIEWER)   "200"

  Write-Host "`n=== 4. Devices: create ===" -ForegroundColor Cyan
  $n = Get-Random -Minimum 2 -Maximum 250
  Expect "POST /api/devices (viewer)" (Invoke-Api Post "/api/devices" $VIEWER @{ hostname = "rbac-viewer-$n"; ip_address = "10.99.1.$n"; status = "active" }) "403"

  $opCreate = Invoke-Api Post "/api/devices" $OPERATOR @{ hostname = "rbac-operator-$n"; ip_address = "10.99.2.$n"; status = "active" }
  Expect "POST /api/devices (operator)" $opCreate "2xx"
  $opDeviceId = Get-Id $opCreate.Body

  $adCreate = Invoke-Api Post "/api/devices" $ADMIN @{ hostname = "rbac-admin-$n"; ip_address = "10.99.3.$n"; status = "active" }
  Expect "POST /api/devices (admin)" $adCreate "2xx"
  $adDeviceId = Get-Id $adCreate.Body

  Write-Host "`n=== 5. Devices: delete ===" -ForegroundColor Cyan
  if ($adDeviceId) {
    Expect "DELETE /api/devices/$adDeviceId (viewer)"   (Invoke-Api Delete "/api/devices/$adDeviceId" $VIEWER)   "403"
    Expect "DELETE /api/devices/$adDeviceId (operator)" (Invoke-Api Delete "/api/devices/$adDeviceId" $OPERATOR) "403"
    Expect "DELETE /api/devices/$adDeviceId (admin)"    (Invoke-Api Delete "/api/devices/$adDeviceId" $ADMIN)    "2xx"
  } else {
    Write-Host "SKIP  delete tests (could not read id of admin-created device)" -ForegroundColor Yellow
  }
  if ($opDeviceId) {
    Expect "DELETE /api/devices/$opDeviceId (admin, cleanup)" (Invoke-Api Delete "/api/devices/$opDeviceId" $ADMIN) "2xx"
  }

  Write-Host "`n=== 6. Audit logs (admin only) ===" -ForegroundColor Cyan
  Expect "GET /api/audit-logs (admin)"    (Invoke-Api Get "/api/audit-logs" $ADMIN)    "200"
  Expect "GET /api/audit-logs (operator)" (Invoke-Api Get "/api/audit-logs" $OPERATOR) "403"
  Expect "GET /api/audit-logs (viewer)"   (Invoke-Api Get "/api/audit-logs" $VIEWER)   "403"

  Write-Host "`n=== 7. Users (admin only) ===" -ForegroundColor Cyan
  Expect "GET /api/users (admin)"    (Invoke-Api Get "/api/users" $ADMIN)    "200"
  Expect "GET /api/users (operator)" (Invoke-Api Get "/api/users" $OPERATOR) "403"
  Expect "GET /api/users (viewer)"   (Invoke-Api Get "/api/users" $VIEWER)   "403"

  if ($RegisterMode -eq "public") {
    Write-Host "`n=== 8. Registration is public ===" -ForegroundColor Cyan
    $reg = Invoke-Api Post "/api/auth/register" $null @{ name = "RBAC Test"; email = "rbac-$(Get-Random)@noc.local"; password = $Password }
    Expect "POST /api/auth/register (no token)" $reg "201"
    Test-NewUser $reg
  } else {
    Write-Host "`n=== 8. Registration is admin-only ===" -ForegroundColor Cyan
    Expect "POST /api/auth/register (no token)" (Invoke-Api Post "/api/auth/register" $null     @{ name = "RBAC Test"; email = "rbac-$(Get-Random)@noc.local"; password = $Password }) "401"
    Expect "POST /api/auth/register (viewer)"   (Invoke-Api Post "/api/auth/register" $VIEWER   @{ name = "RBAC Test"; email = "rbac-$(Get-Random)@noc.local"; password = $Password }) "403"
    Expect "POST /api/auth/register (operator)" (Invoke-Api Post "/api/auth/register" $OPERATOR @{ name = "RBAC Test"; email = "rbac-$(Get-Random)@noc.local"; password = $Password }) "403"
    $reg = Invoke-Api Post "/api/auth/register" $ADMIN @{ name = "RBAC Test"; email = "rbac-$(Get-Random)@noc.local"; password = $Password }
    Expect "POST /api/auth/register (admin)" $reg "201"
    Test-NewUser $reg
  }
}

Invoke-RbacTests
Write-Host "`n=== Summary: $($script:Pass) passed, $($script:Fail) failed ===" -ForegroundColor Cyan