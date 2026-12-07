import apiRequest from "./api";

export type Role = "admin" | "operator" | "viewer";

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: CurrentUser;
}


// Logs in and saves the session in the browser.
export async function login(
  email: string,
  password: string
): Promise<CurrentUser> {
  const result = await apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem("accessToken", result.accessToken);
  localStorage.setItem("refreshToken", result.refreshToken);
  localStorage.setItem("user", JSON.stringify(result.user));

  return result.user;
}


// Revokes the refresh token on the server (best effort),
// clears the session and goes to the login page.
export async function logout(): Promise<void> {
  const refreshToken = localStorage.getItem("refreshToken");

  if (refreshToken) {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Already invalid or server unreachable: log out locally anyway.
    }
  }

  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  window.location.href = "/login";
}


export function isLoggedIn(): boolean {
  return localStorage.getItem("accessToken") !== null;
}


export function getCurrentUser(): CurrentUser | null {
  const raw = localStorage.getItem("user");

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as CurrentUser;
  } catch {
    return null;
  }
}