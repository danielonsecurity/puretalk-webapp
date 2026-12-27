import { invite } from "./lib/invite";
import { brandLogo, brandName } from "./lib/brand";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { loadChat, loadStart, saveStart } from "./lib/savedChat";
import { apiRequest, isLoggedOut } from "./services/api";
import { PENDING_START_KEY } from "./StartLinkPage";
import StartPage from "./components/StartPage";
import OnboardingFlow from "./components/OnboardingFlow";
import RegisterModal from "./components/RegisterModal";
import ReportDialog from "./components/ReportDialog";
import PartiesPanel from "./components/PartiesPanel";
import AppShell, { type Page } from "./shell/AppShell";
import HomePage, { type Lobby } from "./pages/HomePage";
import ShoutoutsPage from "./pages/ShoutoutsPage";
import FriendsPage from "./pages/FriendsPage";
import EventsPage from "./pages/EventsPage";
import ShopPage from "./pages/ShopPage";
import NetworkPage from "./pages/NetworkPage";
import ChatPage, { type RosterMember } from "./pages/ChatPage";
import RoomsPage from "./pages/RoomsPage";
import ProfilePage from "./pages/ProfilePage";
import { useTheme } from "./ui/theme";
import { usePureTalkApi } from "./hooks/usePureTalk";
import { usePureTalkSocket, type ChatMessage } from "./hooks/usePureTalkSocket";

const LINK_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}\b)/i;

/** Server chat state -> what the screens show. */
function modeOf(s?: string): "idle" | "searching" | "connected" | "in_lounge" {
  if (s === "in_1v1") return "connected";
  if (s === "in_group") return "in_lounge";
  if (s === "searching") return "searching";
  return "idle";
}

const isIncoming = (m: ChatMessage) => m.direction === "out" && m.meta?.kind === "relay";

export default function App() {
  useTheme(); // keeps light/dark in sync with the saved choice and the system
  const { apiCall } = usePureTalkApi();

  const [sessionId, setSessionId] = useState<string | null>(localStorage.getItem("puretalk_session_id"));
  const [loadingOnboarding, setLoadingOnboarding] = useState(false);
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [profile, setProfile] = useState({ age: null as number | null, gender: "a", bio: "", country: "", nsfw: false });
  const [setupCompleted, setSetupCompleted] = useState(true);
  const [page, setPage] = useState<Page>("home");
  const [showRegister, setShowRegister] = useState(false);
  const [report, setReport] = useState<{ open: boolean; initial: { id?: string; name: string } | null }>({ open: false, initial: null });
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [inputText, setInputText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [notes, setNotes] = useState<{ id: number; text: string }[]>([]);

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setNotes((n) => [...n, { id, text }]);
    setTimeout(() => setNotes((n) => n.filter((x) => x.id !== id)), 3500);
  }, []);

  const logout = useCallback((message?: string) => {
    localStorage.removeItem("puretalk_session_id");
    localStorage.removeItem("puretalk_user_id");
    setSessionId(null);
    if (message) alert(message);
  }, []);

  const loadRoster = useCallback(async () => {
    try {
      const res = await apiRequest("/rooms/roster");
      setRoster(res?.roster || []);
    } catch {
      setRoster([]);
    }
  }, []);

  const socket = usePureTalkSocket(sessionId, {
    onRoomEvent: () => loadRoster(),
    onTerminated: (reason) =>
      reason === "account_deleted" ? logout() : logout(reason === "banned_for_spam" ? "⛔ Your account was banned for spamming." : "⚠️ Session ended: your account is active on another device."),
    onIncoming: (m) => {
      if (!(document.hidden || !document.hasFocus())) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const body = m.text || (m.media ? "📎 Media" : m.dice ? `${m.dice.emoji} ${m.dice.value}` : "");
      if (!body) return;
      const n = new Notification(m.meta?.sender?.name || `${brandName()} 💬`, { body, icon: brandLogo() || undefined, tag: "puretalk" });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    },
  });

  const st = socket.state;
  const mode = modeOf(st?.state);
  const activeRoom = st?.room?.id || null;
  const accountStatus = st?.account_status || "guest";

  useEffect(() => {
    if (activeRoom) loadRoster();
    else setRoster([]);
    // Join and leave notices reload it at once; this catches anything they miss.
    if (!activeRoom) return;
    const t = setInterval(() => document.visibilityState === "visible" && loadRoster(), 30000);
    return () => clearInterval(t);
  }, [activeRoom, loadRoster]);

  useEffect(() => {
    if (st && !st.setup_completed) setSetupCompleted(false);
    if (st?.state === "gone") logout();
  }, [st, logout]);

  // A chat starting (match, room, search) brings you to it, and starts clean:
  // what came before (menus, notices) is folded away.
  const lastMode = useRef(mode);
  const [convoStart, setConvoStart] = useState(0); // a message id
  const lastKey = useRef("");
  useEffect(() => {
    if (mode !== lastMode.current && mode !== "idle") setPage("chat");
    lastMode.current = mode;
  }, [mode]);
  useEffect(() => {
    if (!st) return; // not known yet (the page just loaded)
    const key = mode === "connected" ? `p:${st?.partner?.name}` : mode === "in_lounge" ? `r:${activeRoom}` : "";
    if (!key) saveStart(null);
    else if (key !== lastKey.current) {
      const known = loadStart(key); // still the same conversation, after a reload
      // Keep the few messages that arrived with it (match card, room welcome).
      const all = socket.messages.filter((m) => !m.pending);
      const n = all.length;
      let i = n;
      while (i > 0 && n - i < 3 && all[i - 1].meta?.kind !== "relay" && Date.now() / 1000 - all[i - 1].date < 15) i--;
      const id = known ?? (i < n ? all[i].message_id : n ? all[n - 1].message_id + 1 : 0);
      setConvoStart(id);
      saveStart({ key, id });
    }
    lastKey.current = key;
  }, [!st, mode, activeRoom, st?.partner?.name]);

  // Unread while elsewhere.
  // What the tab showed before a reload isn't new.
  const [seen, setSeen] = useState(() => ((sessionId && loadChat(sessionId)?.messages) || []).filter(isIncoming).length);
  // Only what people wrote counts as unread, not menus you opened.
  const incoming = socket.messages.filter(isIncoming).length;
  useEffect(() => {
    if (page === "chat") setSeen(incoming);
  }, [page, incoming]);
  const unread = page === "chat" ? 0 : Math.max(0, incoming - seen);

  async function loadUserProfile(token: string) {
    try {
      const res = await apiRequest("/auth/me", { headers: { Authorization: `Bearer ${token}` } });
      if (res?.user) {
        const p = res.user.profile || {};
        setProfile({ age: parseInt(p.age, 10) || null, gender: p.gender || "a", bio: p.bio || "", country: p.country || "", nsfw: !!p.nsfwEnabled });
        setSetupCompleted(!!p.setupCompleted);
        void loadStaff(res.user.role);
        const lob = await apiRequest("/rooms/lobbies", { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
        if (lob?.lobbies) setLobbies(lob.lobbies);
      }
    } catch (e) {
      if (isLoggedOut(e)) return logout();
      // A bad connection: stay logged in and ask again.
      setTimeout(() => localStorage.getItem("puretalk_session_id") === token && loadUserProfile(token), 4000);
    }
  }
  // Room counts change: refresh them now and then while the app is open.
  useEffect(() => {
    if (!sessionId) return;
    const t = setInterval(() => {
      if (!document.hidden) apiRequest("/rooms/lobbies").then((l) => l?.lobbies && setLobbies(l.lobbies), () => {});
    }, 30000);
    return () => clearInterval(t);
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId || !socket.connected) return;
    let pending: string | null = null;
    try {
      pending = localStorage.getItem(PENDING_START_KEY);
      if (pending) localStorage.removeItem(PENDING_START_KEY);
    } catch {}
    if (pending) socket.sendText(`/start ${pending}`);
  }, [sessionId, socket.connected]);

  const [isStaff, setIsStaff] = useState(false);
  const [setupPending, setSetupPending] = useState(false);
  /** Staff get the admin link. `role` comes with /auth/me; servers older than that field don't send it, so ask them. */
  async function loadStaff(role: string | null | undefined) {
    const me = role === null ? null : await apiRequest("/admin/me").catch(() => null);
    setIsStaff(!!me);
    setSetupPending(me?.role === "admin" && me.setup_done === false);
  }

  const visitingHost = st?.federation?.host || null;
  useEffect(() => {
    if (sessionId) loadUserProfile(sessionId);
  }, [sessionId, visitingHost]);

  async function handleOnboarding(age: number, onboardingNsfw: boolean) {
    setLoadingOnboarding(true);
    try {
      const res = await apiCall("POST", "/auth/guest", { age, nsfwEnabled: onboardingNsfw, invite: invite()?.code });
      if (res?.session_id) {
        localStorage.setItem("puretalk_session_id", res.session_id);
        localStorage.setItem("puretalk_user_id", res.user_id);
        setSessionId(res.session_id);
        setPage("home");
        setSetupCompleted(true);
      }
    } catch (e: any) {
      alert(`Connection Error: ${e.message}`);
    } finally {
      setLoadingOnboarding(false);
    }
  }

  // --- actions --------------------------------------------------------------------

  /** A PureTalk menu or action whose answer shows up in Chat. */
  const runMenu = (data: string) => {
    socket.action(data);
    setPage("chat");
  };

  async function joinRoom(roomId: string) {
    if (activeRoom === roomId) return setPage("chat");
    setPage("chat");
    try {
      const res = await apiCall("POST", "/rooms/join", { roomId });
      if (res?.roster) setRoster(res.roster);
    } catch (e: any) {
      notify(e.message || "Could not join this room.");
    }
  }
  /** Answering a "join my room" shoutout put you in that room. */
  const joinedFromShoutout = () => {
    socket.refreshState();
    setPage("chat");
  };
  const leaveRoom = () => socket.action("force_stop");
  const startMatch = () => runMenu("search_global");
  const targetedMatch = () => runMenu("search_filtered");
  const cancelSearch = () => socket.action("force_stop");
  const endChat = () => socket.action(mode === "connected" ? "confirm_stop_yes" : "force_stop");
  const nextPerson = () => socket.action("confirm_skip_yes");
  const social = async (action: "block" | "friend", target?: string) => {
    try {
      await apiRequest("/chat/action", { method: "POST", body: JSON.stringify({ action, target }) });
      notify(action === "block" ? "Blocked. You won't be matched again." : "Friend request sent.");
    } catch (e: any) {
      notify(e.message);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text) return;
    if (accountStatus !== "registered" && LINK_REGEX.test(text)) {
      notify("Links need a verified account. Verify your email first.");
      return;
    }
    socket.sendText(text, replyTo?.message_id);
    setInputText("");
    setReplyTo(null);
  };

  const handleSendMedia = async (_preview: string, mediaType: string, captionText?: string, rawFile?: File) => {
    if (accountStatus !== "registered") return notify("Photos and videos need a verified account.");
    if (!rawFile) return;
    try {
      const presign = await apiRequest(`/media/presign?contentType=${encodeURIComponent(rawFile.type)}&size=${rawFile.size}`);
      const upload = await fetch(presign.uploadUrl, { method: "PUT", headers: { "Content-Type": rawFile.type }, body: rawFile });
      if (!upload.ok) throw new Error("Upload failed");
      const kind = presign.kind || (mediaType === "video" ? "video" : "photo");
      socket.sendMedia({ kind, url: presign.mediaUrl }, captionText || "");
    } catch (e: any) {
      notify(e?.message?.includes("415") ? "That file type isn't supported." : "Upload failed.");
    }
  };

  const handleSendGif = (url: string) => {
    if (accountStatus !== "registered") return notify("GIFs need a verified account.");
    socket.sendMedia({ kind: "animation", url });
  };

  // --- before the app ---------------------------------------------------------------

  if (!sessionId) return <StartPage onJoin={handleOnboarding} loading={loadingOnboarding} />;

  if (!setupCompleted) {
    return (
      <OnboardingFlow
        accountStatus={accountStatus}
        onComplete={async (profileData) => {
          await apiCall("POST", "/profile/update", { ...profileData, setupCompleted: true });
          if (setupPending) {
            location.href = "/admin#setup";
            return;
          }
          await loadUserProfile(sessionId);
          socket.refreshState();
        }}
      />
    );
  }

  const banners = (
    <>
      {!socket.connected && <div className="bg-amber-100 text-amber-800 text-xs font-semibold text-center py-1.5">Reconnecting…</div>}
      {setupPending && (
        <a href="/admin#setup" className="bg-amber-400 text-amber-950 text-xs font-semibold flex items-center justify-center gap-2 py-1.5 hover:bg-amber-300">
          ⚙️ You're this server's admin. Finish setting it up: rooms, SFW or 18+, Telegram →
        </a>
      )}
      {st?.federation?.host && (
        <div className="bg-indigo-600 text-white text-sm flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2">
          <span>
            🌐 You're visiting <b>{st.federation.host}</b>: rooms, matching and games here are on that server.
          </span>
          <button onClick={() => socket.action("fed_leave")} className="bg-white text-indigo-700 hover:bg-indigo-50 rounded-full px-3.5 py-1 text-sm font-bold whitespace-nowrap">
            🏠 Back to {st.federation.home || "my server"}
          </button>
        </div>
      )}
    </>
  );

  const inConversation = page === "chat" && (mode === "connected" || mode === "in_lounge");

  return (
    <>
      <AppShell page={page} setPage={setPage} chatBadge={unread} chatLive={mode !== "idle"} hideTabsOnMobile={inConversation} banners={banners}>
        {page === "home" && (
          <HomePage
            name={st?.nickname || ""}
            coins={st?.coins || 0}
            lobbies={lobbies}
            activeRoom={activeRoom}
            onMatch={startMatch}
            onTargeted={targetedMatch}
            onJoinRoom={joinRoom}
            onRooms={() => setPage("rooms")}
            onParties={() => setPage("parties")}
            onShoutouts={() => setPage("shoutouts")}
            onFriends={() => setPage("friends")}
            onEvents={() => setPage("events")}
            onShop={() => setPage("shop")}
            onNetwork={() => setPage("network")}
            onNotice={notify}
            onJoined={joinedFromShoutout}
            onAction={runMenu}
          />
        )}
        {page === "chat" && (
          <ChatPage
            mode={mode}
            st={st}
            messages={socket.messages}
            since={convoStart}
            lookup={(id) => socket.byId.get(id)}
            typing={socket.typing}
            roster={roster}
            replyTo={replyTo}
            setReplyTo={setReplyTo}
            inputText={inputText}
            setInputText={setInputText}
            onSendMessage={handleSendMessage}
            onSendMedia={handleSendMedia}
            onSendGif={handleSendGif}
            action={socket.action}
            pressButton={socket.pressButton}
            sendText={socket.sendText}
            apiCall={apiCall}
            onReport={(target) => setReport({ open: true, initial: target || null })}
            onSocial={social}
            onNext={nextPerson}
            onEnd={endChat}
            onLeave={leaveRoom}
            onStartMatch={startMatch}
            onCancelSearch={cancelSearch}
            onBack={() => setPage("home")}
          />
        )}
        {page === "rooms" && <RoomsPage lobbies={lobbies} activeRoom={activeRoom} onJoin={joinRoom} onHub={() => runMenu("start_group")} onNetwork={() => setPage("network")} />}
        {page === "shoutouts" && <ShoutoutsPage onNotice={notify} onJoined={joinedFromShoutout} />}
        {page === "events" && <EventsPage onNotice={notify} onJoined={joinedFromShoutout} />}
        {page === "network" && (
          <NetworkPage
            visiting={st?.federation?.host || null}
            home={st?.federation?.home || null}
            onVisit={(name) => runMenu(`fed_visit_${name}`)}
            onHome={() => runMenu("fed_leave")}
          />
        )}
        {page === "shop" && <ShopPage onNotice={notify} onAction={(a) => (a === "ev_list" ? setPage("events") : runMenu(a))} />}
        {page === "friends" && <FriendsPage onJoin={joinRoom} onNotice={notify} onInvite={() => runMenu("view_referral")} />}
        {page === "parties" && <PartiesPanel asPage onClose={() => setPage("home")} onManage={(id) => runMenu(`manage_party_${id}`)} onChanged={() => socket.refreshState()} />}
        {page === "me" && (
          <ProfilePage
            nickname={st?.nickname || ""}
            userId={st?.user_id || ""}
            coins={st?.coins || 0}
            accountStatus={accountStatus}
            profile={profile}
            isStaff={isStaff}
            onSave={async (data) => {
              await apiCall("POST", "/profile/update", data);
              await loadUserProfile(sessionId);
              socket.refreshState();
            }}
            onRegister={() => setShowRegister(true)}
            onResend={() => apiCall("POST", "/auth/resend-verification").then(() => notify("Verification email sent."), (e) => notify(e.message))}
            onDeleted={() => {
              logout();
              location.href = "/";
            }}
            onLogout={async () => {
              const ok = confirm(accountStatus === "guest" ? "Log out? This is a guest account without a password: you won't be able to log back into it." : `Log out of ${brandName()} on this device?`);
              if (!ok) return;
              await apiRequest("/auth/logout", { method: "POST" }).catch(() => {});
              logout();
              location.reload();
            }}
            onAction={runMenu}
          />
        )}
      </AppShell>

      <RegisterModal isOpen={showRegister} onClose={() => setShowRegister(false)} onSuccess={() => socket.refreshState()} />
      <ReportDialog
        open={report.open}
        onClose={() => setReport({ open: false, initial: null })}
        candidates={mode === "in_lounge" ? roster.filter((m) => m.id !== st?.user_id).map((m) => ({ id: m.id, name: m.name })) : []}
        initial={report.initial}
        onDone={notify}
      />

      <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none">
        {[...socket.toasts.map((t) => ({ id: t.id, text: t.text })), ...notes].map((t) => (
          <div key={t.id} className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-sm font-medium px-4 py-2.5 rounded-2xl shadow-lift max-w-sm text-center whitespace-pre-wrap animate-fade-up">
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
