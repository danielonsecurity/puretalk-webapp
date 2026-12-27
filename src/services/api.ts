// Same origin by default ("/api", proxied by Vite in development). Set
// VITE_API_URL when the API lives on another host (self-hosted instances).
export const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");
const API_BASE = `${API_ORIGIN}/api`;

/** The server says this login is over (not: it couldn't be reached). */
export const isLoggedOut = (e: any) => e?.status === 401;

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const sessionId = localStorage.getItem("puretalk_session_id");
  const headers = new Headers(options.headers);

  if (sessionId) {
    headers.set("Authorization", `Bearer ${sessionId}`);
  }

  // 🎯 FIXED: Only set Content-Type to application/json if the body is NOT FormData
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Requests route to VITE_API_URL locally, or to the same host in production
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw Object.assign(new Error(errorData.message || `API Error: ${response.status}`), { status: response.status });
  }

  return response.json();
}
