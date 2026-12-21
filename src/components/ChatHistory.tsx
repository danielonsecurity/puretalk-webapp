// src/components/ChatHistory.tsx
//
// The user's bot chat, rendered like Telegram: bot menus with inline buttons,
// partner / lounge messages as bubbles, system notices as pills, plus media,
// stickers, dice, spoilers and reply quotes.

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, Reply, Sparkles } from "lucide-react";
import TgsSticker from "./TgsSticker";
import { TelegramHtml } from "../lib/telegramHtml";
import type { ChatMessage, ChatMedia } from "../hooks/usePureTalkSocket";

interface ChatHistoryProps {
  chatState: "idle" | "searching" | "connected" | "in_lounge";
  messages: ChatMessage[];
  lookup: (messageId: number) => ChatMessage | undefined;
  typing: boolean;
  botUsername: string | null;
  onStartMatch: () => void;
  onCancelSearch: () => void;
  onButton: (messageId: number, data: string) => void;
  onDeepLink: (payload: string) => void;
  onReply: (msg: ChatMessage) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

type Kind = "me" | "partner" | "bot" | "system";

function kindOf(m: ChatMessage): Kind {
  if (m.direction === "in") return "me";
  if (m.meta?.kind === "relay") return "partner";
  if (m.meta?.kind === "system") return "system";
  return "bot";
}

const NAME_COLORS = ["text-indigo-600", "text-emerald-600", "text-amber-600", "text-rose-600", "text-violet-600", "text-sky-600", "text-teal-600"];
function nameColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return NAME_COLORS[h % NAME_COLORS.length];
}

function timeOf(m: ChatMessage) {
  return new Date(m.date * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const isGifUrl = (url: string) => /\.gif(\?|$)/i.test(url);

// Media loads with no Referer: RedGIFs refuses any request that has one (400, a white
// box in the browser), while Telegram fetches it server-side, without one.
function Media({ media }: { media: ChatMedia }) {
  const [revealed, setRevealed] = useState(!media.spoiler);
  const blur = revealed ? "" : "blur-2xl scale-105";

  let el: React.ReactNode;
  switch (media.kind) {
    case "sticker":
      if (media.format === "tgs") el = <TgsSticker url={media.url} thumbUrl={media.thumb_url} emoji={media.emoji} />;
      else if (media.format === "webm")
        el = <video src={media.url} referrerPolicy="no-referrer" autoPlay loop muted playsInline className="w-32 h-32 object-contain" />;
      else el = <img src={media.url} referrerPolicy="no-referrer" alt={media.emoji || "sticker"} className="w-32 h-32 object-contain" />;
      return <div className="select-none">{el}</div>;
    case "photo":
      el = <img src={media.url} referrerPolicy="no-referrer" alt="photo" className={`max-w-full h-auto object-contain ${blur}`} loading="lazy" />;
      break;
    case "animation":
      el = isGifUrl(media.url) ? (
        <img src={media.url} referrerPolicy="no-referrer" alt="gif" className={`max-w-full h-auto object-contain ${blur}`} loading="lazy" />
      ) : (
        <video src={media.url} referrerPolicy="no-referrer" autoPlay loop muted playsInline className={`max-w-full h-auto object-contain ${blur}`} />
      );
      break;
    case "video":
      el = <video src={media.url} referrerPolicy="no-referrer" controls={revealed} playsInline className={`max-w-full h-auto object-contain ${blur}`} />;
      break;
    case "video_note":
      el = <video src={media.url} referrerPolicy="no-referrer" controls={revealed} playsInline className={`w-48 h-48 rounded-full object-cover ${blur}`} />;
      break;
    case "voice":
    case "audio":
      return <audio src={media.url} controls className="max-w-full" />;
    default:
      return (
        <a href={media.url} target="_blank" rel="noopener noreferrer" className="underline text-xs font-semibold">
          📎 Download file
        </a>
      );
  }

  return (
    <div className="relative mb-2 max-w-xs rounded-xl overflow-hidden border border-black/5 bg-slate-50">
      {el}
      {!revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="absolute inset-0 flex items-center justify-center bg-black/20 text-white text-xs font-bold tracking-wide"
        >
          Tap to reveal
        </button>
      )}
    </div>
  );
}

/** How many messages are drawn at once (more on demand). */
const WINDOW = 150;

export default function ChatHistory({
  chatState,
  messages,
  lookup,
  typing,
  botUsername,
  onStartMatch,
  onCancelSearch: _onCancelSearch,
  onButton,
  onDeepLink,
  onReply,
  messagesEndRef,
}: ChatHistoryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [nearBottom, setNearBottom] = useState(true);
  const [unread, setUnread] = useState(0);
  const lastCount = useRef(0);
  // Long chats: only the latest messages are drawn (fast to open and to jump to the end).
  const [shown, setShown] = useState(WINDOW);
  const visible = messages.length > shown ? messages.slice(-shown) : messages;
  const hidden = messages.length - visible.length;

  const scrollToBottom = () => {
    const c = scrollRef.current;
    // A short way: glide. A long way (an old notification, a big backlog): jump.
    const far = !!c && c.scrollHeight - c.scrollTop - c.clientHeight > c.clientHeight * 2;
    if (far && c) c.scrollTop = c.scrollHeight;
    else messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setUnread(0);
  };

  const handleScroll = () => {
    const c = scrollRef.current;
    if (!c) return;
    const atBottom = c.scrollHeight - c.scrollTop <= c.clientHeight + 120;
    setNearBottom(atBottom);
    if (atBottom) setUnread(0);
  };

  useEffect(() => {
    const added = messages.length - lastCount.current;
    lastCount.current = messages.length;
    if (added <= 0) return;
    const last = messages[messages.length - 1];
    if (nearBottom || last?.direction === "in") {
      setShown(WINDOW); // back at the end: draw only the latest again
      setTimeout(scrollToBottom, 50);
    } else setUnread((u) => u + added);
  }, [messages]);

  const renderOpts = { botUsername, onDeepLink };

  return (
    <div className="flex-1 overflow-hidden relative flex flex-col h-full min-h-0">
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 md:px-6 py-4" style={{ scrollbarWidth: "thin" }}>
        {messages.length === 0 && chatState === "idle" && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-xs mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Nothing here yet</h3>
            <p className="text-sm text-slate-500 mt-1">Start a chat with someone new, or pick a room. Menus you open show up here too.</p>
            <button onClick={onStartMatch} className="mt-5 h-11 px-5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-snow font-semibold text-sm shadow-sm">
              Meet someone
            </button>
          </div>
        )}

        <div className="space-y-3 min-h-full flex flex-col justify-end max-w-3xl mx-auto w-full">
          {hidden > 0 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  const c = scrollRef.current;
                  const before = c ? c.scrollHeight - c.scrollTop : 0;
                  setShown((n) => n + WINDOW);
                  // Keep the reader where they were once the earlier messages are drawn.
                  requestAnimationFrame(() => c && (c.scrollTop = c.scrollHeight - before));
                }}
                className="text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-full px-3 py-1"
              >
                Show earlier messages ({hidden})
              </button>
            </div>
          )}
          {visible.map((m) => {
            const kind = kindOf(m);
            const senderName = m.meta?.scope === "group" ? m.meta.sender?.name : undefined;
            const quoted = m.reply_to_message_id ? lookup(m.reply_to_message_id) : undefined;
            const buttons = m.reply_markup?.inline_keyboard || [];
            const key = m.client_id && m.pending ? m.client_id : `m${m.message_id}`;

            if (kind === "system") {
              // Room notices (joins, events starting, someone new looking for a chat...), with their buttons.
              return (
                <div key={key} className="flex flex-col items-center gap-1.5">
                  <div className="max-w-[85%] text-slate-500 text-center text-xs font-medium px-3 py-1 whitespace-pre-wrap">
                    <TelegramHtml html={m.html} {...renderOpts} />
                  </div>
                  {buttons.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5 max-w-[85%]">
                      {buttons.flat().map((b, i) =>
                        b.url ? (
                          <a key={i} href={b.url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold">
                            {b.text} ↗
                          </a>
                        ) : (
                          <button
                            key={i}
                            type="button"
                            onClick={() => b.callback_data && onButton(m.message_id, b.callback_data)}
                            className="px-3 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold active:scale-[0.98]"
                          >
                            {b.text}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            }

            const bubble =
              kind === "me"
                ? "bg-brand-600 text-snow rounded-[20px] rounded-br-md px-3.5 py-2.5"
                : kind === "partner"
                  ? "bg-white border border-slate-200/80 text-slate-900 rounded-[20px] rounded-bl-md px-3.5 py-2.5"
                  : "bg-white border border-slate-200/80 text-slate-800 rounded-2xl p-4 shadow-soft";

            return (
              <div key={key} className={`group flex flex-col ${kind === "me" ? "items-end" : "items-start"}`}>
                {senderName && <span className={`text-xs font-semibold mb-1 mx-3 ${nameColor(senderName)}`}>{senderName}</span>}
                {kind === "bot" && (
                  <span className="text-[11px] font-semibold text-slate-400 mb-1 mx-1 flex items-center gap-1">
                    <span className="w-4 h-4 rounded-md bg-gradient-to-br from-indigo-500 to-violet-500 text-[9px] flex items-center justify-center">💬</span> PureTalk
                  </span>
                )}
                <div className={`flex items-end gap-1 ${kind === "bot" ? "max-w-[92%] md:max-w-[80%]" : "max-w-[85%] md:max-w-[70%]"}`}>
                  {kind === "me" && !m.pending && (
                    <button
                      type="button"
                      onClick={() => onReply(m)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-500"
                      title="Reply"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <div className={`text-[15px] md:text-sm ${bubble} ${m.pending ? "opacity-60" : ""}`}>
                    {quoted && (
                      <div className={`mb-2 border-l-2 pl-2 text-xs line-clamp-2 ${kind === "me" ? "border-snow/60 text-snow/80" : "border-indigo-300 text-slate-500"}`}>
                        {quoted.text || (quoted.media ? "📎 Media" : "…")}
                      </div>
                    )}
                    {m.media && <Media media={m.media} />}
                    {m.dice && (
                      <div className="flex items-center gap-2 text-4xl select-none">
                        <span>{m.dice.emoji}</span>
                        <span className="text-base font-extrabold bg-black/5 rounded-lg px-2 py-0.5">{m.dice.value}</span>
                      </div>
                    )}
                    {m.direction === "in" && !m.html ? (
                      m.text && <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                    ) : (
                      m.html && (
                        <div className="leading-relaxed whitespace-pre-wrap break-words">
                          <TelegramHtml html={m.html} stripPrefix={senderName ? `${senderName}: ` : undefined} {...renderOpts} />
                        </div>
                      )
                    )}
                    {buttons.length > 0 && (
                      <div className="mt-3 flex flex-col gap-1.5 min-w-[220px]">
                        {buttons.map((row, r) => (
                          <div key={r} className="flex gap-1.5 w-full">
                            {row.map((b, i) =>
                              b.url ? (
                                <a
                                  key={i}
                                  href={b.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 text-center py-2.5 px-3 bg-slate-100 hover:bg-indigo-50 text-indigo-700 rounded-xl text-[13px] font-semibold"
                                >
                                  {b.text} ↗
                                </a>
                              ) : (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => b.callback_data && onButton(m.message_id, b.callback_data)}
                                  className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-indigo-50 text-indigo-700 rounded-xl text-[13px] font-semibold transition-all active:scale-[0.98]"
                                >
                                  {b.text}
                                </button>
                              ),
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {kind !== "me" && (
                    <button
                      type="button"
                      onClick={() => onReply(m)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-500"
                      title="Reply"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 mx-2">
                  {timeOf(m)}
                  {m.edit_date ? " · edited" : ""}
                </span>
              </div>
            );
          })}

          {typing && <div className="text-[11px] text-slate-400 italic ml-3">typing…</div>}
          <div ref={messagesEndRef} className="h-2 flex-shrink-0" />
        </div>
      </div>

      {!nearBottom && unread > 0 && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-6 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-snow rounded-full font-bold text-xs flex items-center gap-2 shadow-lift"
        >
          <ArrowDown className="w-4 h-4 animate-bounce" />
          <span>{unread} New Messages</span>
        </button>
      )}
    </div>
  );
}
