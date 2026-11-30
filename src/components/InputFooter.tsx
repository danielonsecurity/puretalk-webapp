// src/components/InputFooter.tsx
import React, { useEffect, useRef, useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { loadEmojiIndex, replaceShortcodes, searchEmoji, type EmojiHit } from "../lib/emojiShortcodes";

interface InputFooterProps {
  isConnected: boolean;
  chatState: string;
  inputText: string;
  setInputText: (text: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handlePaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
  onReport: () => void;
  onLeaveLounge: () => void;
  onSkip: () => void;
  onStartMatch: () => void;
  onEndChat: () => void;
  /** The new chat screen has its actions in the header. */
  hideActions?: boolean;
  placeholder?: string;
}

export default function InputFooter({
  isConnected,
  chatState,
  inputText,
  setInputText,
  onSendMessage,
  fileInputRef,
  handleFileChange,
  handlePaste,
  onReport,
  onLeaveLounge,
  onSkip,
  onStartMatch,
  onEndChat,
  hideActions,
  placeholder,
}: InputFooterProps) {
  // :shortcode: emoji (":rofl" suggests 🤣; a finished ":rofl:" turns into it).
  const inputRef = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState<EmojiHit[] | null>(null);
  const [hits, setHits] = useState<EmojiHit[]>([]);
  const [active, setActive] = useState(0);
  const [token, setToken] = useState<{ start: number; end: number } | null>(null);

  useEffect(() => {
    if (inputText.includes(":") && !index) loadEmojiIndex().then(setIndex);
  }, [inputText, index]);

  const updateSuggestions = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const m = /(^|\s):([a-z0-9_+-]{2,30})$/i.exec(before);
    if (!m || !index) {
      setHits([]);
      setToken(null);
      return;
    }
    const found = searchEmoji(index, m[2]);
    setHits(found);
    setActive(0);
    setToken(found.length ? { start: caret - m[2].length - 1, end: caret } : null);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const caret = e.target.selectionStart ?? raw.length;
    const replaced = replaceShortcodes(raw);
    setInputText(replaced);
    if (replaced !== raw) {
      setHits([]);
      setToken(null);
      const shift = replaced.length - raw.length;
      requestAnimationFrame(() => inputRef.current?.setSelectionRange(caret + shift, caret + shift));
    } else {
      updateSuggestions(raw, caret);
    }
  };

  const pick = (hit: EmojiHit) => {
    if (!token) return;
    const next = `${inputText.slice(0, token.start)}${hit.emoji} ${inputText.slice(token.end)}`;
    const caret = token.start + hit.emoji.length + 1;
    setInputText(next);
    setHits([]);
    setToken(null);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(caret, caret);
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!hits.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pick(hits[active]);
    } else if (e.key === "Escape") {
      setHits([]);
      setToken(null);
    }
  };

  return (
    <footer className={hideActions ? "py-3 flex-shrink-0" : "p-6 bg-white border-t border-slate-200 space-y-4 flex-shrink-0 shadow-inner"}>
      <form onSubmit={onSendMessage} className="flex gap-3">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*,video/*"
          className="hidden"
        />
        <button
          type="button"
          disabled={!isConnected}
          onClick={() => fileInputRef.current?.click()}
          className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-slate-600 disabled:opacity-50 transition-colors"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <div className="flex-1 relative">
          {hits.length > 0 && (
            <ul className="absolute bottom-full mb-2 left-0 w-72 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-20">
              {hits.map((h, i) => (
                <li key={h.code}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pick(h);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-sm flex items-center gap-2 ${i === active ? "bg-indigo-50" : "hover:bg-slate-50"}`}
                  >
                    <span className="text-lg">{h.emoji}</span>
                    <span className="text-slate-600">:{h.code}:</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onBlur={() => setHits([])}
          onPaste={handlePaste}
          placeholder={placeholder || (isConnected ? "Type a message..." : "Message the bot or type /start...")}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800"
        />
        </div>
        <button
          type="submit"
          className="bg-indigo-500 text-white p-3 rounded-xl"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {!hideActions && <div className="grid grid-cols-3 gap-3">
        <button
          onClick={onReport}
          disabled={chatState !== "connected"}
          className="py-3 px-4 rounded-xl border border-red-200 text-red-600 text-xs font-bold uppercase transition-all shadow-sm bg-white"
        >
          Report
        </button>
        <button
          onClick={
            chatState === "in_lounge"
              ? onLeaveLounge
              : chatState === "connected"
                ? onSkip
                : onStartMatch
          }
          className="py-3 px-4 rounded-xl border border-indigo-200 text-indigo-600 text-xs font-bold uppercase transition-all shadow-sm bg-white"
        >
          {chatState === "in_lounge"
            ? "Leave Lounge"
            : chatState === "connected"
              ? "Skip"
              : "Find"}
        </button>
        <button
          onClick={chatState === "in_lounge" ? onLeaveLounge : onEndChat}
          disabled={chatState === "idle"}
          className="py-3 px-4 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold uppercase transition-all shadow-sm bg-white"
        >
          End
        </button>
      </div>}
    </footer>
  );
}
