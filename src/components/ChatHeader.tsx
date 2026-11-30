// src/components/ChatHeader.tsx
import { Menu, Gamepad2 } from "lucide-react";

interface ChatHeaderProps {
  chatState: string;
  activeRoom: string | null;
  partner: { name: string; country: string; flag: string; age: string } | null;
  setSidebarOpen: (open: boolean) => void;
  isConnected: boolean;
  arcadeDrawerOpen: boolean;
  setArcadeDrawerOpen: (open: boolean) => void;
  getCleanRoomTitle: () => string;
  roomLabel?: string;
}

export default function ChatHeader({
  chatState,
  activeRoom,
  partner,
  setSidebarOpen,
  isConnected,
  arcadeDrawerOpen,
  setArcadeDrawerOpen,
  getCleanRoomTitle,
  roomLabel = "Lobby",
}: ChatHeaderProps) {
  return (
    <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={() => setSidebarOpen(true)}
          className="md:hidden p-1.5 -ml-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-50 mr-1"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl shadow-sm border border-slate-200">
          {chatState === "in_lounge"
            ? activeRoom?.includes("nsfw")
              ? "🔞"
              : "🛋️"
            : "🕵️"}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-slate-800 text-base truncate">
              {chatState === "in_lounge"
                ? getCleanRoomTitle()
                : partner
                  ? partner.name
                  : "No active partner"}
            </h1>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0 ${
                isConnected
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {isConnected && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
              {chatState === "connected"
                ? "Connected"
                : chatState === "in_lounge"
                  ? roomLabel
                  : chatState === "searching"
                    ? "Searching..."
                    : "Idle"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isConnected && (
          <button
            onClick={() => setArcadeDrawerOpen(!arcadeDrawerOpen)}
            className={`flex items-center gap-2 py-2 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border shadow-xs cursor-pointer ${
              arcadeDrawerOpen
                ? "bg-amber-100 border-amber-300 text-amber-800"
                : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-700"
            }`}
          >
            <Gamepad2 className="w-4 h-4 text-amber-500" />
            <span className="hidden sm:inline">Games & Arcade</span>
          </button>
        )}

        {partner && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-medium">
              <span>
                {partner.flag} {partner.country}
              </span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
