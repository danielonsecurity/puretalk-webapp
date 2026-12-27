// The network right now, and what it did for this server this week (GET /api/admin/network).
import { useEffect, useState } from "react";
import { admin } from "./api";

type Stats = { here: { online: number; searching: number }; servers: number; online: number; searching: number; week: { matches: number; visitsIn: number; visitsOut: number } };

export default function NetworkNumbers() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    const load = () => admin<Stats>("GET", "/network").then(setS, () => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60000);
    return () => clearInterval(t);
  }, []);
  if (!s) return null;
  const tile = (n: number, label: string, note: string) => (
    <div className="p-3 rounded-xl border border-slate-200 bg-white">
      <div className="text-2xl font-extrabold text-slate-900">{n}</div>
      <div className="text-xs font-semibold text-slate-700">{label}</div>
      <div className="text-[11px] text-slate-400">{note}</div>
    </div>
  );
  const others = `${s.servers} other server${s.servers === 1 ? "" : "s"}`;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {tile(s.online, "online now", `${s.here.online} here, the rest on ${others}`)}
      {tile(s.searching, "looking for a chat", `${s.here.searching} here`)}
      {tile(s.week.matches, "chats across servers", "last 7 days")}
      {tile(s.week.visitsIn, "visits from other servers", `last 7 days · ${s.week.visitsOut} the other way`)}
    </div>
  );
}
