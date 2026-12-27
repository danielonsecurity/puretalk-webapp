// src/pages/HomePage.tsx — where you land: meet someone, join a room, see what's on.
import { brandName } from "../lib/brand";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarClock, Coins, Compass, Gift, HelpCircle, Inbox, Megaphone, Sparkles, Target, Trophy, Users } from "lucide-react";
import { apiRequest } from "../services/api";
import { Badge, Button, Card, SectionTitle } from "../ui/primitives";
import { ShoutoutStrip } from "./ShoutoutsPage";
import { FriendsStrip } from "./FriendsPage";
import { EventsStrip } from "./EventsPage";

export type Lobby = { id: string; name: string; emoji: string; type: string; category: string; members?: number; staffOnly?: boolean };
type Party = { id: string; name: string; type: string; status: string; startsAt: number | null; members: number; rsvps: number; max: number };

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function HomePage({
  name,
  coins,
  lobbies,
  activeRoom,
  onMatch,
  onTargeted,
  onJoinRoom,
  onRooms,
  onParties,
  onShoutouts,
  onFriends,
  onEvents,
  onShop,
  onNetwork,
  onNotice,
  onJoined,
  onAction,
}: {
  name: string;
  coins: number;
  lobbies: Lobby[];
  activeRoom: string | null;
  onMatch: () => void;
  onTargeted: () => void;
  onJoinRoom: (id: string) => void;
  onRooms: () => void;
  onParties: () => void;
  onShoutouts: () => void;
  onFriends: () => void;
  onEvents: () => void;
  onShop: () => void;
  onNetwork: () => void;
  onNotice: (msg: string) => void;
  /** Answering a shoutout put you in a room. */
  onJoined: () => void;
  /** Runs a PureTalk menu (shown under Messages). */
  onAction: (data: string) => void;
}) {
  const [live, setLive] = useState<{ searching: number; chatting: number; inRooms: number } | null>(null);
  const [parties, setParties] = useState<Party[]>([]);
  useEffect(() => {
    const load = () => apiRequest("/live").then(setLive, () => {});
    load();
    const t = setInterval(load, 20000);
    apiRequest("/parties").then((d) => setParties([...(d.mine || []), ...(d.parties || [])].slice(0, 3)), () => {});
    return () => clearInterval(t);
  }, []);

  const rooms = [...lobbies].filter((l) => !l.staffOnly).sort((a, b) => (b.members || 0) - (a.members || 0)).slice(0, 6);
  const online = live ? live.searching + live.chatting + live.inRooms : null;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-8">
        <div className="flex items-center gap-3">
          <div className="mr-auto">
            <p className="text-sm text-slate-500">{greeting()},</p>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{name || "there"}</h1>
          </div>
          <button onClick={onShop} className="flex items-center gap-1.5 h-9 px-3 rounded-full bg-amber-50 text-amber-700 text-sm font-bold hover:bg-amber-100">
            <Coins className="w-4 h-4" /> {coins}
          </button>
        </div>

        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl p-6 md:p-10 bg-gradient-to-br from-brand-600 via-brand-500 to-brand-violet text-snow shadow-lift">
          <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-snow/10" />
          <div className="absolute right-16 bottom-[-4rem] w-40 h-40 rounded-full bg-snow/10" />
          <div className="relative max-w-lg">
            <Badge className="!bg-snow/15 !text-snow mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
              {online === null ? "Live" : `${online} online now`}
            </Badge>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight">Talk to someone new.</h2>
            <p className="mt-2 text-snow/80 md:text-lg">Anonymous, one-on-one, right now. Skip anytime.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <button onClick={onMatch} className="h-12 px-6 rounded-2xl bg-snow text-brand-700 font-bold flex items-center gap-2 hover:bg-snow/90 shadow-sm">
                <Sparkles className="w-5 h-5" /> Start a chat
              </button>
              <button onClick={onTargeted} className="h-12 px-5 rounded-2xl bg-snow/15 hover:bg-snow/25 font-semibold flex items-center gap-2">
                <Target className="w-5 h-5" /> With filters
              </button>
            </div>
            {live && (
              <div className="mt-6 flex gap-5 text-sm text-snow/80">
                <span>
                  <b className="text-snow">{live.searching}</b> searching
                </span>
                <span>
                  <b className="text-snow">{live.chatting}</b> in chats
                </span>
                <span>
                  <b className="text-snow">{live.inRooms}</b> in rooms
                </span>
              </div>
            )}
          </div>
        </div>

        <FriendsStrip onOpen={onFriends} onJoin={onJoinRoom} onNotice={onNotice} />

        <EventsStrip onOpen={onEvents} onNotice={onNotice} onJoined={onJoined} />

        <ShoutoutStrip onOpen={onShoutouts} onNotice={onNotice} onJoined={onJoined} />

        {/* Rooms */}
        <section>
          <SectionTitle
            action={
              <button onClick={onRooms} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
                All rooms <ArrowRight className="w-4 h-4" />
              </button>
            }
          >
            Rooms
          </SectionTitle>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {rooms.map((r) => (
              <button
                key={r.id}
                onClick={() => onJoinRoom(r.id)}
                className="text-left p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-300 hover:shadow-soft transition group"
              >
                <div className="flex items-start justify-between">
                  <div className="text-2xl">{r.emoji}</div>
                  {activeRoom === r.id ? <Badge tone="emerald">You're here</Badge> : r.type === "nsfw" && <Badge tone="red">18+</Badge>}
                </div>
                <div className="mt-3 font-semibold text-slate-900 truncate">{r.name}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                  <Users className="w-3 h-3" /> {r.members || 0} here
                </div>
              </button>
            ))}
            {rooms.length === 0 && <div className="col-span-full text-sm text-slate-500">No rooms on this server yet.</div>}
          </div>
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Parties */}
          <section>
            <SectionTitle
              action={
                <button onClick={onParties} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
                  All parties <ArrowRight className="w-4 h-4" />
                </button>
              }
            >
              Parties
            </SectionTitle>
            <Card className="divide-y divide-slate-100">
              {parties.map((p) => (
                <button key={p.id} onClick={onParties} className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50 first:rounded-t-2xl last:rounded-b-2xl">
                  <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center text-lg">{p.status === "live" ? "🎉" : "📅"}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {p.status === "live" ? `Live · ${p.members}/${p.max}` : `${p.startsAt ? new Date(p.startsAt).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "Soon"} · ${p.rsvps} going`}
                    </div>
                  </div>
                </button>
              ))}
              {parties.length === 0 && (
                <div className="p-5 text-sm text-slate-500 flex items-center gap-3">
                  <CalendarClock className="w-5 h-5 text-slate-400" />
                  <span className="flex-1">Nothing planned yet.</span>
                  <Button size="sm" variant="soft" onClick={onParties}>
                    Host one
                  </Button>
                </div>
              )}
            </Card>
          </section>

          {/* Explore */}
          <section>
            <SectionTitle>Explore</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Tile icon={<Compass className="w-5 h-5" />} title="Hub & clubs" text="Dens, clubs, polls" onClick={() => onAction("start_group")} />
              <Tile icon={<CalendarClock className="w-5 h-5" />} title="What's on" text="Events, game nights, parties" onClick={onEvents} />
              <Tile icon={<Compass className="w-5 h-5" />} title="Other servers" text="Visit the rest of the PureTalk network" onClick={onNetwork} />
              <Tile icon={<Users className="w-5 h-5" />} title="Friends" text="Who's online, chat in one tap" onClick={onFriends} />
              <Tile icon={<Inbox className="w-5 h-5" />} title="Inbox" text="Anonymous messages" onClick={() => onAction("view_inbox")} />
              <Tile icon={<Megaphone className="w-5 h-5" />} title="Shoutouts" text="Ask people to talk" onClick={onShoutouts} />
              <Tile icon={<Gift className="w-5 h-5" />} title="Shop" text="Premium, style, boosts, titles" onClick={onShop} />
              <Tile icon={<Trophy className="w-5 h-5" />} title="Leaderboard" text="Top chatters" onClick={() => onAction("view_leaderboard")} />
              <Tile icon={<HelpCircle className="w-5 h-5" />} title="Help" text={`How ${brandName()} works`} onClick={() => onAction("view_help")} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Tile({ icon, title, text, onClick }: { icon: React.ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-left p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-300 hover:shadow-soft transition flex gap-3 items-start">
      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="font-semibold text-sm text-slate-900">{title}</div>
        <div className="text-xs text-slate-500 truncate">{text}</div>
      </div>
    </button>
  );
}
