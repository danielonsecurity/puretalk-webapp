// src/admin/AdminApp.tsx
//
// The staff panel at /admin. Uses the same login (web session) as the chat
// app; the server decides what each role may see and do (/api/admin/*).

import { brandName } from "../lib/brand";
import NetworkNumbers from "./NetworkNumbers";
import { explainPeerError } from "./federationText";
import { ConnectionCheck } from "./ConnectionCheck";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bot,
  Gavel,
  Globe2,
  Home,
  Lock,
  Megaphone,
  MessageSquare,
  RefreshCw,
  ScrollText,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { apiRequest } from "../services/api";

import SetupWizard from "./SetupWizard";

import { admin } from "./api";
import ToolsTab, { ToolRunner, loadCatalog, type Command } from "./ToolsTab";

type Role = "admin" | "mod";
type Me = { id: string; role: Role; name: string; setup_done?: boolean };
type UserRow = {
  id: string;
  alias: string;
  name: string;
  state: string;
  room: string | null;
  age: string;
  gender: string;
  status: string;
  role: Role | null;
  reports: number;
  lastActive: number;
  createdAt: number;
  coins: number;
  email: string | null;
  telegramId: string | null;
  banned: boolean;
  jailedUntil: number | null;
  isBot: boolean;
  fedPeer: string | null;
};

const ago = (ts: number) => {
  if (!ts) return "never";
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};
const when = (ts: number) => (ts ? new Date(ts).toLocaleString() : "—");

function Badge({ tone, children }: { tone: "red" | "amber" | "indigo" | "slate" | "emerald" | "violet"; children: React.ReactNode }) {
  const tones = {
    red: "bg-red-50 text-red-700 border-red-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    violet: "bg-violet-50 text-violet-700 border-violet-100",
  };
  return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${tones[tone]}`}>{children}</span>;
}

function UserBadges({ u }: { u: UserRow }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {u.role && <Badge tone="indigo">{u.role}</Badge>}
      {u.banned && <Badge tone="red">banned</Badge>}
      {u.jailedUntil !== null && <Badge tone="amber">jailed</Badge>}
      {u.isBot && <Badge tone="violet">bot</Badge>}
      {u.fedPeer && <Badge tone="slate">🌐 {u.fedPeer}</Badge>}
      {u.status !== "registered" && <Badge tone="slate">{u.status}</Badge>}
      {u.reports > 0 && <Badge tone="red">{u.reports} reports</Badge>}
    </span>
  );
}

// ---------------------------------------------------------------------------

type Tab = "overview" | "setup" | "users" | "reports" | "shoutouts" | "rooms" | "bots" | "peers" | "audit" | "tools";
const TABS: { id: Tab; label: string; icon: typeof Home; admin?: boolean }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "users", label: "Users", icon: Users },
  { id: "reports", label: "Reports", icon: ShieldAlert },
  { id: "shoutouts", label: "Shoutouts", icon: Megaphone },
  { id: "rooms", label: "Rooms & games", icon: MessageSquare },
  { id: "bots", label: "Bots", icon: Bot },
  { id: "peers", label: "Federation", icon: Globe2 },
  { id: "audit", label: "Audit log", icon: ScrollText },
  { id: "tools", label: "Tools", icon: Wrench },
  { id: "setup", label: "Setup", icon: Settings, admin: true },
];

export default function AdminApp() {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) as Tab) || "overview");
  const [openUser, setOpenUser] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    admin<Me>("GET", "/me").then(
      (m) => {
        setMe(m);
        // A new server: the admin lands in the setup wizard until it's finished.
        if (m.role === "admin" && m.setup_done === false) setTab("setup");
      },
      (e) => setError(e.message),
    );
  }, []);
  useEffect(() => {
    location.hash = tab;
  }, [tab]);
  const notify = useCallback((t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 3500);
  }, []);

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md text-center shadow-sm">
          <Shield className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h1 className="font-bold text-slate-800 mb-2">{brandName()} admin</h1>
          <p className="text-sm text-slate-500 mb-4">{error}</p>
          <a href="/" className="text-indigo-600 font-semibold text-sm">
            Go to the app
          </a>
        </div>
      </div>
    );
  if (!me) return <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading…</div>;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800">
      <nav className="md:w-56 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex md:flex-col overflow-x-auto">
        <div className="hidden md:block px-4 py-5 border-b border-slate-100">
          <div className="font-bold flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" /> {brandName()} admin
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {me.name} · {me.role}
          </div>
        </div>
        {TABS.filter((t) => !t.admin || me.role === "admin").map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm whitespace-nowrap ${
              tab === t.id ? "text-indigo-700 bg-indigo-50 font-semibold" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
        <a href="/" className="md:mt-auto flex items-center gap-2 px-4 py-3 text-sm text-slate-500 hover:bg-slate-50 whitespace-nowrap">
          <Home className="w-4 h-4" /> Back to chat
        </a>
      </nav>

      <main className="flex-1 p-4 md:p-8 min-w-0">
        {tab === "overview" && <Overview onTab={setTab} />}
        {tab === "setup" && me.role === "admin" && (
          <SetupWizard
            notify={notify}
            onDone={() => {
              setMe({ ...me, setup_done: true });
              setTab("overview");
            }}
          />
        )}
        {tab === "users" && <UsersTab onOpen={setOpenUser} />}
        {tab === "reports" && <ReportsTab onOpen={setOpenUser} notify={notify} />}
        {tab === "shoutouts" && <ShoutoutsTab notify={notify} />}
        {tab === "tools" && <ToolsTab />}
        {tab === "rooms" && <RoomsTab onOpen={setOpenUser} notify={notify} />}
        {tab === "bots" && <BotsTab me={me} notify={notify} onOpen={setOpenUser} />}
        {tab === "peers" && <PeersTab me={me} notify={notify} />}
        {tab === "audit" && <AuditTab onOpen={setOpenUser} />}
      </main>

      {openUser && <UserDrawer id={openUser} me={me} onClose={() => setOpenUser(null)} notify={notify} />}
      {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">{toast}</div>}
    </div>
  );
}

function useLoad<T>(path: string, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => {
    setError(null);
    admin<T>("GET", path).then(setData, (e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}

function Header({ title, onReload, children }: { title: string; onReload?: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 mb-5">
      <h1 className="text-xl font-bold mr-auto">{title}</h1>
      {children}
      {onReload && (
        <button onClick={onReload} className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50" title="Refresh">
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-white border border-slate-200 rounded-2xl shadow-sm ${className}`}>{children}</div>
);
const Failed = ({ error }: { error: string | null }) => (error ? <div className="text-sm text-red-600 mb-3">{error}</div> : null);

// ---------------------------------------------------------------------------

function Overview({ onTab }: { onTab: (t: Tab) => void }) {
  const { data, error, reload } = useLoad<any>("/overview");
  const stat = (label: string, value: number | string, tab?: Tab, tone = "text-slate-800") => (
    <button onClick={() => tab && onTab(tab)} className="text-left">
      <Card className="p-4 hover:border-indigo-200">
        <div className="text-xs text-slate-500">{label}</div>
        <div className={`text-2xl font-bold mt-1 ${tone}`}>{value}</div>
      </Card>
    </button>
  );
  return (
    <>
      <Header title="Overview" onReload={reload} />
      <Failed error={error} />
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stat("Accounts", data.users, "users")}
          {stat("Active last hour", data.active1h, "users")}
          {stat("Active last 24 h", data.active24h, "users")}
          {stat("New last 24 h", data.new24h, "users")}
          {stat("Searching", data.states.searching || 0)}
          {stat("In 1-on-1 chats", data.states.in_1v1 || 0)}
          {stat("In rooms", data.states.in_group || 0, "rooms")}
          {stat("Coins in circulation", data.coins.toLocaleString())}
          {stat("Reported users", data.reported, "reports", data.reported ? "text-red-600" : undefined)}
          {stat("Shoutouts to review", data.shoutoutsPending ?? 0, "shoutouts", data.shoutoutsPending ? "text-amber-600" : undefined)}
          {stat("Jailed", data.jailed, "users")}
          {stat("Banned", data.banned, "users")}
          {stat("Unverified accounts", data.unverified, "users")}
          {stat("Open games", data.games.werewolf + data.games.poker + data.games.masquerade, "rooms")}
          {stat("Bots", data.bots, "bots")}
          {stat("Visitors from other servers", data.visitors, "users")}
          {stat("Servers awaiting approval", data.peersPending, "peers", data.peersPending ? "text-amber-600" : undefined)}
        </div>
      )}
    </>
  );
}

const FILTERS = ["all", "active", "reported", "jailed", "banned", "unverified", "staff", "bots", "visitors"];

function UserTable({ users, onOpen }: { users: UserRow[]; onOpen: (id: string) => void }) {
  if (!users.length) return <div className="text-sm text-slate-500 p-6 text-center">Nobody here.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-slate-500 text-left">
          <tr className="border-b border-slate-100">
            <th className="p-3">Name</th>
            <th className="p-3">State</th>
            <th className="p-3 hidden md:table-cell">Age</th>
            <th className="p-3 hidden md:table-cell">Platform</th>
            <th className="p-3">Last active</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} onClick={() => onOpen(u.id)} className="border-b border-slate-50 hover:bg-indigo-50/40 cursor-pointer">
              <td className="p-3">
                <div className="font-semibold">{u.name}</div>
                <div className="text-[11px] text-slate-400 font-mono">{u.alias}</div>
                <UserBadges u={u} />
              </td>
              <td className="p-3 text-slate-600">
                {u.state}
                {u.room && <div className="text-[11px] text-slate-400">{u.room}</div>}
              </td>
              <td className="p-3 hidden md:table-cell">{u.age}</td>
              <td className="p-3 hidden md:table-cell text-slate-500">{u.telegramId ? "Telegram" : u.isBot ? "Bot" : u.fedPeer ? "Visitor" : "Web"}</td>
              <td className="p-3 text-slate-500">{ago(u.lastActive)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UsersTab({ onOpen }: { onOpen: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [offset, setOffset] = useState(0);
  const path = `/users?q=${encodeURIComponent(query)}&filter=${filter}&limit=50&offset=${offset}`;
  const { data, error, reload } = useLoad<{ users: UserRow[] }>(path);
  return (
    <>
      <Header title="Users" onReload={reload}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setOffset(0);
            setQuery(q);
          }}
          className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3"
        >
          <Search className="w-4 h-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, alias, Telegram id, email, uuid"
            className="py-2 text-sm outline-none w-64"
          />
        </form>
      </Header>
      <div className="flex flex-wrap gap-2 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => {
              setOffset(0);
              setFilter(f);
            }}
            className={`text-xs px-3 py-1.5 rounded-full border ${filter === f ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-slate-200 text-slate-600"}`}
          >
            {f}
          </button>
        ))}
      </div>
      <Failed error={error} />
      <Card>{data && <UserTable users={data.users} onOpen={onOpen} />}</Card>
      <div className="flex justify-between mt-3 text-sm">
        <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))} className="text-indigo-600 disabled:text-slate-300">
          ← Previous
        </button>
        <button disabled={!data || data.users.length < 50} onClick={() => setOffset(offset + 50)} className="text-indigo-600 disabled:text-slate-300">
          Next →
        </button>
      </div>
    </>
  );
}

function ReportsTab({ onOpen, notify }: { onOpen: (id: string) => void; notify: (t: string) => void }) {
  const { data, error, reload } = useLoad<{ reports: (UserRow & { reasons: { reason: string; n: number; last: number }[] })[] }>("/reports");
  const act = async (id: string, action: string, params: Record<string, unknown> = {}, ask?: string) => {
    if (ask && !confirm(ask)) return;
    try {
      await admin("POST", `/users/${id}/${action}`, params);
      notify("Done");
      reload();
    } catch (e: any) {
      notify(e.message);
    }
  };
  return (
    <>
      <Header title="Reported users" onReload={reload} />
      <Failed error={error} />
      <div className="space-y-3">
        {data?.reports.length === 0 && <Card className="p-6 text-sm text-slate-500 text-center">No open reports. 🎉</Card>}
        {data?.reports.map((r) => (
          <Card key={r.id} className="p-4 hover:border-indigo-200 cursor-pointer">
            <div onClick={() => onOpen(r.id)}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold">{r.name}</span>
                <UserBadges u={r} />
                <span className="text-xs text-slate-400 ml-auto">active {ago(r.lastActive)}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {r.reasons.map((x) => (
                  <span key={x.reason} className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                    {x.reason} × {x.n} <span className="text-slate-400">· {ago(x.last)}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => act(r.id, "clear_reports", {}, "Clear these reports? (Nothing happens to the user.)")} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
                Dismiss reports
              </button>
              {r.jailedUntil === null && (
                <button onClick={() => act(r.id, "jail", { minutes: 60, reason: "Reported by the community" }, "Jail for 60 minutes?")} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50">
                  Jail 1 h
                </button>
              )}
              <button
                onClick={() => {
                  const reason = prompt("Ban reason", r.reasons[0]?.reason || "");
                  if (reason !== null) act(r.id, "ban", { reason });
                }}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
              >
                Ban
              </button>
              <button onClick={() => onOpen(r.id)} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 ml-auto">
                Details
              </button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function RoomsTab({ onOpen, notify }: { onOpen: (id: string) => void; notify: (t: string) => void }) {
  const { data, error, reload } = useLoad<{ rooms: any[] }>("/rooms");
  const [room, setRoom] = useState<string | null>(null);
  const detail = useLoad<{ members: UserRow[] }>(room ? `/rooms/${encodeURIComponent(room)}` : "/rooms", [room]);
  const reset = async (id: string, game: string) => {
    if (!confirm(`Reset the ${game} game in ${id}? Players get their fees back.`)) return;
    try {
      await admin("POST", `/rooms/${encodeURIComponent(id)}/reset`, { game });
      notify(`${game} reset in ${id}`);
      reload();
    } catch (e: any) {
      notify(e.message);
    }
  };
  return (
    <>
      <Header title="Rooms & games" onReload={reload} />
      <Failed error={error} />
      <Card>
        <table className="w-full text-sm">
          <thead className="text-xs text-slate-500 text-left">
            <tr className="border-b border-slate-100">
              <th className="p-3">Room</th>
              <th className="p-3">Members</th>
              <th className="p-3">Games</th>
            </tr>
          </thead>
          <tbody>
            {data?.rooms.map((r) => (
              <tr key={r.id} className="border-b border-slate-50 align-top">
                <td className="p-3">
                  <button onClick={() => setRoom(room === r.id ? null : r.id)} className="font-semibold text-left hover:text-indigo-700">
                    {r.id}
                  </button>
                  <div className="text-[11px] text-slate-400">
                    {r.type} · {r.isLobby ? "lobby" : r.status}
                  </div>
                  {room === r.id && detail.data && "members" in detail.data && (
                    <div className="mt-2 space-y-1">
                      {detail.data.members.map((m) => (
                        <button key={m.id} onClick={() => onOpen(m.id)} className="block text-xs text-indigo-700 hover:underline">
                          {m.name} {m.isBot ? "🤖" : ""}
                        </button>
                      ))}
                      {detail.data.members.length === 0 && <div className="text-xs text-slate-400">empty</div>}
                    </div>
                  )}
                </td>
                <td className="p-3">{r.members}</td>
                <td className="p-3 space-y-1">
                  {r.games.map((g: any) => (
                    <div key={g.kind} className="flex items-center gap-2 text-xs">
                      <Badge tone={g.status === "lobby" ? "slate" : "emerald"}>
                        {g.kind} · {g.status}
                      </Badge>
                      <span className="text-slate-400">
                        {g.players} players · {ago(g.lastActionTs)}
                      </span>
                      <button onClick={() => reset(r.id, g.kind)} className="text-red-600 font-semibold">
                        Reset
                      </button>
                    </div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

function BotsTab({ me, notify, onOpen }: { me: Me; notify: (t: string) => void; onOpen: (id: string) => void }) {
  const { data, error, reload } = useLoad<{ bots: any[] }>("/bots");
  const remove = async (b: any) => {
    if (!confirm(`Delete the bot ${b.name}? Its token stops working.`)) return;
    try {
      await admin("DELETE", `/bots/${b.id}`);
      notify(`${b.name} deleted`);
      reload();
    } catch (e: any) {
      notify(e.message);
    }
  };
  return (
    <>
      <Header title="Bots" onReload={reload} />
      <Failed error={error} />
      <p className="mb-4 text-sm text-slate-600">
        A bot is a program that runs somewhere else and logs in here as its own account; this page can't start or stop it. Get
        ready-made ones from the <a className="font-semibold text-indigo-700 hover:underline" href="https://puretalk.chat/bot-store/" target="_blank" rel="noreferrer">bot store</a>,
        run them on any computer or ask whoever hosts this server, and allow them here with the link they show when they start.
      </p>
      <Card>
        <table className="w-full text-sm">
          <tbody>
            {data?.bots.length === 0 && (
              <tr>
                <td className="p-6 text-center text-slate-500">No bots yet.</td>
              </tr>
            )}
            {data?.bots.map((b) => (
              <tr key={b.id} className="border-b border-slate-50">
                <td className="p-3">
                  <button onClick={() => onOpen(b.id)} className="font-semibold hover:text-indigo-700">
                    🤖 {b.name}
                  </button>
                  <div className="text-[11px] text-slate-400">
                    by {b.owner || "—"} · {b.kind} · created {ago(b.createdAt)}
                  </div>
                </td>
                <td className="p-3 text-slate-600">
                  {b.running === undefined ? b.state : b.running ? "🟢 running" : b.lastSeen ? `⚪ last ran ${ago(b.lastSeen)}` : "⚪ never ran"}
                  {b.room && <div className="text-[11px] text-slate-400">{b.room}</div>}
                </td>
                <td className="p-3 text-right">
                  {me.role === "admin" && (
                    <button onClick={() => remove(b)} className="text-red-600 text-xs font-semibold">
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

type Peer = {
  name: string;
  url: string | null;
  status: "approved" | "pending" | "blocked";
  remote_status: string | null;
  remote_mode: string | null;
  source: "seed" | "manual" | "discovered" | "inbound";
  verified: number;
  last_error: string | null;
  public_key: string;
  last_seen: number;
  visitors: number;
  hidden: number;
  blocked_by: string | null;
  block_reason: string | null;
};
type PeerList = { listed: boolean; shareBlocks: boolean; followBlocks: string[]; peers: Peer[]; mode: "open" | "private"; self: { name: string; url: string | null }; active: number };

const SOURCE_LABEL: Record<Peer["source"], string> = {
  seed: "the main PureTalk server",
  manual: "added by you",
  discovered: "found through a peer",
  inbound: "introduced itself",
};

function PeersTab({ me, notify }: { me: Me; notify: (t: string) => void }) {
  const { data, error, reload } = useLoad<PeerList>("/peers");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const isAdmin = me.role === "admin";
  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await fn();
      if (done) notify(done);
      reload();
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (name: string, status: string) => {
    const reason = status === "blocked" ? prompt(`Block ${name}? Nobody here will meet its people any more. A short reason (optional, others see it if you share your blocks):`, "") : undefined;
    if (reason === null) return;
    run(() => admin("POST", `/peers/${encodeURIComponent(name)}`, { status, reason }), `${name}: ${status}`);
  };
  const hide = (name: string, hidden: boolean) => run(() => admin("POST", `/peers/${encodeURIComponent(name)}`, { hidden }), hidden ? `${name} is no longer listed` : `${name} is listed again`);
  const options = (o: { listed?: boolean; shareBlocks?: boolean; followBlocks?: string[] }) => run(() => admin("POST", "/federation/options", o), "Saved");
  const follow = (name: string, on: boolean) => data && options({ followBlocks: on ? [...data.followBlocks, name] : data.followBlocks.filter((n) => n !== name) });
  const remove = (name: string) =>
    confirm(`Forget ${name}? In open mode it may be found again; block it to keep it out.`) &&
    run(() => admin("DELETE", `/peers/${encodeURIComponent(name)}`), `${name} removed`);
  const add = () => run(() => admin("POST", "/peers", { url }).then(() => setUrl("")), "Server added");
  const setMode = (mode: string) => run(() => admin("POST", "/federation/mode", { mode }), mode === "open" ? "Open network" : "Private network");
  const sync = () => run(() => admin("POST", "/federation/sync", {}), "Synced");

  return (
    <>
      <Header title="Federation" onReload={reload}>
        {isAdmin && (
          <button onClick={sync} disabled={busy} className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">
            Sync now
          </button>
        )}
      </Header>
      <Failed error={error} />
      {data && (
        <>
          <div className="p-4 mb-4 rounded-xl bg-indigo-50/60 border border-indigo-100 text-sm text-slate-700 space-y-1.5">
            <div className="font-semibold">🌐 How servers connect</div>
            <p>
              <b>Open network:</b> your server joins puretalk.chat and every server it knows, by itself. Your people find them under <i>Other PureTalk servers</i> (Telegram menu, web
              Home and Rooms) and visit as themselves; theirs can visit you. It needs a public <b>https</b> address (<code>PUBLIC_BASE_URL</code>).
            </p>
            <p>
              <b>A specific server:</b> paste its address under <i>Add a server</i>. In private mode only the servers you add (or approve when they ask) are connected.
            </p>
          </div>
          <p className="text-sm text-slate-500 mb-4">
            This server is <b className="font-mono">{data.self.name}</b>
            {data.self.url ? <> at {data.self.url}</> : <> (no public address: other servers can't reach it)</>}. It federates with{" "}
            <b>{data.active}</b> server{data.active === 1 ? "" : "s"}.
          </p>

          <div className="grid md:grid-cols-2 gap-3 mb-5">
            {(["open", "private"] as const).map((m) => (
              <button
                key={m}
                disabled={!isAdmin || busy}
                onClick={() => data.mode !== m && setMode(m)}
                className={`text-left p-4 rounded-xl border-2 bg-white ${data.mode === m ? "border-indigo-600" : "border-slate-200 hover:border-slate-300"} disabled:cursor-default`}
              >
                <div className="font-semibold mb-1">{m === "open" ? "🌐 Open network" : "🔒 Private network"}</div>
                <div className="text-sm text-slate-600">
                  {m === "open"
                    ? "Connected to puretalk.chat and every server it knows; servers that introduce themselves are accepted. Block any you don't want."
                    : "Only servers you add here, or approve when they ask. Nothing is learned from others, and your peers aren't shared."}
                </div>
              </button>
            ))}
          </div>

          {isAdmin && (
            <div className="mb-5">
              <ConnectionCheck onDone={reload} />
            </div>
          )}

          <div className="mb-5">
            <NetworkNumbers />
          </div>

          {isAdmin && (
            <Card className="p-4 mb-5 space-y-3 text-sm">
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1" checked={data.listed} disabled={busy || data.mode !== "open"} onChange={(e) => options({ listed: e.target.checked })} />
                <span>
                  <b>Show this server in the public list</b>
                  <span className="block text-slate-500">
                    Every open server has a page with <a href="/servers" className="text-indigo-600 font-semibold">all servers</a>, for people choosing one. Hide servers you don't want on yours below.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1" checked={data.shareBlocks} disabled={busy} onChange={(e) => options({ shareBlocks: e.target.checked })} />
                <span>
                  <b>Share which servers I block</b>
                  <span className="block text-slate-500">Other admins can choose to block them too. They see the server's name and your reason.</span>
                </span>
              </label>
            </Card>
          )}

          {isAdmin && (
            <Card className="p-4 mb-5">
              <div className="text-sm font-semibold mb-2">Add a server</div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && url && add()}
                  placeholder="chat.example.com or 203.0.113.5:8787"
                  className="flex-1 min-w-[14rem] px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono"
                />
                <button onClick={add} disabled={busy || !url} className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50">
                  Add
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                A domain uses https. An IP address without https works too, but its traffic isn't encrypted on the way.
              </p>
            </Card>
          )}

          <Card>
            <table className="w-full text-sm">
              <tbody>
                {data.peers.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-slate-500">No other servers yet.</td>
                  </tr>
                )}
                {data.peers.map((p) => (
                  <tr key={p.name} className="border-b border-slate-50 align-top">
                    <td className="p-3">
                      <div className="font-semibold">
                        🌐 {p.name} {p.remote_mode === "private" && <span title="A private server">🔒</span>}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {SOURCE_LABEL[p.source] || p.source}
                        {p.url?.startsWith("http://") && <span className="text-amber-600"> · not encrypted (http)</span>}
                        {!p.verified && <span className="text-amber-600"> · address not checked</span>}
                      </div>
                      {p.blocked_by && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Blocked because {p.blocked_by} does{p.block_reason ? `: ${p.block_reason}` : ""}. Approve it to decide for yourself.
                        </div>
                      )}
                      {!p.blocked_by && p.block_reason && <div className="text-[11px] text-slate-500 mt-0.5">Reason: {p.block_reason}</div>}
                      {isAdmin && p.status === "approved" && (
                        <label className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                          <input type="checkbox" disabled={busy} checked={data.followBlocks.includes(p.name)} onChange={(e) => follow(p.name, e.target.checked)} /> Also block the servers it blocks
                        </label>
                      )}
                      {p.last_error && <div className="text-[11px] text-red-600 mt-0.5 max-w-md">{explainPeerError(p.last_error, data.self)}</div>}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <Badge tone={p.status === "approved" ? "emerald" : p.status === "pending" ? "amber" : "red"}>us: {p.status}</Badge>
                        {p.remote_status && (
                          <Badge tone={p.remote_status === "approved" ? "emerald" : p.remote_status === "pending" ? "amber" : "red"}>them: {p.remote_status}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-slate-500 text-xs whitespace-nowrap">
                      {p.visitors} visitors
                      <br />
                      seen {ago(p.last_seen)}
                    </td>
                    <td className="p-3 text-right space-x-3 text-xs font-semibold whitespace-nowrap">
                      {isAdmin && p.status !== "approved" && (
                        <button onClick={() => set(p.name, "approved")} className="text-emerald-700">
                          Approve
                        </button>
                      )}
                      {isAdmin && p.status !== "blocked" && (
                        <button onClick={() => set(p.name, "blocked")} className="text-red-600">
                          Block
                        </button>
                      )}
                      {isAdmin && p.status === "approved" && (
                        <button onClick={() => hide(p.name, !p.hidden)} className="text-slate-500">
                          {p.hidden ? "List" : "Unlist"}
                        </button>
                      )}
                      {isAdmin && (
                        <button onClick={() => remove(p.name)} className="text-slate-500">
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </>
  );
}

function AuditTab({ onOpen }: { onOpen: (id: string) => void }) {
  const { data, error, reload } = useLoad<{ entries: any[] }>("/audit?limit=200");
  return (
    <>
      <Header title="Audit log" onReload={reload} />
      <Failed error={error} />
      <Card>
        <table className="w-full text-sm">
          <tbody>
            {data?.entries.length === 0 && (
              <tr>
                <td className="p-6 text-center text-slate-500">No staff actions yet.</td>
              </tr>
            )}
            {data?.entries.map((e) => (
              <tr key={e.id} className="border-b border-slate-50">
                <td className="p-3 text-xs text-slate-400 whitespace-nowrap">{when(e.at)}</td>
                <td className="p-3">
                  <button onClick={() => onOpen(e.actorId)} className="font-semibold hover:text-indigo-700">
                    {e.actor}
                  </button>
                </td>
                <td className="p-3">
                  <Badge tone="indigo">{e.action}</Badge>
                </td>
                <td className="p-3">
                  {e.targetId ? (
                    <button onClick={() => onOpen(e.targetId)} className="hover:text-indigo-700">
                      {e.target}
                    </button>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="p-3 text-xs text-slate-500">{e.details ? Object.entries(e.details).map(([k, v]) => `${k}: ${v}`).join(", ") : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------

type ActionDef = {
  id: string;
  label: string;
  admin?: boolean;
  tone?: "danger" | "normal";
  ask?: { key: string; label: string; type?: "number" | "text"; default?: string }[];
  show?: (u: any) => boolean;
  confirm?: string;
};

const ACTIONS: ActionDef[] = [
  { id: "message", label: "Send message", ask: [{ key: "text", label: "Message to the user" }] },
  { id: "summon", label: "Chat with them (1-on-1)", show: (u) => !u.isBot, confirm: "End what they're doing and start a 1-on-1 with you? Open the chat app to talk." },
  { id: "kick", label: "End chat / leave room", show: (u) => u.state !== "idle" },
  { id: "jail", label: "Jail", tone: "danger", ask: [{ key: "minutes", label: "Minutes (0 = until released)", type: "number", default: "60" }, { key: "reason", label: "Reason (shown to the user)" }], show: (u) => !u.sentence },
  { id: "release", label: "Release from jail", show: (u) => !!u.sentence },
  { id: "ban", label: "Ban", tone: "danger", ask: [{ key: "reason", label: "Reason" }], show: (u) => !u.banned, confirm: "Ban this account?" },
  { id: "unban", label: "Unban", show: (u) => u.banned },
  { id: "verify", label: "Verify account", show: (u) => u.status !== "registered" },
  { id: "clear_reports", label: "Clear reports", show: (u) => u.reports > 0 },
  { id: "reset_name", label: "Reset nickname" },
  { id: "reset_password", label: "Password reset link", admin: true, show: (u) => !!u.email && u.role !== "admin", confirm: "Make a link to set a new password? Send it only to the person themselves: whoever opens it gets the account. It works once, for 24 hours." },
  { id: "coins", label: "Give / take coins", admin: true, ask: [{ key: "amount", label: "Coins (negative to take)", type: "number", default: "100" }, { key: "reason", label: "Note to the user" }] },
  { id: "premium", label: "Give premium", admin: true, ask: [{ key: "days", label: "Days", type: "number", default: "30" }] },
  { id: "set_role", label: "Make moderator", admin: true, show: (u) => !u.role && !u.isBot },
  { id: "set_role", label: "Remove moderator", admin: true, show: (u) => u.role === "mod" },
];

function UserDrawer({ id, me, onClose, notify }: { id: string; me: Me; onClose: () => void; notify: (t: string) => void }) {
  const { data: u, error, reload } = useLoad<any>(`/users/${id}`);
  const [busy, setBusy] = useState(false);
  const actions = useMemo(() => (u ? ACTIONS.filter((a) => (!a.admin || me.role === "admin") && (!a.show || a.show(u))) : []), [u, me]);

  const run = async (a: ActionDef) => {
    const params: Record<string, unknown> = {};
    for (const f of a.ask || []) {
      const v = prompt(f.label, f.default || "");
      if (v === null) return;
      params[f.key] = f.type === "number" ? Number(v) : v;
    }
    if (a.id === "set_role") params.role = u.role === "mod" ? null : "mod";
    if (a.confirm && !confirm(a.confirm)) return;
    setBusy(true);
    try {
      const r = await admin<{ link?: string }>("POST", `/users/${id}/${a.id}`, params);
      if (r?.link) prompt("Copy this link and send it to them privately:", r.link);
      notify(`${a.label}: done`);
      reload();
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  const row = (k: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 py-1.5 border-b border-slate-50 text-sm">
      <span className="text-slate-500">{k}</span>
      <span className="text-right break-all">{v}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/20" onClick={onClose}>
      <aside className="w-full max-w-md h-full bg-white shadow-xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-slate-100 p-4 flex items-center gap-2">
          <div className="font-bold mr-auto truncate">{u?.name || "User"}</div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <Failed error={error} />
          {u && (
            <>
              <UserBadges u={u} />
              <div className="mt-3">
                {row("Alias", <span className="font-mono">{u.alias}</span>)}
                {row("UUID", <span className="font-mono text-xs">{u.id}</span>)}
                {u.telegramId && row("Telegram id", <span className="font-mono">{u.telegramId}</span>)}
                {u.email && row("Email", u.email)}
                {row("Age / gender", `${u.age || "?"} / ${u.gender}`)}
                {row("NSFW", u.nsfw ? "on" : "off")}
                {row("State", `${u.state}${u.room ? ` · ${u.room}` : ""}${u.partner ? ` · with ${u.partner.name}` : ""}`)}
                {row("Coins", u.coins)}
                {u.premiumUntil > Date.now() && row("Premium until", when(u.premiumUntil))}
                {row("Last active", ago(u.lastActive))}
                {row("Joined", when(u.createdAt))}
                {row("Web sessions", u.activeSessions)}
                {u.sentence && row("Jail", `${u.sentence.jail} · ${u.sentence.until ? `until ${when(u.sentence.until)}` : "until released"}`)}
                {u.ban && row("Ban", `${u.ban.reason || ""} · ${when(u.ban.at)}`)}
                {u.bot && row("Bot", `${u.bot.kind}, owner ${u.bot.ownerId || "—"}`)}
                {u.bio && row("Bio", u.bio)}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2">
                {actions.map((a, i) => (
                  <button
                    key={`${a.id}${i}`}
                    disabled={busy}
                    onClick={() => run(a)}
                    className={`text-xs font-semibold px-3 py-2 rounded-lg border disabled:opacity-50 ${
                      a.tone === "danger" ? "border-red-200 text-red-700 hover:bg-red-50" : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {a.id === "jail" ? <Lock className="w-3 h-3 inline mr-1" /> : a.id === "ban" ? <Gavel className="w-3 h-3 inline mr-1" /> : null}
                    {a.label}
                  </button>
                ))}
              </div>

              <QuickTools userId={u.id} me={me} />

              {u.reportList.length > 0 && (
                <section className="mt-6">
                  <h3 className="text-sm font-bold mb-2">Reports</h3>
                  {u.reportList.map((r: any, i: number) => (
                    <div key={i} className="text-xs py-1 border-b border-slate-50">
                      <b>{r.reason}</b> by {r.reporter} · {ago(r.at)}
                    </div>
                  ))}
                </section>
              )}
              {u.history.length > 0 && (
                <section className="mt-6">
                  <h3 className="text-sm font-bold mb-2">Staff history</h3>
                  {u.history.map((h: any, i: number) => (
                    <div key={i} className="text-xs py-1 border-b border-slate-50">
                      <b>{h.action}</b> by {h.by} · {ago(h.at)}
                      {h.details && <span className="text-slate-400"> · {Object.values(h.details).join(", ")}</span>}
                    </div>
                  ))}
                </section>
              )}
              {u.transactions.length > 0 && (
                <section className="mt-6">
                  <h3 className="text-sm font-bold mb-2">Recent coin movements</h3>
                  {u.transactions.map((t: any, i: number) => (
                    <div key={i} className="text-xs py-1 border-b border-slate-50 flex justify-between">
                      <span>{t.type}</span>
                      <span className={t.amount < 0 ? "text-red-600" : "text-emerald-700"}>
                        {t.amount > 0 ? "+" : ""}
                        {t.amount} · {ago(t.created_at)}
                      </span>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The user panel's tools: the same commands as Tools, for this user, run inline.

const QUICK_TOOLS: { cmd: string; label: string }[] = [
  { cmd: "locate", label: "Where now" },
  { cmd: "blocks", label: "Blocks" },
  { cmd: "ledger", label: "Coin ledger" },
  { cmd: "forensic", label: "Karma breakdown" },
  { cmd: "badges", label: "Titles" },
  { cmd: "givebadge", label: "Give title" },
  { cmd: "rembadge", label: "Remove title" },
  { cmd: "repair", label: "Unstick account" },
  { cmd: "user", label: "Full Telegram card" },
];

function QuickTools({ userId, me }: { userId: string; me: Me }) {
  const [commands, setCommands] = useState<Command[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    loadCatalog().then((c) => setCommands(c.commands), () => {});
  }, []);
  const available = QUICK_TOOLS.map((q) => ({ ...q, command: commands.find((c) => c.cmd === q.cmd) })).filter((q) => q.command && (me.role === "admin" || q.command.role === "mod"));
  if (!available.length) return null;
  const current = available.find((q) => q.cmd === open);
  return (
    <section className="mt-6">
      <h3 className="text-sm font-bold mb-2">Tools</h3>
      <div className="flex flex-wrap gap-1.5">
        {available.map((q) => (
          <button
            key={q.cmd}
            onClick={() => setOpen(open === q.cmd ? null : q.cmd)}
            className={`text-xs px-2.5 py-1.5 rounded-lg border ${open === q.cmd ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 hover:bg-slate-50"}`}
          >
            {q.label}
          </button>
        ))}
      </div>
      {current?.command && (
        <div className="mt-3">
          <ToolRunner command={{ ...current.command, args: current.command.args.filter((a) => a.name !== "user") }} initial={{ user: userId }} autoRun={!current.command.args.some((a) => a.name !== "user" && !a.optional)} compact />
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Shoutouts: review the queue, take live ones down (same API as the web app's page).

type Shout = { id: string; name: string; text: string; tierLabel: string; type: string; action: string; reward: number; status: string; timeLeft: string; adult?: boolean; views: number; replies: number };

function ShoutoutsTab({ notify }: { notify: (t: string) => void }) {
  const [data, setData] = useState<{ pending: Shout[]; live: Shout[]; mine: Shout[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    apiRequest("/shoutouts").then(setData, (e: any) => setError(e.message));
  }, []);
  useEffect(load, [load]);
  const act = async (s: Shout, verb: "approve" | "reject" | "remove") => {
    if (verb !== "approve" && !confirm(verb === "reject" ? "Reject and refund the poster?" : "Take this shoutout down?")) return;
    try {
      await apiRequest(`/shoutouts/${encodeURIComponent(s.id)}${verb === "remove" ? "" : `/${verb}`}`, { method: verb === "remove" ? "DELETE" : "POST" });
      notify("Done");
      load();
    } catch (e: any) {
      notify(e.message);
    }
  };
  const meta = (s: Shout) => [s.name, s.adult === false ? "13–17" : s.adult ? "18+" : null, s.tierLabel, s.type === "nsfw" ? "🔞 NSFW" : "🟢 SFW", s.action === "bounty" ? `💰 ${s.reward}` : s.action].filter(Boolean).join(" · ");
  const live = [...(data?.live || []), ...(data?.mine || []).filter((m) => m.status === "live")];
  return (
    <>
      <Header title="Shoutouts" onReload={load} />
      <Failed error={error} />
      <h2 className="text-sm font-bold text-slate-500 mb-2">Waiting for review ({data?.pending.length ?? 0})</h2>
      <div className="space-y-2 mb-6">
        {data?.pending.length === 0 && <Card className="p-5 text-sm text-slate-500 text-center">Nothing to review.</Card>}
        {data?.pending.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="text-xs text-slate-500">{meta(s)}</div>
            <p className="text-sm mt-1 break-words">{s.text}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => act(s, "approve")} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500">
                Approve
              </button>
              <button onClick={() => act(s, "reject")} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50">
                Reject & refund
              </button>
            </div>
          </Card>
        ))}
      </div>
      <h2 className="text-sm font-bold text-slate-500 mb-2">Live ({live.length})</h2>
      <div className="space-y-2">
        {live.map((s) => (
          <Card key={s.id} className="p-4 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-slate-500">
                {meta(s)} · {s.timeLeft} · 👀 {s.views} · 💬 {s.replies}
              </div>
              <p className="text-sm mt-1 break-words">{s.text}</p>
            </div>
            <button onClick={() => act(s, "remove")} className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-700">
              Take down
            </button>
          </Card>
        ))}
      </div>
    </>
  );
}
