// Live network statistics for staff: the whole network now and lately, this server over time,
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
  registered: number;
  guests: number;
  new24h: number;
  msgs: Msgs;
};
type Totals = { servers: number; online: number; searching: number; active24h: number; active7d: number; registered: number; msgs24h: number; msgs7d: number };
type Inst = {
  name: string;
  url: string;
  title?: string;
  here: boolean;
  reachable: boolean;
  online: number | null;
  active24h: number | null;
  msgs24h: number | null;
  registered: number | null;
  rooms: number | null;
  nsfw: boolean;
};
type Stats = {
  here: Here;
  self: { name: string; url: string };
  totals: Totals;
  instances: Inst[];
  series: { msgsHourly: { t: string; n: number }[]; msgsDaily: { date: string; n: number }[]; matchesDaily: { date: string; n: number }[] };
  cross: { matches7d: number; visitsIn7d: number; visitsOut7d: number };
};

const WINDOWS = [
  { key: "h1", label: "1h" },
  { key: "h24", label: "24h" },
  { key: "d7", label: "7d" },
  { key: "d30", label: "30d" },
] as const;
type WinKey = (typeof WINDOWS)[number]["key"];

const n = (x: number | null | undefined) => (x == null ? "–" : x.toLocaleString());

function Tile({ value, label, note }: { value: React.ReactNode; label: string; note?: string }) {
  return (
    <div className="p-3 rounded-xl border border-slate-200 bg-white">
      <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{value}</div>
      <div className="text-xs font-semibold text-slate-700">{label}</div>
      {note && <div className="text-[11px] text-slate-400">{note}</div>}
    </div>
  );
}

function Sparkline({ data }: { data: { t: string; n: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div className="flex items-end gap-[3px] h-16" title="messages per hour, last 24h">
      {data.map((d) => {
        const hh = d.t.slice(11, 13);
        return (
          <div key={d.t} className="flex-1 bg-indigo-100 rounded-sm relative group" style={{ height: `${Math.max(3, (d.n / max) * 100)}%` }}>
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 hidden group-hover:block text-[10px] font-semibold text-slate-600 whitespace-nowrap">
              {hh}:00 · {d.n}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function NetworkNumbers() {
  const [s, setS] = useState<Stats | null>(null);
  const [win, setWin] = useState<WinKey>("h24");

  useEffect(() => {
    const load = () => admin<Stats>("GET", "/network").then(setS, () => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60000);
    return () => clearInterval(t);
  }, []);
  if (!s) return null;

  // The server may not have updated yet (no totals/instances): show the basics it does send.
  if (!s.totals || !s.instances || !s.series) {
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

  // Totals aggregate across servers only for the windows peers report (24h, 7d); 1h/30d are this server's.
  const netMsgs = win === "h24" ? s.totals.msgs24h : win === "d7" ? s.totals.msgs7d : s.here.msgs[win];
  const netMsgsNote = win === "h24" || win === "d7" ? "whole network" : `${s.self.name} only`;
  const active = win === "h1" ? s.here.active24h : win === "d30" ? s.here.active30d : win === "d7" ? s.totals.active7d : s.totals.active24h;
  const activeNote = win === "d7" ? "network, 7d" : win === "h24" ? "network, 24h" : `${s.self.name}, ${win === "h1" ? "24h" : "30d"}`;

  return (
    <div className="space-y-5">
      {/* Across the network, right now */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-slate-700">Across the network</h3>
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs">
            {WINDOWS.map((w) => (
              <button
                key={w.key}
                onClick={() => setWin(w.key)}
                className={`px-2.5 py-1 font-semibold ${win === w.key ? "bg-indigo-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Tile value={n(s.totals.online)} label="online now" note={`${n(s.here.online)} on ${s.self.name}`} />
          <Tile value={n(active)} label="active people" note={activeNote} />
          <Tile value={n(netMsgs)} label="messages" note={netMsgsNote} />
          <Tile value={n(s.totals.searching)} label="looking for a chat" note={`${n(s.here.searching)} here`} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
          <Tile value={n(s.totals.registered)} label="registered accounts" note={`${n(s.here.new24h)} new here in 24h`} />
          <Tile value={n(s.totals.servers)} label="servers up" note={`${s.instances.length} known`} />
          <Tile value={n(s.cross.matches7d)} label="cross-server chats" note="last 7 days" />
          <Tile value={n(s.cross.visitsIn7d)} label="visits in" note={`7d · ${n(s.cross.visitsOut7d)} out`} />
        </div>
      </div>

      {/* This server over the last 24 hours */}
      <div>
        <h3 className="text-sm font-bold text-slate-700 mb-2">
          {s.self.name}: messages per hour <span className="font-normal text-slate-400">(last 24h)</span>
        </h3>
        <div className="p-3 rounded-xl border border-slate-200 bg-white">
          <Sparkline data={s.series.msgsHourly} />
          <div className="mt-2 text-[11px] text-slate-400">
            {s.here.msgs.h1.toLocaleString()} this hour · {s.here.msgs.h24.toLocaleString()} in 24h · {s.here.msgs.d7.toLocaleString()} in 7d ·{" "}
            {s.here.msgs.d30.toLocaleString()} in 30d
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
                <th className="text-right font-semibold px-3 py-2">Online</th>
                <th className="text-right font-semibold px-3 py-2">Active 24h</th>
                <th className="text-right font-semibold px-3 py-2">Msgs 24h</th>
                <th className="text-right font-semibold px-3 py-2">Accounts</th>
                <th className="text-right font-semibold px-3 py-2">Rooms</th>
              </tr>
            </thead>
            <tbody>
              {s.instances.map((i) => (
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
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.online)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.active24h)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.msgs24h)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.registered)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-700">{n(i.rooms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Older servers may show “–” until they update: the finer numbers are reported by servers running this version. Updates every 60s.
        </p>
      </div>
    </div>
  );
}
