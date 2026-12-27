// src/components/ProfileInspector.tsx

import { brandName } from "../lib/brand";
import {
  X,
  Compass,
  Sparkles,
  Zap,
  Award,
  Briefcase,
  VolumeX,
  Slash,
  UserPlus,
  MessageSquare,
  Loader2,
} from "lucide-react";

interface ProfileInspectorProps {
  inspectedCard: any;
  loadingCard: boolean;
  setSelectedMemberId: (id: string | null) => void;
  setInspectedCard: (card: any | null) => void;
  triggerSocialAction: (prefix: string, botId: string) => void;
  getGenderEmoji: (gender: string) => string;
}

export default function ProfileInspector({
  inspectedCard,
  loadingCard,
  setSelectedMemberId,
  setInspectedCard,
  triggerSocialAction,
  getGenderEmoji,
}: ProfileInspectorProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs select-none">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl transition-all flex flex-col max-h-[85vh]">
        <header className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-indigo-500" />
            <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-500">
              Lobby Profile Auditor
            </span>
          </div>
          <button
            onClick={() => {
              setSelectedMemberId(null);
              setInspectedCard(null);
            }}
            className="p-1.5 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div
          className="flex-1 overflow-y-auto p-6 space-y-6"
          style={{ scrollbarWidth: "thin" }}
        >
          {loadingCard && (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <span className="text-xs font-semibold text-slate-400">
                Loading Profile...
              </span>
            </div>
          )}

          {inspectedCard && (
            <div className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold text-slate-800">
                      {inspectedCard.target.name}
                    </h2>
                    {inspectedCard.target.isBot && (
                      <span
                        title={inspectedCard.target.botKind === "builtin" ? `A program, not a person, built into ${brandName()}.` : "A program, not a person. It's run by its owner, who answers for it, and it follows the same rules as everyone."}
                        className="bg-violet-100 text-violet-700 border border-violet-200 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full"
                      >
                        🤖 Bot
                      </span>
                    )}
                    {inspectedCard.target.isPremium && (
                      <span className="bg-amber-100 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        Premium
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 font-mono">
                    Alias: <code>{inspectedCard.target.botId}</code>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-2xl text-xs font-semibold">
                  <Zap className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{inspectedCard.target.activity}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-3">
                  <span className="text-2xl">
                    {getGenderEmoji(inspectedCard.target.gender)}
                  </span>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                      Gender / Age
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {inspectedCard.target.gender} ({inspectedCard.target.age})
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-3">
                  <span className="text-2xl">🌍</span>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                      Country Location
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {inspectedCard.target.country}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                  Bio & Introduction
                </span>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm leading-relaxed text-slate-700 italic">
                  "{inspectedCard.target.bio || "No bio set yet."}"
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                  Interests & Hobbies
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {inspectedCard.target.interests.length > 0 ? (
                    inspectedCard.target.interests.map((intId: string) => (
                      <span
                        key={intId}
                        className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full text-xs font-semibold uppercase tracking-wide"
                      >
                        {intId}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 font-medium italic pl-1">
                      No interests specified.
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Award className="w-8 h-8 text-indigo-500" />
                  <div>
                    <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                      Trust Reputation
                    </span>
                    <span className="text-sm font-black text-slate-700">
                      {inspectedCard.target.tier_e}{" "}
                      {inspectedCard.target.tier_name}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                    Trust Score
                  </span>
                  <span className="text-lg font-black text-indigo-600">
                    {inspectedCard.target.karma} / 5.0
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                  Social Controllers
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() =>
                      triggerSocialAction("poke", inspectedCard.target.botId)
                    }
                    className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    👋 Send Wave (Poke)
                  </button>

                  {/* 🎯 GUEST LOCK: Disable friendship button for temporary accounts */}
                  {inspectedCard.target.accountStatus === "guest" ||
                  inspectedCard.viewerIsGuest ? (
                    <button
                      disabled
                      title="Guest accounts cannot establish friendships. Please register to unlock!"
                      className="flex items-center justify-center gap-2 py-3 px-4 border border-slate-100 bg-slate-50 text-slate-400 font-bold text-xs rounded-xl shadow-xs cursor-not-allowed"
                    >
                      <Slash className="w-4 h-4 text-slate-300" />
                      Add Friend (Guest Locked)
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        triggerSocialAction(
                          inspectedCard.isFriend ? "friend_rm" : "friend_add",
                          inspectedCard.target.botId,
                        )
                      }
                      className={`flex items-center justify-center gap-2 py-3 px-4 border font-bold text-xs rounded-xl shadow-xs transition-colors ${inspectedCard.isFriend ? "border-red-200 hover:bg-red-50 text-red-600 bg-white" : "border-indigo-200 hover:bg-indigo-100 text-indigo-600 bg-indigo-50/50"}`}
                    >
                      <UserPlus className="w-4 h-4" />
                      {inspectedCard.isFriend ? "Remove Friend" : "Add Friend"}
                    </button>
                  )}
                </div>

                {!inspectedCard.target.isBot && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => triggerSocialAction("tip_menu", inspectedCard.target.botId)}
                      className="flex items-center justify-center gap-2 py-3 px-4 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 font-bold text-xs rounded-xl shadow-xs transition-colors"
                    >
                      💸 Tip coins
                    </button>
                    <button
                      onClick={() => triggerSocialAction("init_gift", inspectedCard.target.botId)}
                      className="flex items-center justify-center gap-2 py-3 px-4 bg-pink-50 border border-pink-200 hover:bg-pink-100 text-pink-700 font-bold text-xs rounded-xl shadow-xs transition-colors"
                    >
                      🎁 Send a gift
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() =>
                      triggerSocialAction(
                        "secretdm",
                        inspectedCard.target.botId,
                      )
                    }
                    className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 text-indigo-500" />
                    Secret DM ({inspectedCard.cost} 🪙)
                  </button>
                  <button
                    onClick={() =>
                      triggerSocialAction("block", inspectedCard.target.botId)
                    }
                    className="flex items-center justify-center gap-2 py-3 px-4 border border-red-200 text-red-600 hover:bg-red-50 bg-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    <Slash className="w-4 h-4" />
                    {inspectedCard.blocked ? "Unblock" : "Block User"}
                  </button>
                </div>
              </div>

              {inspectedCard.isHost && (
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <span className="block text-[10px] text-red-400 font-bold uppercase tracking-wider font-mono">
                    Party Moderator Controls
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() =>
                        triggerSocialAction(
                          inspectedCard.mutedInParty
                            ? "party_unmute"
                            : "party_mute",
                          inspectedCard.target.botId,
                        )
                      }
                      className="flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors hover:bg-slate-50"
                    >
                      <VolumeX className="w-4 h-4 text-slate-400" />
                      {inspectedCard.mutedInParty ? "Unmute" : "Mute"}
                    </button>
                    <button
                      onClick={() =>
                        triggerSocialAction(
                          "party_kick",
                          inspectedCard.target.botId,
                        )
                      }
                      className="flex items-center justify-center gap-2 py-2 px-3 border border-red-100 text-red-600 font-bold text-xs rounded-xl transition-colors hover:bg-red-50"
                    >
                      🥾 Kick
                    </button>
                    <button
                      onClick={() =>
                        triggerSocialAction(
                          "party_ban",
                          inspectedCard.target.botId,
                        )
                      }
                      className="flex items-center justify-center gap-2 py-2 px-3 border border-red-200 bg-red-50/50 text-red-700 font-bold text-xs rounded-xl transition-colors hover:bg-red-100"
                    >
                      <Slash className="w-4 h-4 text-red-500" />
                      Ban Member
                    </button>
                  </div>
                </div>
              )}

              {inspectedCard.isClubOwner && (
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <span className="block text-[10px] text-indigo-400 font-bold uppercase tracking-wider font-mono">
                    Company Owner Controls
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {inspectedCard.employeeStatus === "employee" ? (
                      <>
                        <button
                          onClick={() =>
                            triggerSocialAction(
                              `club_pay_${inspectedCard.groupId}`,
                              inspectedCard.target.botId,
                            )
                          }
                          className="flex items-center justify-center gap-2 py-3 px-4 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs rounded-xl shadow-xs transition-colors hover:bg-emerald-100"
                        >
                          <Briefcase className="w-4 h-4" />
                          Pay Salary
                        </button>
                        <button
                          onClick={() =>
                            triggerSocialAction(
                              `club_fire_${inspectedCard.groupId}`,
                              inspectedCard.target.botId,
                            )
                          }
                          className="flex items-center justify-center gap-2 py-3 px-4 border border-red-200 text-red-600 font-bold text-xs rounded-xl shadow-xs transition-colors hover:bg-red-50"
                        >
                          🥾 Fire Employee
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() =>
                          triggerSocialAction(
                            `club_hire_init_${inspectedCard.groupId}`,
                            inspectedCard.target.botId,
                          )
                        }
                        className="col-span-2 flex items-center justify-center gap-2 py-3 px-4 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                      >
                        <Briefcase className="w-4 h-4" />
                        Hire as Employee
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedMemberId(null);
              setInspectedCard(null);
            }}
            className="py-2.5 px-6 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider"
          >
            Close Inspector
          </button>
        </footer>
      </div>
    </div>
  );
}
