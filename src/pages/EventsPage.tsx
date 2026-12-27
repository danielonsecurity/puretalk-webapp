// src/pages/EventsPage.tsx
//
// What's on: the schedule of upcoming events (parties, game nights, hangouts in
// rooms, clubs and Telegram groups), "I'm going", Join when it starts, planning
// one, and the review queue for staff. The same schedule and rules as Telegram's
// "📅 What's on" (server: src/core/events.js). Also the strip on Home.

import { brandName } from "../lib/brand";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CalendarPlus, Check, Repeat, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { apiRequest } from "../services/api";
import { Badge, Button, Card, SectionTitle, cx } from "../ui/primitives";

export type EventItem = {
  id: string;
  title: string;
  activity: string;
  emoji: string;
  activityLabel: string;
  place: { kind: "party" | "lobby" | "club" | "tg"; roomId: string | null; name: string };
  type: "sfw" | "nsfw";
  startsAt: number;
  repeat: "none" | "daily" | "weekly";
  status: "pending" | "scheduled" | "live" | "done" | "cancelled" | "rejected" | "expired";
  isPrivate: boolean;
  going: number;
  youGoing: boolean;
  host: string;
  isHost: boolean;
  link: string;
  featured?: boolean;
  prize?: number;
  prizeStatus?: "held" | "given" | "refunded" | null;
  prizeWinner?: string | null;
  canGivePrize?: boolean;
  goingNames?: string[];
};
type Place = { key: string; kind: EventItem["place"]["kind"]; name: string; type: "sfw" | "nsfw"; review: boolean };
type Activity = { key: string; emoji: string; label: string; defaultTitle: string };
type Schedule = {
  events: EventItem[];
  mine: EventItem[];
  places: Place[];
  activities: Activity[];
  pending: EventItem[];
  limits: { titleMin: number; titleMax: number; maxUpcoming: number; minAheadMs: number; maxAheadMs: number };
  prizeAmounts?: number[];
  featurePrice?: number;
  coins?: number;
  isStaff: boolean;
};

export function useEvents() {
  const [data, setData] = useState<Schedule | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    // Our clock, so the bot's messages show your time too (minutes ahead of UTC).
    const tz = -new Date().getTimezoneOffset();
    apiRequest(`/events?tz=${tz}`).then(
      (d) => (setData(d), setError(null)),
      (e) => setError(e.message),
    );
  }, []);
  useEffect(load, [load]);
  return { data, error, load };
}

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
function dayLabel(ms: number) {
  const d = new Date(ms);
  const today = new Date();
  const days = Math.round((new Date(d.toDateString()).getTime() - new Date(today.toDateString()).getTime()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
}
export const whenLabel = (e: EventItem) => (e.status === "live" ? "Happening now" : `${dayLabel(e.startsAt)} ${time(e.startsAt)}`);

/** One event: when, where, who's going, and its buttons. */
export function EventCard({ e, onNotice, onJoined, onChanged, compact, featurePrice = 300, prizeAmounts = [100, 250, 500, 1000] }: { e: EventItem; onNotice: (m: string) => void; onJoined: () => void; onChanged: () => void; compact?: boolean; featurePrice?: number; prizeAmounts?: number[] }) {
  const [prizeOpen, setPrizeOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const call = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err: any) {
      onNotice(err.message);
    } finally {
      setBusy(false);
    }
  };
  const rsvp = () =>
    call(async () => {
      await apiRequest(`/events/${e.id}/rsvp`, { method: "POST", body: JSON.stringify({ going: !e.youGoing }) });
      if (!e.youGoing) onNotice("You're going. We'll remind you 15 minutes before.");
      onChanged();
    });
  const join = () =>
    call(async () => {
      const res = await apiRequest(`/events/${e.id}/join`, { method: "POST" });
      if (res.joined) onJoined();
      else onNotice("Couldn't get you in. Check Messages for details.");
    });
  const cancel = () =>
    call(async () => {
      const all = e.repeat !== "none" && confirm(`"${e.title}" repeats. Cancel every date?\n\nOK: every date. Cancel: you can cancel just this one next.`);
      if (!all && !confirm(`Cancel "${e.title}" (${whenLabel(e)})? People going are told.`)) return;
      await apiRequest(`/events/${e.id}${all ? "?series=1" : ""}`, { method: "DELETE" });
      onChanged();
    });
  const feature = () =>
    call(async () => {
      if (!confirm(`Feature "${e.title}" for ${featurePrice} coins? It goes on top of What's on and is announced in The Lounge and The Den.`)) return;
      await apiRequest(`/events/${e.id}/feature`, { method: "POST" });
      onNotice("Featured! It's on top of What's on.");
      onChanged();
    });
  const addPrize = (amount: number) =>
    call(async () => {
      await apiRequest(`/events/${e.id}/prize`, { method: "POST", body: JSON.stringify({ amount }) });
      setPrizeOpen(false);
      onNotice(`Prize raised by ${amount} coins. You give it to someone who came once it starts.`);
      onChanged();
    });
  const givePrize = (index: number, name: string) =>
    call(async () => {
      if (!confirm(`Give the ${e.prize} coin prize to ${name}?`)) return;
      await apiRequest(`/events/${e.id}/give`, { method: "POST", body: JSON.stringify({ index }) });
      onNotice(`${e.prize} coins went to ${name}.`);
      setPrizeOpen(false);
      onChanged();
    });
  const share = () => {
    navigator.clipboard?.writeText(e.link).then(
      () => onNotice(e.isPrivate ? "Invite link copied. Send it to the people you want." : "Link copied."),
      () => onNotice(e.link),
    );
  };

  return (
    <div className={cx("rounded-2xl bg-white border", e.status === "live" ? "border-emerald-300" : "border-slate-200/80", compact ? "p-3.5" : "p-4")}>
      <div className="flex items-start gap-3">
        <div className={cx("w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0", e.status === "live" ? "bg-emerald-50" : "bg-violet-50")}>{e.emoji}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-900">{e.title}</span>
            {e.type === "nsfw" && <Badge tone="red">18+</Badge>}
            {e.status === "live" && <Badge tone="emerald">Live</Badge>}
            {e.status === "pending" && <Badge tone="amber">Waiting for review</Badge>}
            {e.isPrivate && <Badge>Invite only</Badge>}
            {e.featured && <Badge tone="amber">⭐ Featured</Badge>}
            {!!e.prize && <Badge tone="violet">🏆 {e.prizeStatus === "given" ? `${e.prize} 🪙 won by ${e.prizeWinner}` : `${e.prize} 🪙 prize`}</Badge>}
          </div>
          <div className={cx("text-sm mt-0.5", e.status === "live" ? "text-emerald-700 font-semibold" : "text-slate-700")}>
            {whenLabel(e)}
            {e.repeat !== "none" && (
              <span className="text-slate-400 font-normal">
                {" "}
                · <Repeat className="w-3 h-3 inline -mt-0.5" /> every {e.repeat === "daily" ? "day" : "week"}
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            {e.activityLabel} · {e.place.name} · by {e.host}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <Users className="w-3 h-3" /> {e.going} going{e.youGoing && !e.isHost ? " · you too" : ""}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {e.status === "live" && (
          <Button size="sm" variant="primary" loading={busy} onClick={join}>
            Join
          </Button>
        )}
        {!e.isHost && ["scheduled", "live"].includes(e.status) && (
          <Button size="sm" variant={e.youGoing ? "secondary" : "soft"} loading={busy && e.status !== "live"} onClick={rsvp} icon={e.youGoing ? <Check className="w-4 h-4" /> : undefined}>
            {e.youGoing ? "Going" : "I'm going"}
          </Button>
        )}
        {e.isHost && !compact && ["scheduled", "live"].includes(e.status) && !e.featured && !e.isPrivate && (
          <Button size="sm" variant="secondary" onClick={feature}>
            ⭐ Feature ({featurePrice} 🪙)
          </Button>
        )}
        {e.isHost && !compact && (e.canGivePrize || (["scheduled", "live"].includes(e.status) && e.prizeStatus !== "given")) && (
          <Button size="sm" variant="secondary" onClick={() => setPrizeOpen(!prizeOpen)}>
            {e.canGivePrize ? `🎁 Give the ${e.prize} 🪙 prize` : e.prize ? "🏆 Raise the prize" : "🏆 Add a prize"}
          </Button>
        )}
        {e.isHost && !compact && (
          <>
            <Button size="sm" variant="secondary" onClick={share}>
              {e.isPrivate ? "Copy invite link" : "Copy link"}
            </Button>
            <Button size="sm" variant="secondary" onClick={cancel} icon={<Trash2 className="w-4 h-4" />}>
              Cancel
            </Button>
          </>
        )}
      </div>
      {prizeOpen && (
        <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          {e.canGivePrize ? (
            <>
              <div className="text-xs text-slate-500">Who wins the {e.prize} 🪙?</div>
              <div className="flex flex-wrap gap-2">
                {(e.goingNames || []).map((n, i) => (
                  <Button key={i} size="sm" variant="soft" onClick={() => givePrize(i, n)}>
                    🏆 {n}
                  </Button>
                ))}
                {!(e.goingNames || []).length && <span className="text-xs text-slate-500">Nobody else is on the list yet.</span>}
              </div>
            </>
          ) : (
            <>
              <div className="text-xs text-slate-500">{brandName()} holds the prize; once it's on you give it to someone who came. Not given within a day after: it comes back to you.</div>
              <div className="flex flex-wrap gap-2">
                {prizeAmounts.map((n) => (
                  <Button key={n} size="sm" variant="soft" onClick={() => addPrize(n)}>
                    +{n} 🪙
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Home: what's coming up next, or an invitation to plan something. */
export function EventsStrip({ onOpen, onNotice, onJoined }: { onOpen: () => void; onNotice: (m: string) => void; onJoined: () => void }) {
  const { data, load } = useEvents();
  if (!data) return null;
  const next = data.events.slice(0, 3);
  return (
    <section>
      <SectionTitle
        action={
          <button onClick={onOpen} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
            {data.events.length > 3 ? `All ${data.events.length}` : "Schedule"} →
          </button>
        }
      >
        What's on
      </SectionTitle>
      {next.length ? (
        <div className="grid md:grid-cols-3 gap-3">
          {next.map((e) => (
            <EventCard key={e.id} e={e} compact onNotice={onNotice} onJoined={onJoined} onChanged={load} />
          ))}
        </div>
      ) : (
        <Card className="p-5 flex items-center gap-3">
          <CalendarClock className="w-5 h-5 text-violet-500 flex-shrink-0" />
          <span className="flex-1 text-sm text-slate-600">Nothing planned yet. Plan a party, a game night or a hangout, and people can say they're going.</span>
          <Button size="sm" variant="soft" onClick={onOpen}>
            Plan one
          </Button>
        </Card>
      )}
    </section>
  );
}

/** <input type="datetime-local"> value for a moment, in your clock. */
function localInput(ms: number) {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export function nextHour(offsetHours = 1) {
  const d = new Date(Date.now() + offsetHours * 3600000);
  d.setMinutes(0, 0, 0);
  return d.getTime();
}

function PlanForm({ data, onDone, onError }: { data: Schedule; onDone: (status: string) => void; onError: (m: string) => void }) {
  const [place, setPlace] = useState(data.places[0]?.key || "party_sfw");
  const [activity, setActivity] = useState(data.activities[0]?.key || "hangout");
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState(localInput(nextHour(2)));
  const [repeat, setRepeat] = useState<"none" | "daily" | "weekly">("none");
  const [isPrivate, setIsPrivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const chosen = data.places.find((p) => p.key === place);
  const act = data.activities.find((a) => a.key === activity);
  const pill = (on: boolean) => `px-3 py-1.5 rounded-lg text-xs font-semibold border ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-slate-200 text-slate-600"}`;

  const submit = async () => {
    setBusy(true);
    try {
      const res = await apiRequest("/events", {
        method: "POST",
        body: JSON.stringify({ title: title.trim() || act?.defaultTitle, activity, place, startsAt: new Date(when).getTime(), repeat, isPrivate: chosen?.kind === "party" && isPrivate }),
      });
      onDone(res.status);
    } catch (e: any) {
      onError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-4 space-y-4 border-indigo-200">
      <label className="block">
        <span className="text-xs font-semibold text-slate-600">Where</span>
        <select value={place} onChange={(e) => setPlace(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white">
          {data.places.map((p) => (
            <option key={p.key} value={p.key}>
              {p.kind === "party" ? "🎉 " : p.kind === "lobby" ? "🛋️ " : ""}
              {p.name}
              {p.review ? " (checked by a moderator)" : ""}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-400">A party room is made just for it. Your clubs and Telegram groups are listed if you run them.</span>
      </label>
      <div>
        <span className="text-xs font-semibold text-slate-600">What</span>
        <div className="mt-1 flex flex-wrap gap-2">
          {data.activities.map((a) => (
            <button key={a.key} onClick={() => setActivity(a.key)} className={pill(activity === a.key)}>
              {a.emoji} {a.label}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="text-xs font-semibold text-slate-600">Name</span>
        <input
          value={title}
          maxLength={data.limits.titleMax}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={act?.defaultTitle}
          className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
        />
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">When (your time)</span>
          <input
            type="datetime-local"
            value={when}
            min={localInput(Date.now() + data.limits.minAheadMs)}
            max={localInput(Date.now() + data.limits.maxAheadMs)}
            onChange={(e) => setWhen(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
          />
        </label>
        <div>
          <span className="text-xs font-semibold text-slate-600">Repeat</span>
          <div className="mt-1 flex gap-2">
            {(["none", "daily", "weekly"] as const).map((r) => (
              <button key={r} onClick={() => setRepeat(r)} className={pill(repeat === r)}>
                {r === "none" ? "Once" : r === "daily" ? "Every day" : "Every week"}
              </button>
            ))}
          </div>
        </div>
      </div>
      {chosen?.kind === "party" && (
        <div className="flex gap-2">
          <button onClick={() => setIsPrivate(false)} className={pill(!isPrivate)}>
            🌍 On the schedule
          </button>
          <button onClick={() => setIsPrivate(true)} className={pill(isPrivate)}>
            🔐 Invite link only
          </button>
        </div>
      )}
      <div className="flex items-center gap-3">
        <Button variant="primary" loading={busy} onClick={submit} icon={<CalendarPlus className="w-4 h-4" />}>
          Plan it
        </Button>
        <span className="text-xs text-slate-500">People going get a reminder 15 minutes before and a Join button when it starts.</span>
      </div>
    </Card>
  );
}

export default function EventsPage({ onNotice, onJoined }: { onNotice: (m: string) => void; onJoined: () => void }) {
  const { data, error, load } = useEvents();
  const [planning, setPlanning] = useState(false);

  const groups = useMemo(() => {
    const out: { key: string; label: string; items: EventItem[] }[] = [];
    if (!data) return out;
    const add = (key: string, label: string, items: EventItem[]) => items.length && out.push({ key, label, items });
    add("featured", "⭐ Featured", data.events.filter((e) => e.featured && e.status !== "live"));
    const sections: [string, EventItem[]][] = [
      ["", data.events.filter((e) => e.type !== "nsfw")],
      ["18+ · ", data.events.filter((e) => e.type === "nsfw")],
    ];
    for (const [prefix, list] of sections) {
      add(`${prefix}live`, `${prefix}Happening now`, list.filter((e) => e.status === "live"));
      const byDay = new Map<string, EventItem[]>();
      for (const e of list.filter((x) => x.status !== "live")) {
        const k = dayLabel(e.startsAt);
        byDay.set(k, [...(byDay.get(k) || []), e]);
      }
      for (const [day, items] of byDay) add(`${prefix}${day}`, `${prefix}${day}`, items);
    }
    return out;
  }, [data]);

  const review = async (e: EventItem, verb: "approve" | "reject") => {
    try {
      await apiRequest(`/events/${e.id}/${verb}`, { method: "POST" });
      load();
    } catch (err: any) {
      onNotice(err.message);
    }
  };
  const mine = (data?.mine || []).filter((e) => !data?.events.some((x) => x.id === e.id));

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="mr-auto">
            <h1 className="text-2xl font-bold text-slate-900">What's on</h1>
            <p className="text-sm text-slate-500">Parties, game nights and hangouts coming up. Times are yours.</p>
          </div>
          <Button variant={planning ? "secondary" : "primary"} onClick={() => setPlanning(!planning)} icon={planning ? <X className="w-4 h-4" /> : <CalendarPlus className="w-4 h-4" />}>
            {planning ? "Close" : "Plan an event"}
          </Button>
        </div>
        {error && <div className="text-sm text-red-600">{error}</div>}
        {planning && data && (
          <PlanForm
            data={data}
            onError={onNotice}
            onDone={(status) => {
              setPlanning(false);
              onNotice(status === "pending" ? "Planned! A moderator checks it, then it's on the schedule." : "Planned! It's on the schedule.");
              load();
            }}
          />
        )}

        {data?.isStaff && data.pending.length > 0 && (
          <section>
            <SectionTitle>
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" /> Waiting for review
              </span>
            </SectionTitle>
            <div className="space-y-2">
              {data.pending.map((e) => (
                <Card key={e.id} className="p-3.5 flex items-center gap-3">
                  <div className="text-xl">{e.emoji}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{e.title}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {whenLabel(e)} · {e.place.name} · by {e.host}
                      {e.type === "nsfw" ? " · 18+" : ""}
                    </div>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => review(e, "approve")}>
                    Approve
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => review(e, "reject")}>
                    Reject
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        )}

        {mine.length > 0 && (
          <section>
            <SectionTitle>Your plans</SectionTitle>
            <div className="space-y-3">
              {mine.map((e) => (
                <EventCard key={e.id} e={e} onNotice={onNotice} onJoined={onJoined} onChanged={load} featurePrice={data?.featurePrice} prizeAmounts={data?.prizeAmounts} />
              ))}
            </div>
          </section>
        )}

        {data && !groups.length && (
          <Card className="p-6 text-center text-sm text-slate-600">
            <CalendarClock className="w-8 h-8 text-violet-400 mx-auto mb-2" />
            Nothing planned for the next 7 days. Be the first!
          </Card>
        )}
        {groups.map((g) => (
          <section key={g.key}>
            <SectionTitle>{g.label}</SectionTitle>
            <div className="space-y-3">
              {g.items.map((e) => (
                <EventCard key={e.id} e={e} onNotice={onNotice} onJoined={onJoined} onChanged={load} featurePrice={data?.featurePrice} prizeAmounts={data?.prizeAmounts} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
