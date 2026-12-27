// Requests to the server in use (lib/server.ts).
import { API_ORIGIN, session } from "../lib/server";

export { API_ORIGIN };
const API_BASE = `${API_ORIGIN}/api`;

/** The server says this login is over (not: it couldn't be reached). */
export const isLoggedOut = (e: any) => e?.status === 401;

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const sessionId = session.id();
  const headers = new Headers(options.headers);

  if (sessionId) {
    headers.set("Authorization", `Bearer ${sessionId}`);
  }

  // 🎯 FIXED: Only set Content-Type to application/json if the body is NOT FormData
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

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
