// src/pages/ShoutoutsPage.tsx
//
// Shoutouts: short posts that ask people to chat, reply anonymously or join a
// room, plus bounties. The same posts, prices and review as Telegram's board
// (server: src/core/shoutouts.js). Also the strip on Home.

import { useCallback, useEffect, useState } from "react";
import { Check, Eye, Megaphone, MessageCircle, Plus, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { apiRequest } from "../services/api";
import { Badge, Button, Card, SectionTitle, cx } from "../ui/primitives";

export type Shoutout = {
  id: string;
  name: string;
  text: string;
  tier: string;
  tierLabel: string;
  type: "sfw" | "nsfw";
  action: "chat" | "reply" | "room" | "bounty";
  actionLabel: string;
  reward: number;
  room: string | null;
  status: "live" | "pending";
  postedAt: number;
  expiresAt: number | null;
  timeLeft: string;
  mine: boolean;
  views: number;
  replies: number;
  adult?: boolean;
};
type Tier = { key: string; label: string; price: number; hours: number; isBounty: boolean };
type Board = {
  live: Shoutout[];
  mine: Shoutout[];
  pending: Shoutout[];
  tiers: Tier[];
  coins: number;
  canPostNsfw: boolean;
  room: { id: string; name: string | null } | null;
  limits: { textMin: number; textMax: number; bountyMin: number; maxOpen: number };
  isStaff: boolean;
};

export function useShoutouts() {
  const [data, setData] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    apiRequest("/shoutouts").then(
      (d) => (setData(d), setError(null)),
      (e) => setError(e.message),
    );
  }, []);
  useEffect(load, [load]);
  return { data, error, load };
}

const ACTION_ICON: Record<Shoutout["action"], string> = { chat: "💬", reply: "📬", room: "🚪", bounty: "🎯" };

/** One shoutout with its button. Replies are typed right in the card. */
export function ShoutoutCard({
  s,
  onNotice,
  onJoined,
  onChanged,
  compact,
}: {
  s: Shoutout;
  onNotice: (msg: string) => void;
  onJoined: () => void;
  onChanged: () => void;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const [done, setDone] = useState(false);

  const answer = async () => {
    if (s.action === "reply") return setReplying(true);
    setBusy(true);
    try {
      const res = await apiRequest(`/shoutouts/${encodeURIComponent(s.id)}/answer`, { method: "POST" });
      if (res.kind === "room" && res.joined) return onJoined();
      if (res.kind === "chat") onNotice(`Chat request sent to ${s.name}. You'll be connected when they accept.`);
      if (res.kind === "claim") onNotice("Claim sent. The poster will see it in their inbox.");
      if (res.kind === "room" && !res.joined) onNotice("Couldn't join that room. Check Messages for details.");
      setDone(true);
    } catch (e: any) {
      onNotice(e.message);
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  const sendReply = async () => {
    setBusy(true);
    try {
      await apiRequest(`/shoutouts/${encodeURIComponent(s.id)}/reply`, { method: "POST", body: JSON.stringify({ text: reply }) });
      setReplying(false);
      setReply("");
      setDone(true);
      onNotice(`Sent anonymously to ${s.name}'s inbox.`);
    } catch (e: any) {
      onNotice(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cx("rounded-2xl bg-white border border-slate-200/80", compact ? "p-3.5" : "p-4")}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-lg flex-shrink-0">{ACTION_ICON[s.action]}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-slate-900">{s.name}</span>
            {s.type === "nsfw" && <Badge tone="red">18+</Badge>}
            {s.action === "bounty" && <Badge tone="amber">💰 {s.reward} coins</Badge>}
            {s.room && <span className="text-xs text-slate-500">in {s.room}</span>}
          </div>
          <p className="text-[15px] text-slate-800 mt-1 break-words">{s.text}</p>
          <div className="text-xs text-slate-400 mt-1">{s.timeLeft}</div>
        </div>
      </div>
      {replying ? (
        <div className="mt-3 flex gap-2">
          <input
            autoFocus
            value={reply}
            maxLength={255}
            onChange={(e) => setReply(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && reply.trim() && sendReply()}
            placeholder="Your answer. They won't see who you are."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          />
          <Button size="sm" variant="primary" loading={busy} disabled={!reply.trim()} onClick={sendReply} icon={<Send className="w-4 h-4" />}>
            Send
          </Button>
          <button onClick={() => setReplying(false)} className="p-2 rounded-lg text-slate-400 hover:text-slate-700" title="Cancel">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="mt-3">
          {done ? (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Sent
            </span>
          ) : (
            <Button size="sm" variant="soft" loading={busy} onClick={answer}>
              {s.actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Home: a few live shoutouts, or an invitation to post one. */
export function ShoutoutStrip({ onOpen, onNotice, onJoined }: { onOpen: () => void; onNotice: (m: string) => void; onJoined: () => void }) {
  const { data, load } = useShoutouts();
  if (!data) return null;
  const live = data.live.slice(0, 3);
  return (
    <section>
      <SectionTitle
        action={
          <button onClick={onOpen} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
            {data.live.length > 3 ? `All ${data.live.length}` : "Shoutouts"} →
          </button>
        }
      >
        Looking for someone
      </SectionTitle>
      {live.length ? (
        <div className="grid md:grid-cols-3 gap-3">
          {live.map((s) => (
            <ShoutoutCard key={s.id} s={s} compact onNotice={onNotice} onJoined={onJoined} onChanged={load} />
          ))}
        </div>
      ) : (
        <Card className="p-5 flex items-center gap-3">
          <Megaphone className="w-5 h-5 text-amber-500 flex-shrink-0" />
          <span className="flex-1 text-sm text-slate-600">Nobody's shouting right now. Post what you're up for and it's announced in the rooms.</span>
          <Button size="sm" variant="soft" onClick={onOpen}>
            Post one
          </Button>
        </Card>
      )}
    </section>
  );
}

export default function ShoutoutsPage({ onNotice, onJoined }: { onNotice: (m: string) => void; onJoined: () => void }) {
  const { data, error, load } = useShoutouts();
  const [posting, setPosting] = useState(false);

  const remove = async (s: Shoutout) => {
    if (!confirm(s.status === "pending" ? "Withdraw it? You get your coins back." : s.action === "bounty" ? "Take it down? The reward comes back to you; the fee doesn't." : "Take it down? The fee isn't refunded.")) return;
    try {
      await apiRequest(`/shoutouts/${encodeURIComponent(s.id)}`, { method: "DELETE" });
      load();
    } catch (e: any) {
      onNotice(e.message);
    }
  };
  const review = async (s: Shoutout, verb: "approve" | "reject") => {
    try {
      await apiRequest(`/shoutouts/${encodeURIComponent(s.id)}/${verb}`, { method: "POST" });
      load();
    } catch (e: any) {
      onNotice(e.message);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="mr-auto">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Shoutouts</h1>
            <p className="text-sm text-slate-500 mt-1">People looking for someone right now. Answer one, or post your own.</p>
          </div>
          <button onClick={() => setPosting(!posting)} className="h-10 px-4 rounded-xl text-sm font-bold bg-indigo-600 text-white flex items-center gap-1">
            <Plus className="w-4 h-4" /> Post a shoutout
          </button>
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}
        {!data && !error && <div className="text-sm text-slate-400">Loading…</div>}
        {posting && data && (
          <PostForm
            data={data}
            onDone={(live) => {
              setPosting(false);
              onNotice(live ? "Your shoutout is live." : "Sent for review. Its time starts once a moderator approves it.");
              load();
            }}
            onError={onNotice}
          />
        )}

        {data && data.isStaff && data.pending.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Waiting for review ({data.pending.length})
            </h3>
            <ul className="space-y-2">
              {data.pending.map((s) => (
                <li key={s.id} className="p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                  <div className="text-xs text-slate-500">
                    {s.name} · {s.adult ? "18+" : "13–17"} · {s.tierLabel} · {s.type === "nsfw" ? "🔞 NSFW" : "🟢 SFW"} · {s.action === "bounty" ? `💰 ${s.reward}` : s.action}
                  </div>
                  <p className="text-sm text-slate-900 mt-1 break-words">{s.text}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="primary" onClick={() => review(s, "approve")}>
                      Approve
                    </Button>
                    <Button size="sm" onClick={() => review(s, "reject")}>
                      Reject &amp; refund
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && data.mine.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Yours</h3>
            <ul className="space-y-2">
              {data.mine.map((s) => (
                <li key={s.id} className="p-3 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 break-words">{s.text}</p>
                    <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {s.status === "pending" ? (
                        <span className="text-amber-600 font-semibold">Waiting for review</span>
                      ) : (
                        <>
                          <span className="text-emerald-600 font-semibold">Live · {s.timeLeft}</span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> {s.views} saw it
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-3.5 h-3.5" /> {s.replies} answered
                          </span>
                        </>
                      )}
                      <span>{s.tierLabel}</span>
                    </div>
                  </div>
                  <button onClick={() => remove(s)} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" title="Remove">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && (
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Live now</h3>
            {data.live.length ? (
              <div className="space-y-3">
                {data.live.map((s) => (
                  <ShoutoutCard key={s.id} s={s} onNotice={onNotice} onJoined={onJoined} onChanged={load} />
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500 p-6 text-center bg-white rounded-xl border border-slate-200">
                Nobody's shouting right now. Post one: it's announced in the rooms and shown to people waiting for a match.
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

const ACTIONS: { key: "chat" | "reply" | "room"; label: string; hint: string; placeholder: string }[] = [
  { key: "chat", label: "💬 Chat with me", hint: "People send you a chat request you can accept.", placeholder: "Anyone watching the F1 tonight? Looking for someone to yell at the screen with 🏎️" },
  { key: "reply", label: "📬 Reply anonymously", hint: "Answers arrive in your anonymous inbox.", placeholder: "What's a song that always makes your day better?" },
  { key: "room", label: "🚪 Join my room", hint: "People join the room you're in now.", placeholder: "Werewolf starts in 10 minutes, we need 3 more!" },
];

function PostForm({ data, onDone, onError }: { data: Board; onDone: (live: boolean) => void; onError: (e: string) => void }) {
  const [text, setText] = useState("");
  const [tier, setTier] = useState(data.tiers.find((t) => t.key === "standard")?.key || data.tiers[0]?.key);
  const [action, setAction] = useState<"chat" | "reply" | "room">("chat");
  const [vibe, setVibe] = useState<"sfw" | "nsfw">("sfw");
  const [reward, setReward] = useState(data.limits.bountyMin);
  const [busy, setBusy] = useState(false);
  const chosen = data.tiers.find((t) => t.key === tier);
  const isBounty = !!chosen?.isBounty;
  const cost = (data.isStaff ? 0 : chosen?.price || 0) + (isBounty ? reward : 0);
  const length = text.trim().length;
  const actions = ACTIONS.filter((a) => a.key !== "room" || data.room);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await apiRequest("/shoutouts", { method: "POST", body: JSON.stringify({ text, tier, vibe, action, reward }) });
      onDone(res.status === "live");
    } catch (e: any) {
      onError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const pill = (on: boolean) => cx("px-3 py-1.5 rounded-lg text-xs font-semibold border", on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-slate-200 text-slate-600");

  return (
    <div className="p-4 rounded-2xl bg-white border border-indigo-200 space-y-4">
      <div>
        <div className="text-xs font-bold text-slate-500 mb-1.5">How long</div>
        <div className="flex flex-wrap gap-2">
          {data.tiers.map((t) => (
            <button key={t.key} onClick={() => setTier(t.key)} className={pill(tier === t.key)}>
              {t.label} · {t.price} 🪙
            </button>
          ))}
        </div>
      </div>
      {!isBounty && (
        <div>
          <div className="text-xs font-bold text-slate-500 mb-1.5">What people can do</div>
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <button key={a.key} onClick={() => setAction(a.key)} className={pill(action === a.key)}>
                {a.key === "room" && data.room?.name ? `🚪 Join me in ${data.room.name}` : a.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">{ACTIONS.find((a) => a.key === action)?.hint}</p>
        </div>
      )}
      {data.canPostNsfw && (
        <div className="flex gap-2">
          <button onClick={() => setVibe("sfw")} className={pill(vibe === "sfw")}>
            🟢 For everyone
          </button>
          <button onClick={() => setVibe("nsfw")} className={pill(vibe === "nsfw")}>
            🔞 18+ only
          </button>
        </div>
      )}
      <div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={data.limits.textMax}
          rows={2}
          placeholder={isBounty ? "Describe the task, e.g. Draw me a cat avatar 🐱" : ACTIONS.find((a) => a.key === action)?.placeholder}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none"
          autoFocus
        />
        <div className="text-xs text-slate-400 text-right">
          {length}/{data.limits.textMax}
        </div>
      </div>
      {isBounty && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-slate-600">Reward</span>
          <input
            type="number"
            min={data.limits.bountyMin}
            value={reward}
            onChange={(e) => setReward(Math.max(0, Number(e.target.value) || 0))}
            className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 text-sm"
          />
          <span className="text-xs text-slate-400">coins, back to you if nobody gets it in 7 days</span>
        </label>
      )}
      <div className="flex items-center gap-3">
        <span className={cx("text-sm mr-auto", cost > data.coins ? "text-red-600" : "text-slate-500")}>
          {data.isStaff && !isBounty ? "Free for staff" : `${cost} 🪙 of your ${data.coins}`}
        </span>
        <Button variant="primary" loading={busy} disabled={length < data.limits.textMin || cost > data.coins || (isBounty && reward < data.limits.bountyMin)} onClick={submit}>
          Post
        </Button>
      </div>
      <p className="text-xs text-slate-400">
        A moderator checks every shoutout first, and its time starts once it's live. Live shoutouts are announced in the rooms, shown to people waiting for a match, and listed here.
      </p>
    </div>
  );
}

