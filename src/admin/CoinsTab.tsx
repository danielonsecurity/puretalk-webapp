// src/admin/CoinsTab.tsx
//
// How many coins there are, where they come from and go, and what the admin gives and
// charges (core/coin-rules.js on the server).

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { admin } from "./api";

type Rule = { key: string; group: "rewards" | "prices"; label: string; hint: string | null; max: number; usual: number; value: number };
type View = { stats: { days: number; circulation: number; holders: number; clubs: number; sources: { source: string; net: number }[] }; rules: Rule[] };
type Found = { id: string; name: string; coins?: number };

const SOURCES: Record<string, string> = {
  admin: "Given or taken by admins",
  daily: "Daily visits",
  bonus: "Sign-up and profile",
  invites: "Invites",
  ratings: "Ratings",
  achievements: "Achievements",
  bought: "Bought with Telegram Stars",
  games: "Games and bets",
  tips: "Tips and gifts between people",
  bots: "Bots",
  clubs: "Clubs",
  events: "Events",
  shoutouts: "Shoutouts",
  shop: "Shop",
  other: "Other",
};
const box = "bg-white border border-slate-200 rounded-2xl shadow-sm";
const input = "border border-slate-200 rounded-xl px-3 py-2 text-sm";

export default function CoinsTab({ notify }: { notify: (t: string) => void }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const load = () => admin<View>("GET", "/coins").then(setView, (e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!view) return <Loader2 className="w-5 h-5 animate-spin text-slate-400" />;
  const { stats, rules } = view;
  const shown = (r: Rule) => draft[r.key] ?? String(r.value);
  const valid = (r: Rule) => /^\d+$/.test(shown(r)) && Number(shown(r)) <= r.max;
  const changed = rules.filter((r) => shown(r) !== String(r.value));
  const biggest = Math.max(1, ...stats.sources.map((s) => Math.abs(s.net)));

  const save = async () => {
    setBusy(true);
    try {
      setView(await admin<View>("POST", "/coins", { rules: Object.fromEntries(changed.map((r) => [r.key, Number(shown(r))])) }));
      setDraft({});
      notify("Saved");
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  const group = (id: Rule["group"], title: string, text: string) => (
    <section className={`${box} p-5`}>
      <h2 className="font-bold">{title}</h2>
      <p className="mt-1 mb-3 text-xs text-slate-500">{text}</p>
      {rules
        .filter((r) => r.group === id)
        .map((r) => (
          <label key={r.key} className="flex items-center gap-3 py-1.5 text-sm">
            <span className="mr-auto">
              {r.label}
              {(r.hint || r.value !== r.usual) && (
                <span className="block text-[11px] text-slate-400">{[r.hint, r.value !== r.usual && `usually ${r.usual}`].filter(Boolean).join(" · ")}</span>
              )}
            </span>
            <input
              inputMode="numeric"
              aria-invalid={!valid(r)}
              value={shown(r)}
              onChange={(e) => setDraft({ ...draft, [r.key]: e.target.value.trim() })}
              className={`${input} w-24 text-right ${valid(r) ? "" : "border-red-400"}`}
            />
          </label>
        ))}
    </section>
  );

  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-xl font-bold">Coins</h1>
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          ["People hold", stats.circulation],
          ["Accounts with coins", stats.holders],
          ["In club treasuries", stats.clubs],
        ].map(([label, n]) => (
          <div key={label} className={`${box} p-4`}>
            <div className="text-xs text-slate-500">{label}</div>
            <div className="text-2xl font-bold mt-1">{n.toLocaleString()}</div>
          </div>
        ))}
      </div>

      <GiveCoins notify={notify} onDone={load} />

      <section className={`${box} p-5`}>
        <h2 className="font-bold">Last {stats.days} days</h2>
        <p className="mt-1 mb-3 text-xs text-slate-500">What people gained (+) and spent (−) in total. If far more is gained than spent, coins lose their worth: lower the rewards or raise prices.</p>
        {!stats.sources.length && <p className="text-sm text-slate-500">No coins have moved yet.</p>}
        {stats.sources.map((s) => (
          <div key={s.source} className="grid grid-cols-[10rem_1fr_5rem] sm:grid-cols-[14rem_1fr_6rem] items-center gap-3 py-1 text-sm">
            <span>{SOURCES[s.source] || s.source}</span>
            <span className="h-2 rounded bg-slate-100 overflow-hidden">
              <span className={`block h-full rounded ${s.net > 0 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${Math.max(1, (100 * Math.abs(s.net)) / biggest)}%` }} />
            </span>
            <span className="text-right tabular-nums">
              {s.net > 0 ? "+" : "−"}
              {Math.abs(s.net).toLocaleString()}
            </span>
          </div>
        ))}
      </section>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {group("rewards", "Rewards", "New coins people get for free. 0 switches a reward off.")}
        {group("prices", "Prices", "Coins that are used up. 0 makes it free.")}
      </div>

      {changed.length > 0 && (
        <div className="fixed bottom-4 inset-x-4 sm:left-auto sm:w-96 z-40 flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-2xl shadow-xl">
          <span className="mr-auto text-sm">
            {changed.length} change{changed.length > 1 ? "s" : ""}
          </span>
          <button onClick={() => setDraft({})} className="px-3 py-2 text-sm font-semibold text-slate-600">
            Undo
          </button>
          <button onClick={save} disabled={busy || !changed.every(valid)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-40">
            Save
          </button>
        </div>
      )}
    </div>
  );
}

function GiveCoins({ notify, onDone }: { notify: (t: string) => void; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [who, setWho] = useState<Found | null>(null);
  const [amount, setAmount] = useState("100");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) return setFound([]);
    let current = true;
    const t = setTimeout(() => admin<{ users: Found[] }>("GET", `/users?limit=6&q=${encodeURIComponent(q.trim())}`).then((r) => current && setFound(r.users.slice(0, 6)), () => {}), 250);
    return () => {
      current = false;
      clearTimeout(t);
    };
  }, [q]);

  const n = Math.trunc(Number(amount));
  const send = async (sign: 1 | -1) => {
    if (!who) return;
    setBusy(true);
    try {
      const r = await admin<any>("POST", `/users/${who.id}/coins`, { amount: sign * n, reason });
      const now = r.result?.coins ?? r.coins;
      notify(`Done${now === undefined ? "" : `: ${who.name} has ${now.toLocaleString()} coins`}`);
      setWho(null);
      setQ("");
      setReason("");
      onDone();
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`${box} p-5`}>
      <h2 className="font-bold mb-3">Give or take coins</h2>
      {!who ? (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find someone by name or ID" className={`${input} w-full sm:w-80`} />
          <div className="mt-2 flex flex-wrap gap-2">
            {found.map((u) => (
              <button key={u.id} onClick={() => setWho(u)} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-sm font-semibold">
                {u.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setWho(null)} title="Someone else" className="px-3 py-2 rounded-lg bg-indigo-50 text-indigo-800 text-sm font-semibold">
            {who.name} ✕
          </button>
          <input aria-label="Coins" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className={`${input} w-28 text-right`} />
          <input aria-label="Note to them" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Note to them (optional)" className={`${input} flex-1 min-w-40`} />
          <button disabled={busy || !(n > 0)} onClick={() => send(1)} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-40">
            Give
          </button>
          <button disabled={busy || !(n > 0)} onClick={() => confirm(`Take ${n} coins from ${who.name}?`) && send(-1)} className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-semibold disabled:opacity-40">
            Take
          </button>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Every change is in the audit log. To give everyone coins, use Airdrop in Tools.</p>
    </section>
  );
}
