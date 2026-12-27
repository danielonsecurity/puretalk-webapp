// src/pages/RoomsPage.tsx — every room this server offers, by kind, with live counts.
import { brandName } from "../lib/brand";
import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api";
import { Search, Users } from "lucide-react";
import { Badge, cx } from "../ui/primitives";
import type { Lobby } from "./HomePage";

const GROUPS: { id: string; title: string; text: string }[] = [
  { id: "general", title: "Lounges", text: "Open to everyone" },
  { id: "topics", title: "Topics", text: "For what you're into (from your interests)" },
  { id: "regions", title: "Near you", text: "Your region and country" },
  { id: "nsfw", title: "18+", text: "Adults who turned NSFW on" },
  { id: "staff", title: "Staff", text: "Only moderators see these" },
];

export default function RoomsPage({ lobbies, activeRoom, onJoin, onHub, onNetwork }: { lobbies: Lobby[]; activeRoom: string | null; onJoin: (id: string) => void; onHub: () => void; onNetwork?: () => void }) {
  const [q, setQ] = useState("");
  // Telegram groups that opened their room to PureTalk (server: platform/telegram-groups).
  const [communities, setCommunities] = useState<{ roomId: string; title: string; audience: string; inRoom: number; activeToday: number }[]>([]);
  useEffect(() => {
    apiRequest("/communities").then((d) => setCommunities(d.communities || []), () => {});
  }, []);
  const groups = useMemo(() => {
    const m = new Map<string, Lobby[]>();
    for (const l of lobbies) {
      if (q && !l.name.toLowerCase().includes(q.toLowerCase())) continue;
      const g = l.staffOnly ? "staff" : l.type === "nsfw" ? "nsfw" : l.category;
      m.set(g, [...(m.get(g) || []), l]);
    }
    for (const list of m.values()) list.sort((a, b) => (b.members || 0) - (a.members || 0));
    return m;
  }, [lobbies, q]);

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="flex flex-wrap items-end gap-3 mb-6">
          <div className="mr-auto">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Rooms</h1>
            <p className="text-sm text-slate-500 mt-1">Group chats that are always open. Jump in, say hi, leave whenever.</p>
          </div>
          <label className="flex items-center gap-2 h-10 px-3 rounded-xl bg-white border border-slate-200 w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a room" className="flex-1 bg-transparent text-sm focus:outline-none text-slate-800" />
          </label>
        </div>

        {GROUPS.filter((g) => groups.get(g.id)?.length).map((g) => (
          <section key={g.id} className="mb-8">
            <div className="flex items-baseline gap-2 mb-3">
              <h2 className="font-bold text-slate-900">{g.title}</h2>
              <span className="text-xs text-slate-500">{g.text}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groups.get(g.id)!.map((r) => {
                const here = activeRoom === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => onJoin(r.id)}
                    className={cx(
                      "flex items-center gap-3 p-3.5 rounded-2xl border text-left transition",
                      here ? "bg-indigo-50 border-indigo-300" : "bg-white border-slate-200/80 hover:border-indigo-300 hover:shadow-soft",
                    )}
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-2xl flex-shrink-0">{r.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate">{r.name}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <Users className="w-3 h-3" /> {r.members || 0} here
                      </div>
                    </div>
                    {here ? <Badge tone="indigo">Open</Badge> : r.type === "nsfw" ? <Badge tone="red">18+</Badge> : null}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {communities.filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase())).length > 0 && (
          <section className="mb-8">
            <div className="flex items-baseline gap-2 mb-3">
              <h2 className="font-bold text-slate-900">Communities</h2>
              <span className="text-xs text-slate-500">Telegram groups that opened their chat to {brandName()}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {communities
                .filter((c) => !q || c.title.toLowerCase().includes(q.toLowerCase()))
                .map((c) => {
                  const here = activeRoom === c.roomId;
                  return (
                    <button
                      key={c.roomId}
                      onClick={() => onJoin(c.roomId)}
                      className={cx(
                        "flex items-center gap-3 p-3.5 rounded-2xl border text-left transition",
                        here ? "bg-indigo-50 border-indigo-300" : "bg-white border-slate-200/80 hover:border-indigo-300 hover:shadow-soft",
                      )}
                    >
                      <div className="w-11 h-11 rounded-xl bg-sky-50 flex items-center justify-center text-2xl flex-shrink-0">👥</div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 truncate">{c.title}</div>
                        <div className="text-xs text-slate-500">
                          Telegram group · {c.activeToday} active today{c.inRoom ? ` · ${c.inRoom} from ${brandName()}` : ""}
                        </div>
                      </div>
                      {here ? <Badge tone="indigo">Open</Badge> : c.audience === "nsfw" ? <Badge tone="red">18+</Badge> : c.audience === "teens" ? <Badge tone="emerald">13–17</Badge> : null}
                    </button>
                  );
                })}
            </div>
          </section>
        )}
        {lobbies.length === 0 && <p className="text-sm text-slate-500">No rooms here yet.</p>}

        <div className="mt-4 p-4 rounded-2xl bg-white border border-slate-200/80 flex flex-wrap items-center gap-3">
          <div className="text-sm text-slate-600 mr-auto">Looking for clubs, quick group matches or someone's private den?</div>
          <button onClick={onHub} className="text-sm font-semibold text-indigo-600">
            Open the Hub →
          </button>
        </div>
        {onNetwork && (
          <div className="mt-3 p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-700 mr-auto">🌐 More rooms on other PureTalk servers: visit them as yourself.</div>
            <button onClick={onNetwork} className="text-sm font-semibold text-indigo-600">
              Other servers →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
