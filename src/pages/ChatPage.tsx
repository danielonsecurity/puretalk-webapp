// src/pages/ChatPage.tsx — the conversation: 1-on-1, a room, or (idle) your
// messages from PureTalk itself (menus, notices). Actions live in the header.
import { brandName } from "../lib/brand";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, DoorOpen, Gamepad2, Loader2, MoreHorizontal, ShieldAlert, SkipForward, Sparkles, UserPlus, Ban, Users, X, Inbox } from "lucide-react";
import ChatHistory from "../components/ChatHistory";
import InputFooter from "../components/InputFooter";
import EmojiGifPicker from "../components/EmojiGifPicker";
import ArcadeDrawer from "../components/ArcadeDrawer";
import ProfileInspector from "../components/ProfileInspector";
import { Avatar, Badge, Button, IconButton, cx } from "../ui/primitives";
import type { ChatMessage, ChatState } from "../hooks/usePureTalkSocket";

export interface RosterMember {
  id: string;
  botId: string;
  name: string;
  gender: string;
  age: string;
  country: string;
  isPremium: boolean;
  /** A bot account (a program run by a member), not a person. */
  isBot?: boolean;
  /** builtin: part of PureTalk itself; owned: run by whoever made it. */
  botKind?: "builtin" | "owned" | "group" | null;
  onlineStatus?: "online" | "away" | "offline";
}

type Mode = "idle" | "searching" | "connected" | "in_lounge";

// The server's reply keyboard repeats what the header already offers; keep the rest.
const NATIVE_KEYS = /^(🤝|👨‍👩‍👧‍👦|❓|📍|🚪|➡️|🚩|⏭|🛑|🔍|🌐|🏠)/u;

const inChatMode = (m: Mode) => m === "connected" || m === "in_lounge";

const genderEmoji = (g?: string) => (g === "m" ? "👨" : g === "w" ? "👩" : g === "d" ? "🌈" : "👤");

export default function ChatPage(props: {
  mode: Mode;
  st: ChatState | null;
  messages: ChatMessage[];
  /** Id of the message the current conversation began with (older messages are folded). */
  since?: number;
  lookup: (id: number) => ChatMessage | undefined;
  typing: boolean;
  roster: RosterMember[];
  replyTo: ChatMessage | null;
  setReplyTo: (m: ChatMessage | null) => void;
  inputText: string;
  setInputText: (s: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  onSendMedia: (preview: string, type: string, caption?: string, file?: File) => void;
  onSendGif: (url: string) => void;
  action: (data: string) => void;
  pressButton: (messageId: number, data: string) => void;
  sendText: (text: string) => void;
  apiCall: (method: "GET" | "POST", path: string, body?: any) => Promise<any>;
  onReport: (target?: { id: string; name: string }) => void;
  onSocial: (action: "block" | "friend", target?: string) => void;
  onNext: () => void;
  onEnd: () => void;
  onLeave: () => void;
  onStartMatch: () => void;
  onCancelSearch: () => void;
  onBack: () => void;
}) {
  const { mode, st, roster } = props;
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(true);
  const [membersSheet, setMembersSheet] = useState(false);
  const [arcade, setArcade] = useState(false);
  const [multiplier, setMultiplier] = useState(1);
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [card, setCard] = useState<any | null>(null);
  const [loadingCard, setLoadingCard] = useState(false);
  const [preview, setPreview] = useState<{ data: string; type: string; file: File } | null>(null);
  const [caption, setCaption] = useState("");

  const [showEarlier, setShowEarlier] = useState(false);
  useEffect(() => setShowEarlier(false), [props.since]);
  // Pending messages (ids below 0) are always part of the conversation.
  const older = (m: ChatMessage) => m.message_id > 0 && m.message_id < (props.since || 0);
  const since = inChatMode(mode) && !showEarlier ? props.messages.filter(older).length : 0;
  const visible = since ? props.messages.slice(since) : props.messages;
  const partner = st?.partner || null;
  const room = st?.room || null;
  const inChat = mode === "connected" || mode === "in_lounge";

  const keyboard = useMemo(() => {
    const rows = (st?.reply_keyboard?.keyboard || [])
      .map((row) => row.map((b) => (typeof b === "string" ? b : b.text)).filter((l) => !NATIVE_KEYS.test(l)))
      .filter((r) => r.length);
    return rows;
  }, [st?.reply_keyboard]);

  const inspect = async (id: string) => {
    setInspectId(id);
    setLoadingCard(true);
    setCard(null);
    try {
      const res = await props.apiCall("GET", `/rooms/member?targetId=${id}`);
      if (res?.cardData) setCard(res.cardData);
    } catch {
    } finally {
      setLoadingCard(false);
    }
  };

  const pickFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setPreview({ data: reader.result as string, type: file.type.startsWith("image/") ? "image" : "video", file });
    reader.readAsDataURL(file);
  };

  // --- header --------------------------------------------------------------------
  let header: React.ReactNode;
  if (mode === "connected") {
    header = (
      <>
        <Avatar name={partner?.name || "Stranger"} size={40} />
        <div className="min-w-0 mr-auto">
          <div className="font-bold text-slate-900 truncate">{partner?.name || "Stranger"}</div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {[genderEmoji(partner?.gender), partner?.age && partner.age !== "?" ? `${partner.age}` : null, partner?.country].filter(Boolean).join(" · ")}
          </div>
        </div>
        <Button size="sm" variant="soft" icon={<SkipForward className="w-4 h-4" />} onClick={props.onNext} className="hidden sm:inline-flex">
          Next
        </Button>
        <IconButton label="Next person" onClick={props.onNext} className="sm:hidden">
          <SkipForward className="w-5 h-5" />
        </IconButton>
        <IconButton label="Report" onClick={() => props.onReport()} className="hover:!text-red-600 hover:!bg-red-50">
          <ShieldAlert className="w-5 h-5" />
        </IconButton>
        <div className="relative">
          <IconButton label="More" onClick={() => setMenu(!menu)}>
            <MoreHorizontal className="w-5 h-5" />
          </IconButton>
          {menu && (
            <Menu onClose={() => setMenu(false)}>
              <MenuItem icon={<UserPlus className="w-4 h-4" />} onClick={() => props.onSocial("friend")}>
                Add as friend
              </MenuItem>
              <MenuItem icon={<Ban className="w-4 h-4" />} onClick={() => props.onSocial("block")} danger>
                Block and leave
              </MenuItem>
              <MenuItem icon={<X className="w-4 h-4" />} onClick={props.onEnd}>
                End chat
              </MenuItem>
            </Menu>
          )}
        </div>
      </>
    );
  } else if (mode === "in_lounge") {
    header = (
      <>
        <Avatar name={room?.name || "Room"} emoji={room?.is_party ? "🎉" : room?.type === "nsfw" ? "🔞" : "💬"} size={40} />
        <div className="min-w-0 mr-auto">
          <div className="font-bold text-slate-900 truncate">{room?.name || "Room"}</div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Badge tone={room?.is_party ? "violet" : "slate"}>{room?.is_party ? "Party" : room?.is_lobby === false ? "Group" : "Lobby"}</Badge>
            <span>{headcount(roster)}</span>
            {room?.type === "nsfw" && <Badge tone="red">18+</Badge>}
          </div>
        </div>
        <IconButton label="Members" onClick={() => (window.innerWidth >= 1280 ? setPanel(!panel) : setMembersSheet(true))}>
          <Users className="w-5 h-5" />
        </IconButton>
        <IconButton label="Games & arcade" onClick={() => setArcade(!arcade)} className={arcade ? "!bg-indigo-50 !text-indigo-700" : ""}>
          <Gamepad2 className="w-5 h-5" />
        </IconButton>
        <IconButton label="Report someone" onClick={() => props.onReport()} className="hover:!text-red-600 hover:!bg-red-50">
          <ShieldAlert className="w-5 h-5" />
        </IconButton>
        <Button size="sm" variant="secondary" icon={<DoorOpen className="w-4 h-4" />} onClick={props.onLeave} className="hidden sm:inline-flex">
          Leave
        </Button>
        <IconButton label="Leave room" onClick={props.onLeave} className="sm:hidden">
          <DoorOpen className="w-5 h-5" />
        </IconButton>
      </>
    );
  } else if (mode === "searching") {
    header = (
      <>
        <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
        </div>
        <div className="mr-auto">
          <div className="font-bold text-slate-900">Finding someone…</div>
          <div className="text-xs text-slate-500">Anonymous, here or on a connected server</div>
        </div>
        <Button size="sm" onClick={props.onCancelSearch}>
          Cancel
        </Button>
      </>
    );
  } else {
    header = (
      <>
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
          <Inbox className="w-5 h-5 text-slate-500" />
        </div>
        <div className="mr-auto">
          <div className="font-bold text-slate-900">Messages</div>
          <div className="text-xs text-slate-500">Menus and notices from {brandName()}</div>
        </div>
        <Button size="sm" variant="primary" icon={<Sparkles className="w-4 h-4" />} onClick={props.onStartMatch}>
          Meet someone
        </Button>
      </>
    );
  }

  const showPanel = panel && (mode === "in_lounge" || mode === "connected");

  return (
    <div className="flex h-full min-w-0">
      <section className="flex-1 flex flex-col min-w-0 bg-slate-50">
        <header className="h-16 px-3 md:px-5 flex items-center gap-2 md:gap-3 bg-white/80 backdrop-blur border-b border-slate-200 flex-shrink-0">
          <IconButton label="Back" onClick={props.onBack} className="md:hidden -ml-1">
            <ArrowLeft className="w-5 h-5" />
          </IconButton>
          {header}
        </header>

        {arcade && mode === "in_lounge" && (
          <ArcadeDrawer
            multiplier={multiplier}
            setMultiplier={setMultiplier}
            allowSingleplayer={!room?.is_lobby || !!room?.id?.includes("casino")}
            handlePlayArcadeGame={(game) => {
              props.action(`arcade_mult_${multiplier}`);
              props.action(`throw_dice_${game}`);
            }}
            activeRoom={room?.id || null}
            sendWsEvent={(p) => p?.type === "action" && props.action(p.data)}
          />
        )}

        {mode === "searching" && (
          <div className="flex-1 overflow-y-auto">
            <SearchingHero onCancel={props.onCancelSearch} />
          </div>
        )}

        {since > 0 && mode !== "searching" && (
          <button onClick={() => setShowEarlier(true)} className="mx-auto mt-3 px-3 py-1 rounded-full text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200">
            Show earlier messages
          </button>
        )}
{mode !== "searching" && (
        <ChatHistory
          chatState={mode}
          messages={visible}
          lookup={props.lookup}
          typing={props.typing}
          botUsername={st?.bot_username || null}
          onStartMatch={props.onStartMatch}
          onCancelSearch={props.onCancelSearch}
          onButton={props.pressButton}
          onDeepLink={(payload) => props.sendText(payload ? `/start ${payload}` : "/start")}
          onReply={props.setReplyTo}
          messagesEndRef={endRef}
        />
        )}

        {props.replyTo && (
          <div className="mx-3 md:mx-5 mb-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 text-xs">
            <span className="font-bold text-indigo-700">Replying to</span>
            <span className="flex-1 truncate text-slate-600">{props.replyTo.text || (props.replyTo.media ? "📎 Media" : "…")}</span>
            <button onClick={() => props.setReplyTo(null)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {keyboard.length > 0 && (
          <div className="px-3 md:px-5 pb-1 flex flex-wrap gap-1.5">
            {keyboard.flat().map((label) => (
              <button key={label} onClick={() => props.sendText(label)} className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300">
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="px-2 md:px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-end gap-1">
          <div className="pb-3">
            <EmojiGifPicker onSelectEmoji={(e) => props.setInputText(props.inputText + e)} onSelectGif={props.onSendGif} />
          </div>
          <div className="flex-1 min-w-0">
            <InputFooter
              hideActions
              isConnected={inChat}
              chatState={mode}
              inputText={props.inputText}
              setInputText={props.setInputText}
              onSendMessage={props.onSendMessage}
              fileInputRef={fileRef}
              handleFileChange={(e) => {
                const f = e.target.files?.[0];
                if (f) pickFile(f);
                e.target.value = "";
              }}
              handlePaste={(e) => {
                for (const item of Array.from(e.clipboardData?.items || [])) {
                  if (item.type.startsWith("image/") || item.type.startsWith("video/")) {
                    const f = item.getAsFile();
                    if (f) {
                      e.preventDefault();
                      pickFile(f);
                      break;
                    }
                  }
                }
              }}
              onReport={() => props.onReport()}
              onLeaveLounge={props.onLeave}
              onSkip={props.onNext}
              onStartMatch={props.onStartMatch}
              onEndChat={props.onEnd}
              placeholder={mode === "connected" ? `Message ${partner?.name || "your partner"}…` : mode === "in_lounge" ? `Message ${room?.name || "the room"}…` : `Write to ${brandName()}, or type /help…`}
            />
          </div>
        </div>
      </section>

      {showPanel && (
        <aside className="hidden xl:flex w-72 flex-col border-l border-slate-200 bg-white">
          {mode === "in_lounge" ? (
            <MemberList roster={roster} onInspect={inspect} onReport={(m) => props.onReport({ id: m.id, name: m.name })} />
          ) : (
            <PartnerCard partner={partner} onFriend={() => props.onSocial("friend")} onBlock={() => props.onSocial("block")} onReport={() => props.onReport()} />
          )}
        </aside>
      )}

      {membersSheet && (
        <div className="fixed inset-0 z-40 bg-slate-950/40 xl:hidden flex items-end" onClick={() => setMembersSheet(false)}>
          <div className="w-full max-h-[75vh] bg-white rounded-t-3xl overflow-hidden flex flex-col animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <MemberList
              roster={roster}
              onInspect={(id) => (setMembersSheet(false), inspect(id))}
              onReport={(m) => (setMembersSheet(false), props.onReport({ id: m.id, name: m.name }))}
            />
          </div>
        </div>
      )}

      {inspectId && (
        <ProfileInspector
          inspectedCard={card}
          loadingCard={loadingCard}
          setSelectedMemberId={setInspectId}
          setInspectedCard={setCard}
          triggerSocialAction={(prefix, botId) => {
            props.action(`${prefix}_${botId}`);
            setInspectId(null);
            setCard(null);
          }}
          getGenderEmoji={genderEmoji}
        />
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col p-4 md:p-8">
          <div className="flex justify-end">
            <IconButton label="Cancel" onClick={() => setPreview(null)} className="!text-white/70 hover:!text-white hover:!bg-white/10">
              <X className="w-6 h-6" />
            </IconButton>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden py-4">
            {preview.type === "image" ? (
              <img src={preview.data} alt="Upload preview" className="max-w-full max-h-full object-contain rounded-2xl" />
            ) : (
              <video src={preview.data} controls autoPlay loop muted playsInline className="max-w-full max-h-full rounded-2xl" />
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              props.onSendMedia(preview.data, preview.type, caption, preview.file);
              setPreview(null);
              setCaption("");
            }}
            className="flex gap-2 max-w-2xl mx-auto w-full"
          >
            <input
              autoFocus
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption…"
              className="flex-1 h-12 px-4 rounded-2xl bg-white/10 text-white placeholder-white/50 border border-white/10 focus:outline-none focus:border-white/30"
            />
            <Button variant="primary" size="lg" type="submit">
              Send
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

function SearchingHero({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center pt-16 pb-6 px-6">
      <div className="relative w-28 h-28 mb-6">
        <span className="absolute inset-0 rounded-full bg-indigo-400/30 animate-pulsering" />
        <span className="absolute inset-0 rounded-full bg-indigo-400/20 animate-pulsering [animation-delay:0.6s]" />
        <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-4xl shadow-lift">👋</div>
      </div>
      <h2 className="text-xl font-bold text-slate-900">Looking for someone to talk to</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-xs">Stay on this page. You'll be connected the moment someone's free.</p>
      <Button className="mt-5" onClick={onCancel}>
        Stop searching
      </Button>
    </div>
  );
}

function Menu({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div className="absolute right-0 top-11 z-40 w-52 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-lift animate-fade-up" onClick={onClose}>
        {children}
      </div>
    </>
  );
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx("w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-left", danger ? "text-red-600 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50")}>
      {icon}
      {children}
    </button>
  );
}

/** "5 people · 2 bots" (you included among the people). */
function headcount(roster: RosterMember[]) {
  const groups = roster.filter((m) => m.botKind === "group").length;
  const bots = roster.filter((m) => m.isBot && m.botKind !== "group").length;
  const people = roster.length - bots - groups + 1;
  return `${people} ${people === 1 ? "person" : "people"}${groups ? " + a Telegram group" : ""}${bots ? ` · ${bots} ${bots === 1 ? "bot" : "bots"}` : ""}`;
}

function MemberList({ roster, onInspect, onReport }: { roster: RosterMember[]; onInspect: (id: string) => void; onReport: (m: RosterMember) => void }) {
  const groups = roster.filter((m) => m.botKind === "group");
  const people = roster.filter((m) => !m.isBot);
  const bots = roster.filter((m) => m.isBot && m.botKind !== "group");
  return (
    <>
      <div className="px-4 h-16 flex items-center border-b border-slate-100 flex-shrink-0">
        <h3 className="font-bold text-slate-900 mr-auto">Members</h3>
        <span className="text-xs text-slate-500">{headcount(roster)}</span>
      </div>
      <ul className="flex-1 overflow-y-auto p-2">
        {groups.map((g) => (
          <li key={g.id} className="flex items-center gap-3 p-2 rounded-xl bg-sky-50/60 mb-1">
            <Avatar name={g.name} emoji="👥" size={36} />
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate text-slate-800">{g.name}</div>
              <div className="text-xs text-slate-500 truncate">Telegram group: its members see this room</div>
            </div>
          </li>
        ))}
        {people.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50">
            <button onClick={() => onInspect(m.id)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
              <div className="relative">
                <Avatar name={m.name} size={36} />
                <span
                  className={cx(
                    "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white",
                    m.onlineStatus === "online" ? "bg-emerald-500" : m.onlineStatus === "away" ? "bg-amber-400" : "bg-slate-300",
                  )}
                />
              </div>
              <div className="min-w-0">
                <div className={cx("text-sm font-semibold truncate", m.isPremium ? "text-amber-600" : "text-slate-800")}>{m.name}</div>
                <div className="text-xs text-slate-500 truncate">{[genderEmoji(m.gender), m.age, m.country?.split(" ").pop()].filter(Boolean).join(" · ")}</div>
              </div>
            </button>
            <button onClick={() => onReport(m)} title={`Report ${m.name}`} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
              <ShieldAlert className="w-4 h-4" />
            </button>
          </li>
        ))}
        {people.length === 0 && <li className="p-4 text-sm text-slate-500 text-center">No one else yet. Say hi when someone joins.</li>}
        {bots.length > 0 && (
          <>
            <li className="px-2 pt-4 pb-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bots · programs, not people</li>
            {bots.map((m) => (
              <li key={m.id} className="group flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50">
                <button onClick={() => onInspect(m.id)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
                  <Avatar name={m.name} emoji="🤖" size={36} />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate text-slate-800 flex items-center gap-1.5">
                      {m.name} <Badge tone="violet">Bot</Badge>
                    </div>
                    <div className="text-xs text-slate-500 truncate">{m.botKind === "builtin" ? `Built into ${brandName()}` : "Run by its owner"}</div>
                  </div>
                </button>
                <button onClick={() => onReport(m)} title={`Report ${m.name}`} className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
                  <ShieldAlert className="w-4 h-4" />
                </button>
              </li>
            ))}
          </>
        )}
      </ul>
    </>
  );
}

function PartnerCard({ partner, onFriend, onBlock, onReport }: { partner: ChatState["partner"]; onFriend: () => void; onBlock: () => void; onReport: () => void }) {
  return (
    <div className="p-6 flex flex-col items-center text-center">
      <Avatar name={partner?.name || "Stranger"} size={88} className="mb-4 shadow-lift" />
      <div className="font-bold text-lg text-slate-900">{partner?.name || "Stranger"}</div>
      <div className="text-sm text-slate-500 mt-0.5">
        {[genderEmoji(partner?.gender), partner?.age && partner.age !== "?" ? `${partner.age} years` : null, partner?.country].filter(Boolean).join(" · ")}
      </div>
      <p className="text-xs text-slate-400 mt-4 leading-relaxed">You're both anonymous. What's said here stays between you two and isn't stored once delivered.</p>
      <div className="w-full mt-6 space-y-2">
        <Button className="w-full" icon={<UserPlus className="w-4 h-4" />} onClick={onFriend}>
          Add friend
        </Button>
        <Button className="w-full" variant="danger" icon={<ShieldAlert className="w-4 h-4" />} onClick={onReport}>
          Report
        </Button>
        <Button className="w-full" variant="ghost" icon={<Ban className="w-4 h-4" />} onClick={onBlock}>
          Block
        </Button>
      </div>
    </div>
  );
}
