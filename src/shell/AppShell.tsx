// src/shell/AppShell.tsx — navigation: a rail on desktop, tabs at the bottom on phones.
import { BrandLogo, brand, brandName } from "../lib/brand";
import React from "react";
import { Home, MessagesSquare, PartyPopper, Hash, UserRound } from "lucide-react";
import { cx } from "../ui/primitives";

// "shoutouts", "friends" and "events" open from Home (no tab of their own).
export type Page = "home" | "chat" | "rooms" | "parties" | "me" | "shoutouts" | "friends" | "events" | "shop" | "network";

const ITEMS: { id: Page; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "chat", label: "Chat", icon: MessagesSquare },
  { id: "rooms", label: "Rooms", icon: Hash },
  { id: "parties", label: "Parties", icon: PartyPopper },
  { id: "me", label: "Me", icon: UserRound },
];

export default function AppShell({
  page,
  setPage,
  chatBadge,
  chatLive,
  hideTabsOnMobile,
  banners,
  children,
}: {
  page: Page;
  setPage: (p: Page) => void;
  /** Unread messages while you're elsewhere. */
  chatBadge: number;
  /** In a chat, or searching: a dot on the Chat tab. */
  chatLive: boolean;
  hideTabsOnMobile?: boolean;
  banners?: React.ReactNode;
  children: React.ReactNode;
}) {
  const dot = (id: Page) =>
    id === "chat" && (chatBadge > 0 || chatLive) ? (
      chatBadge > 0 ? (
        <span className="absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{chatBadge > 99 ? "99+" : chatBadge}</span>
      ) : (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
      )
    ) : null;

  return (
    <div className="h-[100dvh] w-full flex bg-slate-50 text-slate-900 overflow-hidden">
      {/* Desktop rail */}
      <nav className="hidden md:flex w-[76px] flex-col items-center py-4 gap-1 bg-white border-r border-slate-200 flex-shrink-0">
        {brand().custom || brand().logo ? (
          <div className="mb-4" title={brandName()}>
            <BrandLogo className="w-10 h-10 rounded-2xl object-contain" letter="w-10 h-10 text-lg rounded-2xl shadow-lift" />
          </div>
        ) : (
          <div className="w-10 h-10 mb-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-violet flex items-center justify-center text-snow text-lg shadow-lift">💬</div>
        )}
        {ITEMS.map((it) => (
          <button
            key={it.id}
            onClick={() => setPage(it.id)}
            className={cx(
              "w-14 py-2 rounded-2xl flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors",
              page === it.id ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:text-slate-900 hover:bg-slate-50",
            )}
          >
            <span className="relative">
              <it.icon className="w-[22px] h-[22px]" />
              {dot(it.id)}
            </span>
            {it.label}
          </button>
        ))}
      </nav>

      <div className="flex-1 min-w-0 flex flex-col">
        {banners}
        <main className="flex-1 min-h-0">{children}</main>

        {/* Phone tabs */}
        {!hideTabsOnMobile && (
          <nav className="md:hidden flex bg-white/95 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)] flex-shrink-0">
            {ITEMS.map((it) => (
              <button key={it.id} onClick={() => setPage(it.id)} className={cx("flex-1 py-2 flex flex-col items-center gap-0.5 text-[10px] font-semibold", page === it.id ? "text-indigo-600" : "text-slate-500")}>
                <span className="relative">
                  <it.icon className="w-6 h-6" />
                  {dot(it.id)}
                </span>
                {it.label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
