import { session } from "../lib/server";
import { apiRequest } from "../services/api";

export function usePureTalkApi() {
  const apiCall = async (
    method: "GET" | "POST",
    endpoint: string,
    body?: any,
  ) => {
    const token = session.id();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    return apiRequest(endpoint, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  };

  return { apiCall };
}
