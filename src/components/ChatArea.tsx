// src/components/ChatArea.tsx

import { session } from "../lib/server";
import React, { useRef, useEffect, useState } from "react";
import ChatHeader from "./ChatHeader";
import ArcadeDrawer from "./ArcadeDrawer";
import ChatHistory from "./ChatHistory";
import InputFooter from "./InputFooter";
import ProfileDashboard from "./ProfileDashboard";
import ProfileInspector from "./ProfileInspector";
import EmojiGifPicker from "./EmojiGifPicker";

import type { ChatMessage, ChatState } from "../hooks/usePureTalkSocket";

interface RosterMember {
  id: string;
  botId: string;
  name: string;
  gender: string;
  age: string;
  country: string;
  isPremium: boolean;
  onlineStatus?: "online" | "away" | "offline";
  isBot?: boolean;
  botKind?: string | null;
}

interface ChatAreaProps {
  chatState: "idle" | "searching" | "connected" | "in_lounge";
  apiCall: (
    method: "GET" | "POST",
    endpoint: string,
    body?: any,
  ) => Promise<any>;
  activeRoom: string | null;
  roomInfo?: { name?: string; is_party?: boolean; is_lobby?: boolean } | null;
  partner: { name: string; country: string; flag: string; age: string } | null;
  messages: ChatMessage[];
  lookup: (messageId: number) => ChatMessage | undefined;
  typing: boolean;
  botUsername: string | null;
  replyKeyboard: ChatState["reply_keyboard"];
  replyTo: ChatMessage | null;
  setReplyTo: (m: ChatMessage | null) => void;
  onButton: (messageId: number, data: string) => void;
  onDeepLink: (payload: string) => void;
  onKeyboardButton: (text: string) => void;
  onSendGif: (url: string) => void;
  roster: RosterMember[];
  inputText: string;
  setInputText: (text: string) => void;
  onSendMessage: (e: React.FormEvent) => void;
  onSendMedia: (
    base64Data: string,
    mediaType: string,
    captionText?: string,
    rawFile?: File,
  ) => void;
  onStartMatch: () => void;
  onCancelSearch: () => void;
  onEndChat: () => void;
  onSkip: () => void;
  onReport: () => void;
  onLeaveLounge: () => void;
  setSidebarOpen: (open: boolean) => void;
  sendWsEvent?: (payload: any) => void;

  navTab: "chat" | "profile";
  setNavTab: (tab: "chat" | "profile") => void;
  userAge: number | null;
  setUserAge: (age: number | null) => void;
  userGender: string;
  setUserGender: (gender: string) => void;
  userBio: string;
  setUserBio: (bio: string) => void;
  userCountry: string;
  setUserCountry: (country: string) => void;
  accountStatus: "guest" | "registered" | "unverified";
  syncProfileState: (token: string) => Promise<void>;
}

export default function ChatArea(props: ChatAreaProps) {
  const {
    chatState,
    apiCall,
    activeRoom,
    roomInfo,
    partner,
    messages,
    lookup,
    typing,
    botUsername,
    replyKeyboard,
    replyTo,
    setReplyTo,
    onButton,
    onDeepLink,
    onKeyboardButton,
    onSendGif,
    roster,
    inputText,
    setInputText,
    onSendMessage,
    onSendMedia, // Destructured correctly
    onStartMatch,
    onCancelSearch,
    onEndChat,
    onSkip,
    onReport,
    onLeaveLounge,
    setSidebarOpen,
    sendWsEvent,
    navTab,
    setNavTab,
    userAge,
    userGender,
    userBio,
    userCountry,
    accountStatus,
    syncProfileState,
  } = props;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isConnected = chatState === "connected" || chatState === "in_lounge";

  // Visual modal controls
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<any | null>(null);
  const [loadingCard, setLoadingCard] = useState(false);
  const [arcadeDrawerOpen, setArcadeDrawerOpen] = useState(false);
  const [multiplier, setMultiplier] = useState<number>(1);

  // WhatsApp-Style Media Preview States
  const [mediaPreview, setMediaPreview] = useState<{
    data: string;
    type: string;
  } | null>(null);
  const [captionText, setCaptionText] = useState("");

  // Hold raw File context in state during the preview stage
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  // Profile configuration states
  const [formNickname, setFormNickname] = useState("");
  const [formAge, setFormAge] = useState<number>(18);
  const [formGender, setFormGender] = useState("a");
  const [formBio, setFormBio] = useState("");
  const [formCountry, setFormCountry] = useState("");
  const [formNsfw, setFormNsfw] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Sync state values on initial load
  useEffect(() => {
    if (userAge) setFormAge(userAge);
    if (userGender) setFormGender(userGender);
    if (userBio) setFormBio(userBio);
    if (userCountry) setFormCountry(userCountry);
  }, [userAge, userGender, userBio, userCountry]);

  const isLobby =
    activeRoom?.startsWith("lobby_") || activeRoom?.startsWith("global_");
  const isCasino = activeRoom?.includes("casino");
  const allowSingleplayer = !isLobby || isCasino;

  const getGenderEmoji = (gender: string) => {
    if (gender === "m" || gender === "Man") return "👨";
    if (gender === "w" || gender === "Woman") return "👩";
    if (gender === "d" || gender === "Diverse") return "🌈";
    return "👤";
  };

  const getCleanRoomTitle = () => {
    if (roomInfo?.name) return roomInfo.name; // the server knows its rooms' real names
    if (!activeRoom) return "Lounge";
    if (activeRoom === "global_sfw_lounge") return "General Lounge SFW";
    if (activeRoom === "global_nsfw_xxx") return "Private Den NSFW 🔞";

    return (
      activeRoom
        .replace("global_", "")
        .replace("lobby_", "")
        .replace("_sfw", "")
        .replace("_nsfw", "")
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ") + (activeRoom.includes("nsfw") ? " 🔞" : "")
    );
  };

  const handleInspectMember = async (memberId: string) => {
    setSelectedMemberId(memberId);
    setLoadingCard(true);
    setInspectedCard(null);
    try {
      const res = await apiCall("GET", `/rooms/member?targetId=${memberId}`);
      if (res?.cardData) {
        setInspectedCard(res.cardData);
      }
    } catch (e) {
      console.error("[INSPECT-FAIL]", e);
    } finally {
      setLoadingCard(false);
    }
  };

  const triggerSocialAction = (actionPrefix: string, botId: string) => {
    if (sendWsEvent) {
      sendWsEvent({ type: "action", data: `${actionPrefix}_${botId}` });
      setSelectedMemberId(null);
      setInspectedCard(null);
    }
  };

  const handlePlayArcadeGame = (gameId: string) => {
    if (!sendWsEvent) return;

    // Frames are processed in order, so the multiplier is set before the throw.
    sendWsEvent({ type: "action", data: `arcade_mult_${multiplier}` });
    sendWsEvent({ type: "action", data: `throw_dice_${gameId}` });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiCall("POST", "/profile/update", {
        nickname: formNickname || "identity_anon",
        age: formAge,
        gender: formGender,
        bio: formBio,
        nsfwEnabled: formNsfw,
        country: formCountry,
      });

      if (res?.success) {
        alert("Profile saved successfully!");
        const token = session.id();
        if (token) await syncProfileState(token);
        setNavTab("chat");
      }
    } catch (error: any) {
      alert(`Save Failed: ${error.message}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendMediaPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaPreview) return;

    onSendMedia(
      mediaPreview.data,
      mediaPreview.type,
      captionText,
      pendingFile || undefined,
    );

    setMediaPreview(null);
    setCaptionText("");
    setPendingFile(null); // Clear context
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      const mediaType = file.type.startsWith("image/") ? "image" : "video";

      setMediaPreview({ data: base64Data, type: mediaType });
      setCaptionText("");
      setPendingFile(file); // Save raw reference
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (
        items[i].type.startsWith("image/") ||
        items[i].type.startsWith("video/")
      ) {
        const file = items[i].getAsFile();
        if (!file) continue;

        e.preventDefault();
        const reader = new FileReader();
        reader.onload = () => {
          const base64Data = reader.result as string;
          const mediaType = file.type.startsWith("image/") ? "image" : "video";

          setMediaPreview({ data: base64Data, type: mediaType });
          setCaptionText("");
          setPendingFile(file); // Save raw reference
        };
        reader.readAsDataURL(file);
        break;
      }
    }
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-slate-50 relative min-w-0 select-none">
      {navTab === "profile" ? (
        <ProfileDashboard
          formNickname={formNickname}
          setFormNickname={setFormNickname}
          formAge={formAge}
          setFormAge={setFormAge}
          formGender={formGender}
          setFormGender={setFormGender}
          formBio={formBio}
          setFormBio={setFormBio}
          formCountry={formCountry}
          setFormCountry={setFormCountry}
          formNsfw={formNsfw}
          setFormNsfw={setFormNsfw}
          savingProfile={savingProfile}
          accountStatus={accountStatus as any}
          handleSaveProfile={handleSaveProfile}
          setNavTab={setNavTab}
        />
      ) : (
        <>
          <ChatHeader
            chatState={chatState}
            activeRoom={activeRoom}
            partner={partner}
            setSidebarOpen={setSidebarOpen}
            isConnected={isConnected}
            arcadeDrawerOpen={arcadeDrawerOpen}
            setArcadeDrawerOpen={setArcadeDrawerOpen}
            getCleanRoomTitle={getCleanRoomTitle}
            roomLabel={roomInfo?.is_party ? "Party" : roomInfo && !roomInfo.is_lobby && !isLobby ? "Group" : "Lobby"}
          />

          {isConnected && arcadeDrawerOpen && (
            <ArcadeDrawer
              multiplier={multiplier}
              setMultiplier={setMultiplier}
              allowSingleplayer={!!allowSingleplayer}
              handlePlayArcadeGame={handlePlayArcadeGame}
              activeRoom={activeRoom}
              sendWsEvent={sendWsEvent}
            />
          )}

          {/* Roster Bar */}
          {chatState === "in_lounge" && roster.length > 0 && (
            <div className="bg-slate-100/90 border-b border-slate-200 px-6 py-2 flex flex-col md:flex-row items-start md:items-center gap-4 w-full flex-shrink-0 z-10 animate-slideDown">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap flex-shrink-0 font-mono">
                Lobby Members ({roster.filter((m) => !m.isBot).length}{roster.some((m) => m.isBot) ? ` + ${roster.filter((m) => m.isBot).length} 🤖` : ""}):
              </span>
              <div
                className="flex-1 w-full flex flex-wrap items-center gap-2 overflow-y-auto max-h-20 py-0.5 pr-2"
                style={{ scrollbarWidth: "thin" }}
              >
                {[...roster].map((member) => (
                  <div
                    key={member.id}
                    onClick={() => handleInspectMember(member.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border shadow-xs whitespace-nowrap bg-white relative flex-shrink-0 cursor-pointer transition-all duration-200 hover:scale-[1.03] hover:shadow-md hover:border-slate-300 ${member.isPremium ? "border-amber-200 text-amber-900 bg-amber-50/50 hover:border-amber-400" : "border-slate-200 text-slate-700"}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full border border-white ${member.onlineStatus === "online" ? "bg-emerald-500 animate-pulse" : member.onlineStatus === "away" ? "bg-amber-400" : "bg-slate-300"}`}
                    />
                    <span>{member.botKind === "group" ? "👥" : member.isBot ? "🤖" : getGenderEmoji(member.gender)}</span>
                    <span
                      className={
                        member.isPremium ? "font-bold text-amber-700" : ""
                      }
                    >
                      {member.name}
                    </span>
                    {member.isBot ? (
                      <span className="text-violet-600 font-semibold">{member.botKind === "group" ? "Telegram group" : "bot"}</span>
                    ) : (
                      <span className="text-slate-400 font-normal">( {member.age} )</span>
                    )}
                    {!member.isBot && member.country && (
                      <span className="text-xs bg-slate-50 border border-slate-100 px-1 rounded ml-1">
                        {member.country.split(" ").pop()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <ChatHistory
            chatState={chatState}
            messages={messages}
            lookup={lookup}
            typing={typing}
            botUsername={botUsername}
            onStartMatch={onStartMatch}
            onCancelSearch={onCancelSearch}
            onButton={onButton}
            onDeepLink={onDeepLink}
            onReply={setReplyTo}
            messagesEndRef={messagesEndRef}
          />

          {replyTo && (
            <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border-t border-indigo-100 text-xs flex-shrink-0">
              <span className="font-bold text-indigo-600">Replying to</span>
              <span className="flex-1 truncate text-slate-600">{replyTo.text || (replyTo.media ? "📎 Media" : "…")}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-slate-400 hover:text-slate-700 font-bold px-1">
                ✕
              </button>
            </div>
          )}

          {replyKeyboard?.keyboard?.length ? (
            <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex flex-col gap-1.5 flex-shrink-0">
              {replyKeyboard.keyboard.map((row, r) => (
                <div key={r} className="flex gap-1.5">
                  {row.map((b, i) => {
                    const label = typeof b === "string" ? b : b.text;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onKeyboardButton(label)}
                        className="flex-1 py-2 px-2 bg-white border border-slate-200 hover:border-indigo-300 rounded-xl text-xs font-bold text-slate-700 truncate"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : null}

          {/* Control Wrapper */}
          <div className="flex items-center gap-1 px-4 bg-white border-t border-slate-200 flex-shrink-0">
            <EmojiGifPicker
              onSelectEmoji={(emoji) => setInputText(inputText + emoji)}
              onSelectGif={(gifUrl) => onSendGif(gifUrl)}
            />
            <div className="flex-1">
              <InputFooter
                isConnected={isConnected}
                chatState={chatState}
                inputText={inputText}
                setInputText={setInputText}
                onSendMessage={onSendMessage}
                fileInputRef={fileInputRef}
                handleFileChange={handleFileChange}
                handlePaste={handlePaste}
                onReport={onReport}
                onLeaveLounge={onLeaveLounge}
                onSkip={onSkip}
                onStartMatch={onStartMatch}
                onEndChat={onEndChat}
              />
            </div>
          </div>
        </>
      )}

      {selectedMemberId && (
        <ProfileInspector
          inspectedCard={inspectedCard}
          loadingCard={loadingCard}
          setSelectedMemberId={setSelectedMemberId}
          setInspectedCard={setInspectedCard}
          triggerSocialAction={triggerSocialAction}
          getGenderEmoji={getGenderEmoji}
        />
      )}

      {/* WhatsApp-Style Media Preview Modal */}
      {mediaPreview && (
        <div className="fixed inset-0 bg-slate-900/90 z-50 flex flex-col justify-between p-6 select-none animate-fadeIn">
          <header className="flex justify-between items-center text-white flex-shrink-0">
            <h3 className="font-bold text-sm tracking-wide uppercase font-mono text-slate-300">
              Media Preview
            </h3>
            <button
              type="button"
              onClick={() => {
                setMediaPreview(null);
                setCaptionText("");
                setPendingFile(null);
              }}
              className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white cursor-pointer"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </header>

          <div className="flex-1 flex items-center justify-center overflow-hidden py-6">
            {mediaPreview.type === "image" ? (
              <img
                src={mediaPreview.data}
                alt="Upload preview"
                className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/5"
              />
            ) : (
              <video
                src={mediaPreview.data}
                controls
                autoPlay
                loop
                muted
                playsInline
                className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/5"
              />
            )}
          </div>

          <form
            onSubmit={handleSendMediaPreview}
            className="flex gap-3 max-w-2xl mx-auto w-full bg-slate-800/80 p-4 rounded-2xl border border-white/10 backdrop-blur-md flex-shrink-0 shadow-lg"
          >
            <input
              type="text"
              autoFocus
              value={captionText}
              onChange={(e) => setCaptionText(e.target.value)}
              placeholder="Add an optional caption..."
              className="flex-1 bg-transparent border-none text-white text-sm focus:outline-none focus:ring-0 placeholder-slate-400 font-medium"
            />
            <button
              type="submit"
              className="bg-indigo-500 hover:bg-indigo-600 text-white py-2 px-5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition-colors cursor-pointer"
            >
              Send File
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
