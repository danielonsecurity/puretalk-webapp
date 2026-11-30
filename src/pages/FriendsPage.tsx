// src/pages/FriendsPage.tsx
//
// Friends: who's online and where, one-tap chat (a live request they can accept
// for 2 minutes, or an inbox invite if they're away), join their room, and the
// two friend settings. Same data as Telegram's Friends menu (server:
// src/core/friends.js). Also the "Friends online" strip on Home.

import { useCallback, useEffect, useState } from "react";
import { DoorOpen, MessageCircle, RefreshCw, UserMinus, Users } from "lucide-react";
import { apiRequest } from "../services/api";
import { Avatar, Button, Card, SectionTitle, Toggle, cx } from "../ui/primitives";

export type Friend = {
  id: string;
  name: string;
  status: "room" | "chat" | "searching" | "around" | "offline" | "hidden";
  online: boolean;
  where: string;
  roomId?: string;
  room?: string;
  canJoin?: boolean;
  lastSeen?: number | null;
  close?: boolean;
};
type FriendsData = { friends: Friend[]; online: number; settings: { friendAlerts: boolean; hidePresence: boolean } };

export function useFriends(pollMs = 30000) {
  const [data, setData] = useState<FriendsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    apiRequest("/friends").then(
      (d) => (setData(d), setError(null)),
      (e) => setError(e.message),
    );
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, pollMs);
    return () => clearInterval(t);
  }, [load, pollMs]);
  return { data, error, load };
}

const dot = (f: Friend) => (f.online ? "bg-emerald-500" : "bg-slate-300");

function FriendActions({ f, onJoin, onNotice, compact }: { f: Friend; onJoin: (roomId: string) => void; onNotice: (m: string) => void; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const chat = async () => {
    setBusy(true);
    try {
      const res = await apiRequest(`/friends/${encodeURIComponent(f.id)}/chat`, { method: "POST" });
      onNotice(res.live ? `Asked ${f.name}. They have 2 minutes to accept; you'll be connected right away.` : res.message);
    } catch (e: any) {
      onNotice(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex gap-1.5 flex-shrink-0">
      {f.canJoin && f.roomId && (
        <Button size="sm" variant="soft" icon={<DoorOpen className="w-3.5 h-3.5" />} onClick={() => onJoin(f.roomId!)}>
          {compact ? "Join" : `Join ${f.room || ""}`.trim()}
        </Button>
      )}
      {f.status !== "chat" && f.status !== "hidden" && (
        <Button size="sm" variant={f.online ? "primary" : "secondary"} loading={busy} icon={<MessageCircle className="w-3.5 h-3.5" />} onClick={chat}>
          {f.online ? "Chat" : "Invite"}
        </Button>
      )}
    </div>
  );
}

/** Home: friends who are on right now (hidden when none are). */
export function FriendsStrip({ onOpen, onJoin, onNotice }: { onOpen: () => void; onJoin: (roomId: string) => void; onNotice: (m: string) => void }) {
  const { data } = useFriends();
  const online = (data?.friends || []).filter((f) => f.online);
  if (!online.length) return null;
  return (
    <section>
      <SectionTitle
        action={
          <button onClick={onOpen} className="text-sm font-semibold text-indigo-600 flex items-center gap-1">
            All friends →
          </button>
        }
      >
        Friends online · {online.length}
      </SectionTitle>
      <div className="grid md:grid-cols-3 gap-3">
        {online.slice(0, 3).map((f) => (
          <Card key={f.id} className="p-3.5 flex items-center gap-3">
            <div className="relative">
              <Avatar name={f.name} size={40} />
              <span className={cx("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white", dot(f))} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-slate-900 truncate">{f.name}</div>
              <div className="text-xs text-slate-500 truncate">{f.where}</div>
            </div>
            <FriendActions f={f} onJoin={onJoin} onNotice={onNotice} compact />
          </Card>
        ))}
      </div>
    </section>
  );
}

export default function FriendsPage({ onJoin, onNotice, onInvite }: { onJoin: (roomId: string) => void; onNotice: (m: string) => void; onInvite: () => void }) {
  const { data, error, load } = useFriends(20000);

  const remove = async (f: Friend) => {
    if (!confirm(`Remove ${f.name} from your friends? You'll be removed from theirs too.`)) return;
    try {
      await apiRequest(`/friends/${encodeURIComponent(f.id)}/remove`, { method: "POST" });
      load();
    } catch (e: any) {
      onNotice(e.message);
    }
  };
  const setSetting = async (key: "friendAlerts" | "hidePresence", value: boolean) => {
    try {
      await apiRequest("/profile/update", { method: "POST", body: JSON.stringify({ [key]: value }) });
      load();
    } catch (e: any) {
      onNotice(e.message);
    }
  };

  const online = (data?.friends || []).filter((f) => f.online);
  const rest = (data?.friends || []).filter((f) => !f.online);

  const row = (f: Friend) => (
    <li key={f.id} className="group flex items-center gap-3 p-3">
      <div className="relative">
        <Avatar name={f.name} size={40} />
        <span className={cx("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white", dot(f))} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm text-slate-900 truncate">{f.name}</div>
        <div className="text-xs text-slate-500 truncate">{f.status === "hidden" ? "Status hidden" : f.where}</div>
      </div>
      <FriendActions f={f} onJoin={onJoin} onNotice={onNotice} />
      <button onClick={() => remove(f)} title={`Remove ${f.name}`} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
        <UserMinus className="w-4 h-4" />
      </button>
    </li>
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="mr-auto">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Friends</h1>
            <p className="text-sm text-slate-500 mt-1">{data ? `${data.online} of ${data.friends.length} online` : "Who's around"}</p>
          </div>
          <Button icon={<RefreshCw className="w-4 h-4" />} onClick={load}>
            Refresh
          </Button>
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}
        {!data && !error && <div className="text-sm text-slate-400">Loading…</div>}

        {data && data.friends.length === 0 && (
          <Card className="p-6 text-center space-y-3">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-600">No friends yet. After a good 1-on-1, tap <b>Add friend</b> to keep in touch, or invite someone you know.</p>
            <Button variant="soft" onClick={onInvite}>
              Invite friends
            </Button>
          </Card>
        )}

        {online.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Online now</h3>
            <Card>
              <ul className="divide-y divide-slate-100">{online.map(row)}</ul>
            </Card>
          </section>
        )}
        {rest.length > 0 && (
          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Not on right now</h3>
            <Card>
              <ul className="divide-y divide-slate-100">{rest.map(row)}</ul>
            </Card>
          </section>
        )}

        {data && (
          <Card className="p-5 space-y-4">
            <h2 className="font-bold text-slate-900">Friend settings</h2>
            <div className="flex items-center gap-3">
              <div className="mr-auto">
                <div className="text-sm font-semibold text-slate-800">Friend alerts</div>
                <div className="text-xs text-slate-500">
                  At most one quiet message a day when friends you talk to are on, and when they host a party. Chat requests from friends always come through.
                </div>
              </div>
              <Toggle checked={data.settings.friendAlerts} onChange={(v) => setSetting("friendAlerts", v)} />
            </div>
            <div className="flex items-center gap-3">
              <div className="mr-auto">
                <div className="text-sm font-semibold text-slate-800">Show friends when I'm on</div>
                <div className="text-xs text-slate-500">Off: friends see you as ⚪ with no "last seen", and can't see which room you're in.</div>
              </div>
              <Toggle checked={!data.settings.hidePresence} onChange={(v) => setSetting("hidePresence", !v)} />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
