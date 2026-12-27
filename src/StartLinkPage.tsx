// src/StartLinkPage.tsx
//
// Landing page for shared PureTalk links: /start/<payload> (invites, inbox,
// referrals, rooms). People choose the Telegram app or the browser; both run
// the same "/start <payload>".

import { BrandLogo, brandName } from "./lib/brand";
import { useEffect, useState } from "react";

const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");
export const PENDING_START_KEY = "puretalk_pending_start";

function describe(payload: string): string {
  if (payload.startsWith("inbox_")) return "Someone shared their anonymous inbox with you.";
  if (payload.startsWith("ref_")) return `You were invited to ${brandName()}.`;
  if (payload.startsWith("party_")) return "You were invited to a party.";
  if (/lounge|den|lobby_|club_|room|global_/.test(payload)) return "You were invited to a chat room.";
  return `You were invited to ${brandName()}.`;
}

export default function StartLinkPage({ payload }: { payload: string }) {
  const [bot, setBot] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${API_ORIGIN}/api/config`)
      .then((r) => r.json())
      .then((c) => setBot(c.bot_username || null))
      .catch(() => {});
  }, []);

  const continueInBrowser = () => {
    try {
      localStorage.setItem(PENDING_START_KEY, payload);
    } catch {}
    location.href = "/";
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-8 max-w-sm w-full text-center">
        <BrandLogo className="w-16 h-16 mx-auto mb-4 object-contain" letter="w-16 h-16 mb-4 text-3xl rounded-2xl" />
        <h1 className="text-xl font-bold text-slate-800 mb-2">{brandName()}</h1>
        <p className="text-sm text-slate-500 mb-6">{describe(payload)}</p>
        <div className="space-y-3">
          {bot && (
            <a
              href={`https://t.me/${bot}?start=${encodeURIComponent(payload)}`}
              className="block w-full py-3 rounded-xl bg-sky-500 text-white font-semibold text-sm hover:bg-sky-600"
            >
              Open in Telegram
            </a>
          )}
          <button onClick={continueInBrowser} className="block w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700">
            Continue in the browser
          </button>
        </div>
      </div>
    </div>
  );
}
