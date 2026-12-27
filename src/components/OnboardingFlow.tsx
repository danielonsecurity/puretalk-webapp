// src/components/OnboardingFlow.tsx
import { BrandLogo } from "../lib/brand";
import React, { useState } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useNsfwAllowed } from "../lib/instance";

interface OnboardingFlowProps {
  accountStatus: "guest" | "unverified" | "registered";
  onComplete: (profileData: any) => Promise<void>;
}

export default function OnboardingFlow({
  accountStatus,
  onComplete,
}: OnboardingFlowProps) {
  const nsfwAllowed = useNsfwAllowed();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(false);

  // Profile Form States
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("a");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("");
  const [nsfwEnabled, setNsfwEnabled] = useState(false);

  const [errorText, setErrorText] = useState("");

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = parseInt(age, 10);
    if (isNaN(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setErrorText("Please enter a valid age between 13 and 120.");
      return;
    }
    setErrorText("");
    setStep(2);
  };

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault();
    // SFW-only server: nothing to choose, so skip the safety step.
    if (!nsfwAllowed) return void handleStep3Submit();
    setStep(3);
  };

  const handleStep3Submit = async () => {
    setLoading(true);
    try {
      const payload = {
        age,
        gender,
        bio,
        country,
        nsfwEnabled: parseInt(age, 10) >= 18 && nsfwAllowed ? nsfwEnabled : false,
      };

      // If registered (already verified or guest), complete immediately
      if (accountStatus === "registered" || accountStatus === "guest") {
        await onComplete(payload);
      } else {
        // If unverified, keep payload in memory and transition to the Email Verification notice step first
        setStep(4);
      }
    } catch (e) {
      setErrorText("Failed to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinishVerificationStep = async () => {
    setLoading(true);
    try {
      await onComplete({ age, gender, bio, country, nsfwEnabled });
    } catch (e) {
      setErrorText("Failed to complete onboarding.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-screen bg-slate-50 relative p-4">
      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-50/50 via-white to-teal-50/40 pointer-events-none" />

      <div className="relative max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-xl space-y-6 transition-all duration-300">
        <div className="flex justify-center">
          <BrandLogo className="w-36 max-h-36 object-contain" />
        </div>

        {/* STEP 1: BASIC METRICS (AGE & GENDER) */}
        {step === 1 && (
          <form onSubmit={handleStep1Next} className="space-y-4 text-left">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-slate-800">
                Tell us about yourself
              </h2>
              <p className="text-xs text-slate-400">
                Complete your profile to find better chat connections.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Age
                </label>
                <input
                  type="number"
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 21"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Gender Identity
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                >
                  <option value="a">Anonymous / Keep Private</option>
                  <option value="m">Male</option>
                  <option value="w">Female</option>
                  <option value="d">Non-Binary / Diverse</option>
                </select>
              </div>
            </div>

            {errorText && (
              <p className="text-xs text-red-500 text-center font-semibold">
                {errorText}
              </p>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
            >
              <span>Next: About Me</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 2: PROFILE COPY (BIO & COUNTRY) */}
        {step === 2 && (
          <form onSubmit={handleStep2Next} className="space-y-4 text-left">
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-slate-800">
                Your Card Details
              </h2>
              <p className="text-xs text-slate-400">
                This metadata is displayed to matches in real-time lounges.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Country / Flag
                </label>
                <input
                  type="text"
                  placeholder="e.g. Germany"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  Short Bio
                </label>
                <textarea
                  placeholder="Share your interests, hobbies, or what you are looking for..."
                  value={bio}
                  rows={3}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800 resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
            >
              <span>Next: Safety Settings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 3: NSFW SAFETY SELECTION */}
        {step === 3 && (
          <div className="space-y-5 text-left">
            <div className="text-center space-y-1">
              <div className="inline-flex p-3 rounded-full bg-amber-50 text-amber-500 border border-amber-200 mb-2 mx-auto block w-fit">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 text-center">
                Safety Environment
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => {
                  setNsfwEnabled(false);
                  handleStep3Submit();
                }}
                disabled={loading}
                className="p-4 border border-slate-200 hover:border-indigo-500 rounded-2xl bg-slate-50/50 hover:bg-indigo-50/10 text-left transition-all flex items-start gap-3.5"
              >
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 border border-emerald-100 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    SFW (Clean Only)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Moderated channels only. Strict clean atmosphere.
                  </p>
                </div>
              </button>

              {parseInt(age, 10) >= 18 && (
                <button
                  type="button"
                  onClick={() => {
                    setNsfwEnabled(true);
                    handleStep3Submit();
                  }}
                  disabled={loading}
                  className="p-4 border border-slate-200 hover:border-red-500 rounded-2xl bg-slate-50/50 hover:bg-red-50/10 text-left transition-all flex items-start gap-3.5"
                >
                  <div className="p-2 bg-red-50 rounded-lg text-red-600 border border-red-100 mt-0.5">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">
                      NSFW (18+ Channels)
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Access adult lobbies. Explicit texts are visible.
                    </p>
                  </div>
                </button>
              )}
            </div>

            {loading && (
              <div className="flex justify-center pt-2">
                <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
              </div>
            )}
          </div>
        )}

        {/* STEP 4: EMAIL VERIFICATION WARNING GATE */}
        {step === 4 && (
          <div className="space-y-5 text-center">
            <div className="inline-flex p-3 rounded-full bg-indigo-50 text-indigo-500 border border-indigo-200 mb-2">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">
              Verify Your Email
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">
              We have sent a verification link to your email address. Please
              click the link to verify your account.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
              For now, you can enter the app with restricted access (link
              sharing and media attachments will be blocked until verified).
            </p>

            <button
              onClick={handleFinishVerificationStep}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>Enter Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
