// src/components/ProfileSettingsModal.tsx
import React, { useState, useEffect } from "react";
import { X, User, Smile, Globe, ShieldAlert, Loader2 } from "lucide-react";
import { useNsfwAllowed } from "../lib/instance";

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  // Existing profile data to prepopulate the form
  initialData: {
    nickname: string;
    age: number | null;
    gender: string;
    bio: string;
    country: string;
    nsfwEnabled: boolean;
  };
}

export default function ProfileSettingsModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: ProfileSettingsModalProps) {
  const nsfwAllowed = useNsfwAllowed();
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("a");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("");
  const [nsfwEnabled, setNsfwEnabled] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");

  // Prepopulate form when opened
  useEffect(() => {
    if (isOpen) {
      setNickname(initialData.nickname || "");
      setAge(initialData.age ? String(initialData.age) : "");
      setGender(initialData.gender || "a");
      setBio(initialData.bio || "");
      setCountry(initialData.country || "");
      setNsfwEnabled(initialData.nsfwEnabled || false);
      setErrorText("");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorText("");

    const parsedAge = parseInt(age, 10);
    if (isNaN(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setErrorText("Please enter a valid age between 13 and 120.");
      setLoading(false);
      return;
    }

    try {
      await onSave({
        nickname,
        age: parsedAge,
        gender,
        bio,
        country,
        nsfwEnabled: parsedAge >= 18 ? nsfwEnabled : false,
      });
      onClose();
    } catch (err: any) {
      setErrorText(err.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-white border border-slate-200 max-w-md w-full p-8 rounded-3xl shadow-2xl space-y-5 animate-scale-in text-left max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-800">
            Profile Settings
          </h2>
          <p className="text-xs text-slate-400">
            Configure how other users see you in lounges and chats.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-500 block mb-1">
                Display Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Display Name"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Age
                </label>
                <input
                  type="number"
                  required
                  placeholder="Age"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                >
                  <option value="a">Anonymous</option>
                  <option value="m">Male</option>
                  <option value="w">Female</option>
                  <option value="d">Diverse</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 block mb-1">
                Country / Region
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. United Kingdom"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 block mb-1">
                Biography
              </label>
              <div className="relative">
                <Smile className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <textarea
                  placeholder="Tell us about yourself..."
                  value={bio}
                  rows={2}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500 text-slate-800 resize-none"
                />
              </div>
            </div>

            {/* NSFW Toggle for 18+ only */}
            {parseInt(age, 10) >= 18 && nsfwAllowed && (
              <div className="flex items-center justify-between p-3 border border-slate-100 rounded-2xl bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-700">
                    Adult Content (NSFW)
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={nsfwEnabled}
                  onChange={(e) => setNsfwEnabled(e.target.checked)}
                  className="rounded text-indigo-500 focus:ring-indigo-500 h-4 w-4"
                />
              </div>
            )}
          </div>

          {errorText && (
            <p className="text-xs text-red-500 font-semibold text-center">
              {errorText}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Save Changes"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
