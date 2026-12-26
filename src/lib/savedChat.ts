// src/lib/savedChat.ts
//
// The chat as this tab last showed it, so reloading the page doesn't lose it: the server
// deletes messages between people once they're delivered, and can't send them again.
// sessionStorage: this tab only, gone when it's closed; also cleared on logout, and
// messages older than the server keeps anything (24 h) are left out.

import type { ChatMessage } from "../hooks/usePureTalkSocket";

const KEY = "puretalk_chat";
const START_KEY = "puretalk_chat_start";
const MAX_AGE_S = 24 * 60 * 60;
/** Which login it belongs to, without storing the token again. */
const mark = (sessionId: string) => {
  let h = 5381;
  for (const c of sessionId) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return h;
};

export function saveChat(sessionId: string, rev: number, messages: ChatMessage[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ of: mark(sessionId), rev, messages }));
  } catch {
    clearChat(); // full or not allowed: no copy rather than an old one
  }
}

export function loadChat(sessionId: string): { rev: number; messages: ChatMessage[] } | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (saved?.of !== mark(sessionId) || !Array.isArray(saved.messages)) return null;
    const since = Date.now() / 1000 - MAX_AGE_S;
    return { rev: Number(saved.rev) || 0, messages: saved.messages.filter((m: ChatMessage) => m.date > since) };
  } catch {
    return null;
  }
}

export function clearChat() {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem(START_KEY);
  } catch {}
}

/** Where the conversation you're in began (its first message's id), so a reload doesn't fold it away as if it had just started. */
export function saveStart(start: { key: string; id: number } | null) {
  try {
    if (start) sessionStorage.setItem(START_KEY, JSON.stringify(start));
    else sessionStorage.removeItem(START_KEY);
  } catch {}
}

export function loadStart(key: string): number | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(START_KEY) || "null");
    return saved?.key === key ? Number(saved.id) || 0 : null;
  } catch {
    return null;
  }
}
