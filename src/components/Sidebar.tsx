// src/components/Sidebar.tsx

import { useState } from "react";
import { Coins, Settings, ChevronDown, ChevronRight, X } from "lucide-react";

interface SidebarProps {
  userAlias: string;
  userName: string;
  coins: number;
  nsfwEnabled: boolean;
  lobbies: any[];
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  chatState: "idle" | "searching" | "connected" | "in_lounge";
  activeRoom: string | null;
  onJoinLounge: (roomId: string) => void;
  onLeaveLounge: () => void;
  onOpenProfile: () => void; // 🎯 Verified Prop Hook
  onOpenInstances?: () => void;
  onOpenHub?: () => void;
  onOpenParties?: () => void;
  isStaff?: boolean;
}

export default function Sidebar({
  userAlias,
  userName,
  coins,
  nsfwEnabled,
  lobbies = [],
  sidebarOpen,
  setSidebarOpen,
  chatState,
  activeRoom,
  onJoinLounge,
  onLeaveLounge,
  onOpenProfile, // 🎯 Destructured correctly
  onOpenInstances,
  onOpenHub,
  onOpenParties,
  isStaff,
}: SidebarProps) {
  const [sfwTopicsOpen, setSfwTopicsOpen] = useState(false);
  const [sfwRegionsOpen, setSfwRegionsOpen] = useState(false);
  const [nsfwTopicsOpen, setNsfwTopicsOpen] = useState(false);

  const sfwGeneralLobbies = lobbies.filter(
    (l) => l.category === "general" && l.type === "sfw",
  );
  const nsfwGeneralLobbies = lobbies.filter(
    (l) => l.category === "general" && l.type === "nsfw",
  );
  const sfwTopics = lobbies.filter(
    (l) => l.category === "topics" && l.type === "sfw",
  );
  const sfwRegions = lobbies.filter(
    (l) => l.category === "regions" && l.type === "sfw",
  );
  const nsfwTopics = lobbies.filter(
    (l) => l.category === "topics" && l.type === "nsfw",
  );

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/30 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-30 w-80 md:w-96 border-r border-slate-200 bg-white flex flex-col h-full flex-shrink-0 select-none transition-transform duration-300 transform md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Profile Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center overflow-hidden border border-slate-200 shadow-sm">
              <img
                src="/logo.svg"
                alt="PureTalk Icon"
                className="w-7 h-auto object-contain"
              />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">{userName}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="text-[10px] text-slate-400 font-mono">
                  UUID: <code>{userAlias.substring(0, 8)}...</code>
                </p>
                <span>•</span>
                <button
                  onClick={onOpenProfile}
                  className="text-[10px] font-bold text-indigo-500 hover:text-indigo-700 transition-colors uppercase tracking-wider cursor-pointer"
                >
                  ✏️ Edit Profile
                </button>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm">
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              <span>{coins}</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Channels */}
        <div
          className="flex-1 overflow-y-auto p-2 space-y-2"
          style={{ scrollbarWidth: "thin" }}
        >
          <div className="px-3 py-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
            // CHANNELS_STATION
          </div>

          <div className="space-y-1">
            <button
              onClick={onLeaveLounge}
              className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all border ${
                chatState === "connected" || chatState === "searching"
                  ? "bg-indigo-50 border-indigo-100 text-indigo-900"
                  : "border-transparent hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xl">🕵️</span>
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 flex items-center gap-1">
                    1-on-1 Chat
                    {chatState === "connected" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    {chatState === "connected"
                      ? "Connected with partner"
                      : chatState === "searching"
                        ? "Searching..."
                        : "Idle"}
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <span>🟢 Public Lounges (SFW)</span>
            </div>

            {sfwGeneralLobbies.map((lobby) => (
              <button
                key={lobby.id}
                onClick={() => onJoinLounge(lobby.id)}
                className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all border ${
                  activeRoom === lobby.id
                    ? "bg-indigo-50 border-indigo-100 text-indigo-955 font-bold"
                    : "border-transparent hover:bg-slate-50 text-slate-700"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl">{lobby.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-sm">{lobby.name}</div>
                    <p className="text-[10px] text-slate-400 truncate font-normal">
                      Interactive lobby lounge
                    </p>
                  </div>
                </div>
              </button>
            ))}

            {sfwTopics.length > 0 && (
              <div>
                <button
                  onClick={() => setSfwTopicsOpen(!sfwTopicsOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>🏷️ Special Topics</span>
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                      {sfwTopics.length}
                    </span>
                  </div>
                  {sfwTopicsOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>

                {sfwTopicsOpen && (
                  <div className="pl-2 space-y-1 mt-1 transition-all duration-300">
                    {sfwTopics.map((lobby) => (
                      <button
                        key={lobby.id}
                        onClick={() => onJoinLounge(lobby.id)}
                        className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between transition-all border ${
                          activeRoom === lobby.id
                            ? "bg-indigo-50/50 border-indigo-100 text-indigo-955 font-semibold"
                            : "border-transparent hover:bg-slate-50 text-slate-600"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base">{lobby.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-xs">{lobby.name}</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {sfwRegions.length > 0 && (
              <div>
                <button
                  onClick={() => setSfwRegionsOpen(!sfwRegionsOpen)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-1">
                    <span>🌍 Regional & Nations</span>
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                      {sfwRegions.length}
                    </span>
                  </div>
                  {sfwRegionsOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>

                {sfwRegionsOpen && (
                  <div className="pl-2 space-y-1 mt-1 transition-all duration-300">
                    {sfwRegions.map((lobby) => (
                      <button
                        key={lobby.id}
                        onClick={() => onJoinLounge(lobby.id)}
                        className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between transition-all border ${
                          activeRoom === lobby.id
                            ? "bg-indigo-50/50 border-indigo-100 text-indigo-955 font-semibold"
                            : "border-transparent hover:bg-slate-50 text-slate-600"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-base">{lobby.emoji}</span>
                          <div className="min-w-0">
                            <div className="text-xs">{lobby.name}</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {nsfwEnabled &&
            (nsfwGeneralLobbies.length > 0 || nsfwTopics.length > 0) && (
              <div className="space-y-1 pt-2 border-t border-slate-100">
                <div className="px-3 py-1 text-[10px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1">
                  <span>🔞 Private Dens (NSFW)</span>
                </div>

                {nsfwGeneralLobbies.map((lobby) => (
                  <button
                    key={lobby.id}
                    onClick={() => onJoinLounge(lobby.id)}
                    className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all border ${
                      activeRoom === lobby.id
                        ? "bg-red-50 border-red-100 text-red-955 font-bold"
                        : "border-transparent hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl">{lobby.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-sm text-red-700">{lobby.name}</div>
                        <p className="text-[10px] text-slate-400 truncate font-normal">
                          Interactive adult den
                        </p>
                      </div>
                    </div>
                  </button>
                ))}

                {nsfwTopics.length > 0 && (
                  <div>
                    <button
                      onClick={() => setNsfwTopicsOpen(!nsfwTopicsOpen)}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                    >
                      <div className="flex items-center gap-1">
                        <span>🔥 Adult Channels</span>
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                          {nsfwTopics.length}
                        </span>
                      </div>
                      {nsfwTopicsOpen ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {nsfwTopicsOpen && (
                      <div className="pl-2 space-y-1 mt-1 transition-all duration-300">
                        {nsfwTopics.map((lobby) => (
                          <button
                            key={lobby.id}
                            onClick={() => onJoinLounge(lobby.id)}
                            className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between transition-all border ${
                              activeRoom === lobby.id
                                ? "bg-red-50/50 border-red-100 text-red-955 font-semibold"
                                : "border-transparent hover:bg-slate-50 text-slate-600"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-base">{lobby.emoji}</span>
                              <div className="min-w-0">
                                <div className="text-xs">{lobby.name}</div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
        </div>

        {(onOpenParties || onOpenHub) && (
          <div className="mx-3 mb-2 grid grid-cols-2 gap-2">
            {onOpenParties && (
              <button
                onClick={() => (onOpenParties(), setSidebarOpen(false))}
                className="p-2.5 rounded-xl text-left text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100"
              >
                🎪 Parties &amp; events
              </button>
            )}
            {onOpenHub && (
              <button
                onClick={() => (onOpenHub(), setSidebarOpen(false))}
                className="p-2.5 rounded-xl text-left text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200"
                title="Everything from Telegram's hub: lounges, dens, parties, clubs"
              >
                👨‍👩‍👧‍👦 Hub &amp; clubs
              </button>
            )}
          </div>
        )}

        {onOpenInstances && (
          <button
            onClick={onOpenInstances}
            className="mx-3 mb-2 p-2.5 rounded-lg text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 border border-transparent hover:border-slate-100"
          >
            🌐 Other instances
          </button>
        )}

        {isStaff && (
          <a
            href="/admin"
            className="mx-3 mb-2 p-2.5 rounded-lg text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50 border border-transparent hover:border-indigo-100"
          >
            🛡️ Admin panel
          </a>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>SECURE_SESSION_v4.2</span>
          <Settings
            onClick={onOpenProfile} // 🎯 This connects the click to App.tsx
            className="w-4 h-4 cursor-pointer hover:text-slate-600 transition-colors"
          />
        </div>
      </aside>
    </>
  );
}
