// src/components/ProfileDashboard.tsx
import React from "react";
import { ShieldAlert, ShieldCheck, Loader2, CheckCircle2 } from "lucide-react";
import { useNsfwAllowed } from "../lib/instance";

interface ProfileDashboardProps {
  formNickname: string;
  setFormNickname: (val: string) => void;
  formAge: number;
  setFormAge: (val: number) => void;
  formGender: string;
  setFormGender: (val: string) => void;
  formBio: string;
  setFormBio: (val: string) => void;
  formCountry: string;
  setFormCountry: (val: string) => void;
  formNsfw: boolean;
  setFormNsfw: (val: boolean) => void;
  savingProfile: boolean;
  accountStatus: "guest" | "registered";
  handleSaveProfile: (e: React.FormEvent) => void;
  setNavTab: (tab: "chat" | "profile") => void;
}

export default function ProfileDashboard({
  formNickname,
  setFormNickname,
  formAge,
  setFormAge,
  formGender,
  setFormGender,
  formBio,
  setFormBio,
  formCountry,
  setFormCountry,
  formNsfw,
  setFormNsfw,
  savingProfile,
  accountStatus,
  handleSaveProfile,
  setNavTab,
}: ProfileDashboardProps) {
  const nsfwAllowed = useNsfwAllowed();
  return (
    <div
      className="flex-1 overflow-y-auto p-8 relative"
      style={{ scrollbarWidth: "thin" }}
    >
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-2xl font-extrabold text-slate-800">
            Configure Profile
          </h2>
          <button
            type="button"
            onClick={() => setNavTab("chat")}
            className="py-1.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Cancel
          </button>
        </div>

        {/* Account Status Banner */}
        {accountStatus === "guest" ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3 text-amber-900 leading-normal">
            <ShieldAlert className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs space-y-1">
              <span className="font-extrabold block text-amber-800">
                ⚠️ Temporary Guest Account
              </span>
              <p className="text-slate-600">
                This account exists only in your browser's local cache. If you
                clear your browser cookies, log out, or use a different device,
                your coins, stats, and custom badges{" "}
                <b>will be permanently lost</b>.
              </p>
              <span className="font-bold text-indigo-600 block pt-1 hover:underline cursor-pointer">
                🔒 Link to Telegram to Secure Account (Coming Soon)
              </span>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex gap-3 text-emerald-900 leading-normal">
            <ShieldCheck className="w-6 h-6 text-emerald-500 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-extrabold block text-emerald-800">
                🛡️ Verified Registered Account
              </span>
              <p className="text-slate-600">
                Your profile is permanently secured in our database. You can
                safely log in from any device without losing your coins, badges,
                or history.
              </p>
            </div>
          </div>
        )}

        {/* Configuration Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
              Nickname
            </label>
            <input
              type="text"
              maxLength={20}
              value={formNickname}
              onChange={(e) => setFormNickname(e.target.value)}
              placeholder="Set custom nickname (leave blank for Anonymous)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
                Age
              </label>
              <input
                type="number"
                min={13}
                max={120}
                value={formAge}
                onChange={(e) => setFormAge(parseInt(e.target.value, 10))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
                Gender
              </label>
              <select
                value={formGender}
                onChange={(e) => setFormGender(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800 cursor-pointer"
              >
                <option value="m">Man 👨</option>
                <option value="w">Woman 👩</option>
                <option value="d">Diverse 🌈</option>
                <option value="a">Anonymous 👤</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
                Bio / Introduction
              </label>
              <span className="text-[10px] text-slate-400 font-mono font-medium">
                {formBio.length} / 200
              </span>
            </div>
            <textarea
              maxLength={200}
              rows={3}
              value={formBio}
              onChange={(e) => setFormBio(e.target.value)}
              placeholder="Tell others a bit about yourself..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800 leading-normal resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
              Country Location
            </label>
            <input
              type="text"
              maxLength={30}
              value={formCountry}
              onChange={(e) => setFormCountry(e.target.value)}
              placeholder="Enter country flag or name (e.g. Germany 🇩🇪)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-all text-slate-800"
            />
          </div>

          {formAge >= 18 && nsfwAllowed && (
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
              <div className="space-y-0.5 max-w-sm">
                <h4 className="text-sm font-bold text-slate-800">
                  NSFW (adult content)
                </h4>
                <p className="text-xs text-slate-400 leading-normal">
                  Enables adult channels, private matching dens, and explicit
                  media uploads.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormNsfw(!formNsfw)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${formNsfw ? "bg-indigo-500" : "bg-slate-200"}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${formNsfw ? "translate-x-5" : "translate-x-0"}`}
                />
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            {savingProfile ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
