// src/components/PartiesPanel.tsx
//
// Parties and events: what's live, what's coming up (RSVP), your own (manage),
// and a form to host one. The same parties as Telegram's Party Central.

import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Check, Copy, Loader2, PartyPopper, Plus, Settings2, Users, X } from "lucide-react";
import { apiRequest } from "../services/api";

type Party = {
  id: string;
  name: string;
  type: "sfw" | "nsfw";
  status: "live" | "scheduled";
  startsAt: number | null;
  members: number;
  rsvps: number;
  max: number;
  isPrivate: boolean;
  isHost: boolean;
  rsvped: boolean;
  inside: boolean;
  link: string;
};
type PartyList = { parties: Party[]; mine: Party[]; canHostNsfw: boolean; startOptions: { mins: number; label: string }[] };

function when(p: Party) {
  if (p.status === "live" || !p.startsAt) return "Live now";
  const mins = Math.max(0, Math.round((p.startsAt - Date.now()) / 60000));
  if (mins < 60) return `Starts in ${mins} min`;
  const d = new Date(p.startsAt);
  const sameDay = d.toDateString() === new Date().toDateString();
  return `${sameDay ? "Today" : d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export default function PartiesPanel({ onClose, onManage, onChanged, asPage }: { onClose: () => void; onManage: (id: string) => void; onChanged: () => void; asPage?: boolean }) {
  const [data, setData] = useState<PartyList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [planned, setPlanned] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [hosting, setHosting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(() => {
    apiRequest("/parties").then(setData, (e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const join = async (p: Party) => {
    setBusy(p.id);
    try {
      const res = await apiRequest(`/parties/${encodeURIComponent(p.id)}/join`, { method: "POST" });
      onChanged();
      if (res.joined) onClose();
      else load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };
  const copy = async (p: Party) => {
    try {
      await navigator.clipboard.writeText(p.link);
      setCopied(p.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {}
  };

  const row = (p: Party) => (
    <li key={p.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${p.status === "live" ? "bg-emerald-50" : "bg-indigo-50"}`}>
        {p.type === "nsfw" ? "🔞" : p.status === "live" ? "🎉" : "📅"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm truncate">
          {p.name} {p.isPrivate && <span title="Private: link only">🔐</span>}
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-2">
          <span className={p.status === "live" ? "text-emerald-600 font-semibold" : ""}>{when(p)}</span>
          <span className="flex items-center gap-0.5">
            <Users className="w-3 h-3" /> {p.status === "live" ? `${p.members}/${p.max}` : `${p.rsvps} going`}
          </span>
        </div>
      </div>
      <button onClick={() => copy(p)} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-50" title="Copy invite link">
        {copied === p.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
      </button>
      {p.isHost ? (
        <button onClick={() => (onManage(p.id), onClose())} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 hover:bg-slate-50 flex items-center gap-1">
          <Settings2 className="w-3.5 h-3.5" /> Manage
        </button>
      ) : p.inside ? (
        <span className="text-xs font-bold text-emerald-600 px-2">You're in</span>
      ) : p.status === "scheduled" && p.rsvped ? (
        <span className="text-xs font-bold text-indigo-600 px-2 flex items-center gap-1">
          <Check className="w-3.5 h-3.5" /> Going
        </span>
      ) : (
        <button
          disabled={busy === p.id || (p.status === "live" && p.members >= p.max)}
          onClick={() => join(p)}
          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white disabled:opacity-50 flex items-center gap-1"
        >
          {busy === p.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {p.status === "live" ? (p.members >= p.max ? "Full" : "Join") : "I'm going"}
        </button>
      )}
    </li>
  );

  const head = (
    <div className={asPage ? "flex flex-wrap items-end gap-3 mb-6" : "flex items-center gap-2 px-5 py-4 border-b border-slate-200"}>
      {asPage ? (
        <div className="mr-auto">
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Parties &amp; events</h1>
          <p className="text-sm text-slate-500 mt-1">Small rooms people host, now or later. Up to 10 people each.</p>
        </div>
      ) : (
        <>
          <PartyPopper className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-lg mr-auto">Parties &amp; events</h2>
        </>
      )}
      <button onClick={() => setHosting(!hosting)} className={`${asPage ? "h-10 px-4 rounded-xl text-sm" : "px-3 py-1.5 rounded-lg text-xs"} font-bold bg-indigo-600 text-white flex items-center gap-1`}>
        <Plus className="w-4 h-4" /> Host a party
      </button>
      {!asPage && (
        <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700" title="Close">
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );
  // A plain function, not a component: the content must not remount on every render.
  const wrap = (children: React.ReactNode) =>
    asPage ? (
      <div className="h-full overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10">{children}</div>
      </div>
    ) : (
      <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end md:items-center justify-center p-0 md:p-6" onClick={onClose}>
        <div className="bg-slate-50 w-full md:max-w-xl max-h-[92vh] rounded-t-3xl md:rounded-3xl shadow-xl flex flex-col" onClick={(e) => e.stopPropagation()}>
          {children}
        </div>
      </div>
    );

  return wrap(
    <>
        {head}
        <div className={asPage ? "space-y-6" : "overflow-y-auto p-5 space-y-5"}>
          {error && <div className="text-sm text-red-600">{error}</div>}
          {hosting && data && (
            <HostForm
              data={data}
              onDone={(joined) => {
                setHosting(false);
                onChanged();
                if (joined) onClose();
                else load();
              }}
              onError={setError}
              onPlanned={(e) => setPlanned(e.isPrivate ? `Planned! Send people the invite link: ${e.link}` : `Planned! "${e.title}" is on What's on.`)}
            />
          )}
          {planned && <div className="text-sm text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 break-words">{planned}</div>}
          {!data && !error && <div className="text-sm text-slate-400">Loading…</div>}
          {data && data.mine.length > 0 && (
            <section>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Yours</h3>
              <ul className="space-y-2">{data.mine.map(row)}</ul>
            </section>
          )}
          {data && (
            <section>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Live and upcoming</h3>
              {data.parties.length ? (
                <ul className="space-y-2">{data.parties.map(row)}</ul>
              ) : (
                <div className="text-sm text-slate-500 p-6 text-center bg-white rounded-xl border border-slate-200">
                  No public parties right now. Host one and invite people with its link.
                </div>
              )}
            </section>
          )}
        </div>
    </>,
  );
}

function nextHour(h: number) {
  const d = new Date(Date.now() + h * 3600000);
  d.setMinutes(0, 0, 0);
  return d.getTime();
}
function localInput(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function HostForm({ data, onDone, onError, onPlanned }: { data: PartyList; onDone: (joined: boolean) => void; onError: (e: string) => void; onPlanned?: (e: { title: string; isPrivate: boolean; link: string }) => void }) {
  const [topic, setTopic] = useState("");
  const [type, setType] = useState<"sfw" | "nsfw">("sfw");
  const [isPrivate, setIsPrivate] = useState(false);
  // Now, or a real day and time: then it's an event on the schedule (What's on).
  const [later, setLater] = useState(false);
  const [when, setWhen] = useState(localInput(nextHour(2)));
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      if (later) {
        const res = await apiRequest("/events", {
          method: "POST",
          body: JSON.stringify({ title: topic, activity: "hangout", place: `party_${type}`, startsAt: new Date(when).getTime(), isPrivate }),
        });
        onPlanned?.(res.event);
        return onDone(false);
      }
      const res = await apiRequest("/parties", { method: "POST", body: JSON.stringify({ topic, type, private: isPrivate, startIn: 0 }) });
      onDone(!!res.joined);
    } catch (e: any) {
      onError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const pill = (on: boolean) => `px-3 py-1.5 rounded-lg text-xs font-semibold border ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-slate-200 text-slate-600"}`;

  return (
    <div className="p-4 rounded-2xl bg-white border border-indigo-200 space-y-3">
      <input
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        maxLength={50}
        placeholder="What's the party? e.g. Friday Movie Night"
        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
        autoFocus
      />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setIsPrivate(false)} className={pill(!isPrivate)}>
          🌍 Public
        </button>
        <button onClick={() => setIsPrivate(true)} className={pill(isPrivate)}>
          🔐 Link only
        </button>
        {data.canHostNsfw && (
          <>
            <span className="w-px bg-slate-200 mx-1" />
            <button onClick={() => setType("sfw")} className={pill(type === "sfw")}>
              🟢 SFW
            </button>
            <button onClick={() => setType("nsfw")} className={pill(type === "nsfw")}>
              🔞 18+
            </button>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        <CalendarClock className="w-4 h-4 text-slate-400" />
        <button onClick={() => setLater(false)} className={pill(!later)}>
          Now
        </button>
        <button onClick={() => setLater(true)} className={pill(later)}>
          Later
        </button>
        {later && (
          <input
            type="datetime-local"
            value={when}
            min={localInput(Date.now() + 10 * 60000)}
            onChange={(e) => setWhen(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
          />
        )}
        <button onClick={submit} disabled={busy || !topic.trim()} className="ml-auto px-4 py-2 rounded-lg text-sm font-bold bg-indigo-600 text-white disabled:opacity-50 flex items-center gap-1">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {later ? "Schedule" : "Start"}
        </button>
      </div>
      <p className="text-xs text-slate-400">
        {later ? "It's on What's on; everyone going gets a reminder and a Join button when it starts." : "You'll be in the party right away."} Up to 10 people; as host you can mute, kick and end it.
      </p>
    </div>
  );
}
