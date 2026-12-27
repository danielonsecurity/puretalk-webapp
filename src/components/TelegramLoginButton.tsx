// src/components/TelegramLoginButton.tsx
//
// "Log in with Telegram" through the server's own bot: the page gets a one-time
// code, opens t.me/<bot>?start=tglogin_<code>, the person taps Start, and the
// page (asking every 2 s) receives its session. Unlike Telegram's Login Widget
// this needs no /setdomain in BotFather, so it works on a new server at once.
//
// mode="link": attaches Telegram to the account that's logged in (setup wizard,
// profile) instead of logging in.

import { IS_APP, webLink } from "../lib/server";
import { openLink } from "../lib/native";
import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { apiRequest } from "../services/api";

export default function TelegramLoginButton({
  botUsername,
  onSession,
  onLinked,
  onError,
  mode = "login",
  label,
  className,
}: {
  botUsername: string;
  onSession?: (sessionId: string, userId: string) => void;
  onLinked?: () => void;
  onError?: (message: string) => void;
  mode?: "login" | "link";
  label?: string;
  className?: string;
}) {
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearInterval(timer.current)), []);

  const start = async () => {
    // Open the window first (inside the click), so it isn't blocked as a pop-up.
    const win = IS_APP ? null : window.open("about:blank", "_blank");
    try {
      const res = await apiRequest("/auth/telegram/start", { method: "POST", body: JSON.stringify({ link: mode === "link" }) });
      const url = webLink(res.url);
      if (!url) throw new Error("That didn't work. Try again.");
      if (IS_APP) openLink(url);
      else if (win) win.location.href = url;
      else window.location.href = url;
      setWaiting(true);
      const until = Date.now() + (res.expires_in || 600) * 1000;
      timer.current = window.setInterval(async () => {
        if (Date.now() > until) {
          window.clearInterval(timer.current!);
          setWaiting(false);
          return onError?.("The login link expired. Try again.");
        }
        const p = await apiRequest("/auth/telegram/poll", { method: "POST", body: JSON.stringify({ code: res.code }) }).catch(() => null);
        if (!p || p.status === "pending") return;
        window.clearInterval(timer.current!);
        setWaiting(false);
        if (p.status === "approved") onSession?.(p.session_id, p.user_id);
        else if (p.status === "linked") onLinked?.();
        else onError?.(p.message || "That didn't work. Try again.");
      }, 2000);
    } catch (e: any) {
      win?.close();
      onError?.(e.message);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <button
        onClick={start}
        disabled={waiting}
        className={
          className ||
          "w-full max-w-xs py-2.5 px-4 rounded-xl bg-[#2AABEE] hover:bg-[#229ED9] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
        }
      >
        {waiting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {waiting ? "Waiting for Telegram…" : label || (mode === "link" ? "Link my Telegram" : "Log in with Telegram")}
      </button>
      {waiting && (
        <p className="text-[11px] text-slate-500 text-center">
          Tap <b>Start</b> in @{botUsername}, then come back here.
        </p>
      )}
    </div>
  );
}
