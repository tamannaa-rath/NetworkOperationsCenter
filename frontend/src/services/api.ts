const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

// Endpoints where a 401 means "wrong credentials", not "session expired".
const AUTH_ENDPOINTS = ["/auth/login"];

// Error that remembers the HTTP status, so callers can tell
// "wrong password" (401) apart from "server is down" (500, network error).
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("accessToken");

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    }
  );

  // Missing, expired or invalid token: clear the session and go to login.
  if (response.status === 401 && !AUTH_ENDPOINTS.includes(endpoint)) {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }

    throw new ApiError(401, "Session expired, please log in again");
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `API request failed: ${response.status}`
    );
  }

  return response.json();
}

export default apiRequest;