// src/hooks/usePureTalkSocket.ts
//
// The web client's single connection to the bot. The server treats a web user
// like a Telegram chat: every bot message (menus, partner/lounge messages, game
// prompts) arrives as a message with a stable message_id that can later be
// edited or deleted. This hook keeps that chat in sync, including replay of
// anything missed while disconnected.

import { API_ORIGIN, mediaUrl } from "../lib/server";
import { openLink } from "../lib/native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clearChat, loadChat, saveChat } from "../lib/savedChat";

export interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface ChatMedia {
  kind: "photo" | "video" | "animation" | "sticker" | "document" | "voice" | "audio" | "video_note";
  url: string;
  format?: string;
  spoiler?: boolean;
  thumb_url?: string;
  emoji?: string;
  name?: string; // a document's file name
}

export interface ChatMessage {
  message_id: number;
  rev: number;
  date: number;
  direction: "in" | "out";
  html: string;
  text: string;
  media?: ChatMedia;
  dice?: { emoji: string; value: number };
  reply_markup?: { inline_keyboard: InlineButton[][] };
  reply_to_message_id?: number;
  edit_date?: number;
  meta?: {
    kind: "relay" | "system" | "invoice";
    scope?: "1v1" | "group";
    room_id?: string;
    room_event?: "join" | "leave";
    sender?: { name: string };
  };
  client_id?: string;
  pending?: boolean;
}

export interface ChatState {
  user_id?: string;
  state: "idle" | "searching" | "in_1v1" | "in_group" | "gone" | string;
  partner: { name: string; age: string; gender: string; country: string | null } | null;
  room: { id: string; name?: string; topic: string | null; type: string; is_lobby: boolean; is_party: boolean } | null;
  account_status: "guest" | "unverified" | "registered";
  nickname: string;
  coins: number;
  lang: string;
  setup_completed: boolean;
  reply_keyboard: { keyboard: Array<Array<string | { text: string }>>; one_time?: boolean } | null;
  bot_username: string | null;
  /** Set while visiting another PureTalk instance (federation). */
  federation?: { host: string; host_url?: string; home?: string } | null;
}

export interface Toast {
  id: string;
  text: string;
  alert: boolean;
}

type Handlers = {
  onRoomEvent?: (roomId: string) => void;
  onIncoming?: (msg: ChatMessage) => void;
  onTerminated?: (reason: string) => void;
};

const MAX_MESSAGES = 300;

/** Media paths are on the server in use, which may not be where this page came from. */
const ownMedia = (m: ChatMessage): ChatMessage => (m.media ? { ...m, media: { ...m.media, url: mediaUrl(m.media.url), thumb_url: mediaUrl(m.media.thumb_url) } } : m);

function wsUrl() {
  const base = API_ORIGIN ? API_ORIGIN.replace(/^http/, "ws") : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`;
  return `${base}/api/ws`;
}

export function usePureTalkSocket(sessionId: string | null, handlers: Handlers = {}) {
  const [messages, setMessages] = useState<Map<number, ChatMessage>>(new Map());
  const [pending, setPending] = useState<ChatMessage[]>([]);
  const [state, setState] = useState<ChatState | null>(null);
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [typing, setTyping] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const revRef = useRef(0);
  const queueRef = useRef<object[]>([]);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const upsert = useCallback((incoming: ChatMessage[], replace = false) => {
    setMessages((prev) => {
      const next = replace ? new Map<number, ChatMessage>() : new Map(prev);
      for (const m of incoming) {
        revRef.current = Math.max(revRef.current, m.rev || 0);
        if ((m as any).deleted) next.delete(m.message_id);
        else next.set(m.message_id, ownMedia(m));
      }
      if (next.size > MAX_MESSAGES) {
        const keys = [...next.keys()].sort((a, b) => a - b);
        for (const k of keys.slice(0, next.size - MAX_MESSAGES)) next.delete(k);
      }
      return next;
    });
    const confirmed = incoming.map((m) => m.client_id).filter(Boolean);
    if (confirmed.length) setPending((p) => p.filter((m) => !confirmed.includes(m.client_id)));
  }, []);

  const pushToast = useCallback((text: string, alert = false) => {
    if (!text) return;
    if (alert) {
      window.alert(text);
      return;
    }
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((t) => [...t, { id, text, alert }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const rawSend = useCallback((frame: object) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(frame));
    else queueRef.current.push(frame);
  }, []);

  useEffect(() => {
    if (!sessionId) return clearChat(); // logged out
    // What this tab showed before a reload; the sync then brings only what changed since.
    const saved = loadChat(sessionId);
    if (saved?.messages.length) {
      revRef.current = saved.rev;
      setMessages(new Map(saved.messages.map((m) => [m.message_id, m])));
    }
    let closed = false;
    let attempt = 0;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let typingTimer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      const ws = new WebSocket(wsUrl(), ["puretalk", `token.${sessionId}`]); // not in the address: proxies log those;
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setConnected(true);
        ws.send(JSON.stringify({ type: "sync", after_rev: revRef.current }));
        for (const f of queueRef.current.splice(0)) ws.send(JSON.stringify(f));
        heartbeat = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send('{"type":"ping"}'), 25000);
      };

      ws.onmessage = (e) => {
        let ev: any;
        try {
          ev = JSON.parse(e.data);
        } catch {
          return;
        }
        switch (ev.type) {
          case "sync":
            if (!ev.full && Number(ev.rev) < revRef.current) {
              // The server started over (e.g. a restored database): so do we.
              revRef.current = 0;
              ws.send(JSON.stringify({ type: "sync", after_rev: 0 }));
              break;
            }
            upsert(ev.messages || [], !!ev.full);
            break;
          case "message": {
            const m: ChatMessage = ev.message;
            upsert([m]);
            if (m.meta?.room_event && m.meta.room_id) handlersRef.current.onRoomEvent?.(m.meta.room_id);
            if (m.direction === "out" && !m.edit_date) {
              setTyping(false);
              handlersRef.current.onIncoming?.(m);
            }
            break;
          }
          case "delete":
            revRef.current = Math.max(revRef.current, ev.rev || 0);
            setMessages((prev) => {
              const next = new Map(prev);
              next.delete(ev.message_id);
              return next;
            });
            break;
          case "state":
            setState(ev);
            break;
          case "reply_keyboard":
            setState((s) => (s ? { ...s, reply_keyboard: ev.keyboard } : s));
            break;
          case "callback_answer":
            if (ev.url) openLink(ev.url);
            pushToast(ev.text, ev.show_alert);
            break;
          case "chat_action":
            setTyping(true);
            clearTimeout(typingTimer);
            typingTimer = setTimeout(() => setTyping(false), 5000);
            break;
          case "session_terminated":
            closed = true;
            ws.close(1000);
            handlersRef.current.onTerminated?.(ev.reason);
            break;
        }
      };

      ws.onclose = () => {
        clearInterval(heartbeat);
        setConnected(false);
        if (closed) return;
        attempt += 1;
        retry = setTimeout(connect, Math.min(15000, 500 * 2 ** attempt) + Math.random() * 500);
      };
    };

    connect();
    return () => {
      closed = true;
      clearInterval(heartbeat);
      clearTimeout(retry);
      clearTimeout(typingTimer);
      wsRef.current?.close(1000);
      wsRef.current = null;
      revRef.current = 0;
      setMessages(new Map());
      setState(null);
    };
  }, [sessionId, upsert, pushToast]);

  useEffect(() => {
    if (sessionId && messages.size) saveChat(sessionId, revRef.current, [...messages.values()]);
  }, [sessionId, messages]);

  /** Sends text (or a /command), optionally as a reply, with an optimistic bubble. */
  const sendText = useCallback(
    (text: string, replyTo?: number) => {
      const client_id = `c${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
      setPending((p) => [
        ...p,
        { message_id: -Date.now(), rev: 0, date: Date.now() / 1000, direction: "in", html: "", text, client_id, pending: true },
      ]);
      rawSend({ type: "send", client_id, text, reply_to: replyTo });
    },
    [rawSend],
  );

  const sendMedia = useCallback(
    (media: { kind: ChatMedia["kind"]; url: string }, caption = "") => {
      const client_id = `m${Date.now()}`;
      setPending((p) => [
        ...p,
        { message_id: -Date.now(), rev: 0, date: Date.now() / 1000, direction: "in", html: "", text: caption, media, client_id, pending: true },
      ]);
      rawSend({ type: "send", client_id, text: caption, media });
    },
    [rawSend],
  );

  /** Presses an inline button on a bot message. */
  const pressButton = useCallback((messageId: number, data: string) => rawSend({ type: "callback", message_id: messageId, data }), [rawSend]);

  /** Triggers a bot action from the web shell's own controls (server allow-listed). */
  const action = useCallback((data: string) => rawSend({ type: "action", data }), [rawSend]);

  const refreshState = useCallback(() => rawSend({ type: "get_state" }), [rawSend]);

  const ordered = useMemo(() => {
    const list = [...messages.values()].sort((a, b) => a.message_id - b.message_id);
    return [...list, ...pending];
  }, [messages, pending]);

  return {
    messages: ordered,
    byId: messages,
    state,
    connected,
    typing,
    toasts,
    sendText,
    sendMedia,
    pressButton,
    action,
    refreshState,
  };
}
