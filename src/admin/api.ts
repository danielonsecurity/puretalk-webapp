// src/admin/api.ts: the staff API (/api/admin/*), with readable errors.

const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");

export async function admin<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem("puretalk_session_id") || "";
  const res = await fetch(`${API_ORIGIN}/api/admin${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(ERRORS[data.error] || data.error || `HTTP ${res.status}`);
  return data as T;
}

export const ERRORS: Record<string, string> = {
  unauthorized: "Please log in to the web app first.",
  staff_only: "This page is for moderators and admins.",
  admin_only: "Only the admin can do that.",
  cannot_act_on_staff: "Moderators can't act on other staff.",
  cannot_act_on_admin: "Nobody can act on the admin.",
  already_banned: "Already banned.",
  not_jailed: "Not in jail.",
  staff: "Staff can't be jailed.",
  not_on_yourself: "Not on yourself.",
  no_game: "No such game in that room.",
  unknown_command: "No such command.",
  use_the_user_panel: "Use this from the user's panel (Users → open the user).",
  unsupported_button: "That button only works on Telegram.",
  user_not_found: "No account matches that.",
  missing_user: "Which user?",
  missing_room: "Which room?",
  missing_amount: "How many?",
  missing_message: "Write the message first.",
  missing_badge: "Which title?",
  missing_query: "Search for what?",
  missing_size: "How many members?",
};

