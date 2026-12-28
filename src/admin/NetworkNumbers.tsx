// Live network statistics for staff: the whole network now and lately, growth over time,
// and a per-instance breakdown (GET /api/admin/network). Refreshes while the tab is visible.
import { useEffect, useState } from "react";
import { admin } from "./api";

type Msgs = { h1: number; h24: number; d7: number; d30: number };
type Here = {
  online: number;
  searching: number;
  active24h: number;
  active7d: number;
  active30d: number;
  users: number;
  registered: number;
  guests: number;
  new24h: number;
  new7d: number;
  new30d: number;
  msgs: Msgs;
  msgsTotal: number;
};
type Totals = {
  servers: number;
  online: number;
  searching: number;
  active24h: number;
  active7d: number;
  users: number;
  registered: number;
  new7d: number;
  msgs24h: number;
  msgs7d: number;
  msgsTotal: number;
};
type Inst = {
  name: string;
  url: string;
  title?: string;
  here: boolean;
  reachable: boolean;
  online: number | null;
  active24h: number | null;
  msgsTotal: number | null;
  users: number | null;
  registered: number | null;
  new7d: number | null;
  rooms: number | null;
  nsfw: boolean;
};
type Stats = {
  here: Here;
  self: { name: string; url: string };
  totals: Totals;
  instances: Inst[];
  msgsSince: string | null;
  series: {
    msgsHourly: { t: string; n: number }[];
    msgsDaily: { date: string; n: number }[];
    matchesDaily: { date: string; n: number }[];
    userGrowth: { date: string; new: number; total: number }[];
  };
  cross: { matches7d: number; visitsIn7d: number; visitsOut7d: number };
};

const n = (x: number | null | undefined) => (x == null ? "–" : x.toLocaleString());
const shortDate = (iso: string) => {
  // 'YYYY-MM-DD' or 'YYYY-MM-DDTHH' → 'MMM D'
  const d = new Date(iso.length <= 10 ? iso + "T00:00:00Z" : iso + ":00:00Z");
  return isNaN(+d) ? iso : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

function Tile({ value, label, note }: { value: React.ReactNode; label: string; note?: string }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200 bg-white">
      <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{value}</div>
      <div className="text-xs font-semibold text-slate-700">{label}</div>
      {note && <div className="text-[11px] text-slate-400">{note}</div>}
    </div>
  );
}

// A lightweight bar chart (no chart library — CSP is script-src 'self'). Hover a bar for its value.
function BarChart({
  data,
  accent = "bg-indigo-400",
  height = "h-40",
  xevery = 5,
}: {
  data: { label: string; value: number; tick: string }[];
  accent?: string;
  height?: string;
  xevery?: number;
}) {
  const hi = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      {/* items-stretch gives each column the row's fixed height, so the bars' % heights resolve */}
      <div className={`flex items-stretch gap-[2px] ${height}`}>
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col justify-end group relative min-h-0">
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 hidden group-hover:block text-[10px] font-semibold text-slate-700 bg-white border border-slate-200 rounded px-1 py-0.5 whitespace-nowrap z-10 shadow-sm">
              {d.label}: {d.value.toLocaleString()}
            </div>
            <div className={`${accent} rounded-t transition-all`} style={{ height: `${d.value > 0 ? Math.max(4, (d.value / hi) * 100) : 0}%` }} />
          </div>
        ))}
      </div>
      <div className="flex gap-[2px] mt-1">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center text-[9px] text-slate-400 overflow-hidden whitespace-nowrap">
            {i % xevery === 0 ? d.tick : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NetworkNumbers() {
  const [s, setS] = useState<Stats | null>(null);
  const [growth, setGrowth] = useState<"total" | "new">("total");

  useEffect(() => {
    const load = () => admin<Stats>("GET", "/network").then(setS, () => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60000);
    return () => clearInterval(t);
  }, []);
  if (!s) return null;

  // The server may not have updated yet, or be a mid-version (e.g. series without userGrowth):
  // only the full new payload drives the rich panel; anything older falls back to the basics.
  if (!s.totals || !s.instances || !s.series || !s.series.userGrowth || !s.series.msgsHourly) {
    const old = s as unknown as { online: number; searching: number; week?: { matches: number; visitsIn: number; visitsOut: number } };
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Tile value={n(old.online)} label="online now" />
        <Tile value={n(old.searching)} label="looking for a chat" />
        <Tile value={n(old.week?.matches)} label="cross-server chats" note="last 7 days" />
        <Tile value={n(old.week?.visitsIn)} label="visits in" note={`7d · ${n(old.week?.visitsOut)} out`} />
      </div>
    );
  }

  const t = s.totals;
  const guests = Math.max(0, t.users - t.registered);
  const since = s.msgsSince ? `since ${shortDate(s.msgsSince)}` : "since tracking began";

  const userGrowthData = (s.series.userGrowth ?? []).map((d) => ({
    label: shortDate(d.date),
    value: growth === "total" ? d.total : d.new,
    tick: shortDate(d.date),
  }));
  const msgHourData = (s.series.msgsHourly ?? []).map((d) => ({ label: `${d.t.slice(11, 13)}:00`, value: d.n, tick: d.t.slice(11, 13) }));
  const instances = s.instances ?? [];

  return (
    <div className="space-y-6">
      {/* Across the network, right now */}
      <div>
        <h3 className="text-sm font-bold text-slate-700 mb-2">Across the network</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Tile value={n(t.online)} label="online now" note={`${n(s.here.online)} on ${s.self.name}`} />
          <Tile value={n(t.active24h)} label="active people (24h)" note={`${n(t.active7d)} in 7d`} />
          <Tile value={n(t.searching)} label="looking for a chat" note={`${n(s.here.searching)} here`} />
          <Tile value={n(t.msgsTotal)} label="messages all-time" note={`${n(t.msgs24h)} in 24h · ${since}`} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
          <Tile value={n(t.users)} label="total accounts" note={`across ${t.servers} servers`} />
          <Tile value={n(t.registered)} label="registered" note={`${n(guests)} guests`} />
          <Tile value={n(t.new7d)} label="new accounts (7d)" note={`${n(s.here.new24h)} today here`} />
          <Tile value={n(s.cross.matches7d)} label="cross-server chats" note={`7d · visits ${n(s.cross.visitsIn7d)} in / ${n(s.cross.visitsOut7d)} out`} />
        </div>
      </div>

      {/* User growth */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-slate-700">
            {s.self.name}: user growth <span className="font-normal text-slate-400">(last 30 days)</span>
          </h3>
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs">
            {(["total", "new"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setGrowth(m)}
                className={`px-2.5 py-1 font-semibold ${growth === m ? "bg-indigo-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
              >
                {m === "total" ? "Total accounts" : "New per day"}
              </button>
            ))}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 bg-white">
          <BarChart data={userGrowthData} accent={growth === "total" ? "bg-emerald-400" : "bg-emerald-300"} />
          <div className="mt-2 text-[11px] text-slate-400">
            {s.here.users.toLocaleString()} accounts on {s.self.name} · {s.here.new7d.toLocaleString()} new in 7d · {s.here.new30d.toLocaleString()} in 30d
          </div>
        </div>
      </div>

      {/* Messages over the last 24 hours (forward-counted) */}
      <div>
        <h3 className="text-sm font-bold text-slate-700 mb-2">
          {s.self.name}: messages per hour <span className="font-normal text-slate-400">(last 24h)</span>
        </h3>
        <div className="p-3 rounded-xl border border-slate-200 bg-white">
          <BarChart data={msgHourData} accent="bg-indigo-300" height="h-24" xevery={3} />
          <div className="mt-2 text-[11px] text-slate-400">
            {s.here.msgs.h1.toLocaleString()} this hour · {s.here.msgs.h24.toLocaleString()} in 24h · {s.here.msgs.d7.toLocaleString()} in 7d ·{" "}
            {s.here.msgsTotal.toLocaleString()} all-time. Hourly counting started {since}.
          </div>
        </div>
      </div>

      {/* Per instance */}
      <div>
        <h3 className="text-sm font-bold text-slate-700 mb-2">Per server</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs">
              <tr>
                <th className="text-left font-semibold px-3 py-2">Server</th>
                <th className="text-right font-semibold px-3 py-2">Accounts</th>
                <th className="text-right font-semibold px-3 py-2">New 7d</th>
                <th className="text-right font-semibold px-3 py-2">Online</th>
                <th className="text-right font-semibold px-3 py-2">Active 24h</th>
                <th className="text-right font-semibold px-3 py-2">Msgs all-time</th>
                <th className="text-right font-semibold px-3 py-2">Rooms</th>
              </tr>
            </thead>
            <tbody>
              {instances.map((i) => (
                <tr key={i.name} className={`border-t border-slate-100 ${i.here ? "bg-indigo-50/40" : ""}`}>
                  <td className="px-3 py-2">
                    <span className="font-semibold text-slate-800">{i.title || i.name}</span>
                    {i.here && <span className="ml-1.5 text-[10px] font-bold text-indigo-600">THIS SERVER</span>}
                    {i.nsfw && (
                      <span className="ml-1.5 text-[10px]" title="18+ allowed">
                        🔞
                      </span>
                    )}
                    {!i.reachable && <span className="ml-1.5 text-[10px] font-semibold text-rose-500">offline</span>}
                    <div className="text-[11px] text-slate-400 font-mono">{i.name}</div>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.users ?? i.registered)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.new7d)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.online)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.active24h)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.msgsTotal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.rooms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Older servers show “–” for the finer numbers until they update. Messages all-time is a lifetime counter; the hourly chart and the 24h
          figures only count forward from when this version was deployed. Updates every 60s.
        </p>
      </div>
    </div>
  );
}
