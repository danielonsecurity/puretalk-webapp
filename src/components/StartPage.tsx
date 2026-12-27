import ServerPicker from "./ServerPicker";
import { API_ORIGIN, AT_HOME, IS_APP, session, THROUGH_ANOTHER } from "../lib/server";
import { BrandLogo, NetworkLink, brand, brandName, inNetwork } from "../lib/brand";
import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { invite } from "../lib/invite";
import {
  Loader2,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Mail,
} from "lucide-react";
import TelegramLoginButton from "./TelegramLoginButton"; // 🎯 Import button
import GoogleLoginButton from "./GoogleLoginButton"; // 🎯 Import Google Button

interface StartPageProps {
  onJoin: (age: number, nsfwEnabled: boolean) => void;
  loading: boolean;
}

export default function StartPage({ onJoin, loading }: StartPageProps) {
  const { loginWithEmail, registerAccount, loginWithSocial } = useAuth();

  const [step, setStep] = useState<
    "welcome" | "age" | "nsfw" | "login" | "register" | "forgot"
  >(invite()?.kind === "setup" ? "register" : "welcome");
  // Who may sign up here (config/signups.js on the server).
  const [signups, setSignups] = useState<string>("open");
  // "email": the server mails a link for a new password. "admin": it can't, its admin makes one.
  const [resetBy, setResetBy] = useState("admin");
  const [sentText, setSentText] = useState("");
  const link = invite();
  const closed = (signups === "invite" && !link) || (signups === "setup" && link?.kind !== "setup");

  // This server's own bot (if it has one) and whether it allows 18+ content.
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [nsfwAllowed, setNsfwAllowed] = useState(true);
  // Google sign-in: the server's client id (GOOGLE_CLIENT_ID), or one built into this web app.
  const [googleClientId, setGoogleClientId] = useState<string>(import.meta.env.VITE_GOOGLE_CLIENT_ID || "");
  useEffect(() => {
    apiRequest("/config")
      .then((c: { bot_username?: string | null; nsfw?: boolean; google_client_id?: string | null; signups?: string; password_reset?: string }) => {
        setBotUsername(c.bot_username || null);
        setNsfwAllowed(c.nsfw !== false);
        setSignups(c.signups || "open");
        setResetBy(c.password_reset || "admin");
        if (c.google_client_id) setGoogleClientId(c.google_client_id);
      })
      .catch(() => {});
  }, []);


  const handleGoogleLogin = async (idToken: string) => {
    setAuthLoading(true);
    setErrorText("");
    try {
      // Call standard auth/google backend handler
      await loginWithSocial("google", { idToken });
      window.location.reload(); // Refresh layout on successful session receipt
    } catch (err: any) {
      setErrorText(err.message || "Google Sign-In failed.");
    } finally {
      setAuthLoading(false);
    }
  };


  const [ageInput, setAgeInput] = useState("");
  const [errorText, setErrorText] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Form Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regUsername, setRegUsername] = useState("");

  const handleAgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = parseInt(ageInput, 10);
    if (isNaN(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setErrorText("Please enter a valid age between 13 and 120.");
      return;
    }
    setErrorText("");
    if (parsedAge < 18 || !nsfwAllowed) {
      onJoin(parsedAge, false); // SFW: minors always, everyone on an SFW-only server
    } else {
      setStep("nsfw");
    }
  };

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setErrorText("");
    try {
      await loginWithEmail(email, password);
      window.location.reload(); // Refresh session layout
    } catch (err: any) {
      setErrorText(err.message || "Invalid credentials.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setErrorText("");
    try {
      setSentText((await apiRequest("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) })).message);
    } catch (err: any) {
      setErrorText(err.message || "That didn't work. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleManualRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setErrorText("");
    try {
      await registerAccount(email, password, regUsername);
      window.location.reload();
    } catch (err: any) {
      setErrorText(err.message || "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-screen bg-slate-50 relative p-4">
      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-50/50 via-white to-teal-50/40 pointer-events-none" />

      <div className="relative max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-xl text-center space-y-6 transition-all duration-300">
        <div className="flex justify-center">
          <BrandLogo className="w-40 max-h-40 object-contain" />
        </div>

        {(IS_APP || !AT_HOME || inNetwork()) && step === "welcome" && <ServerPicker />}
        {THROUGH_ANOTHER && (
          <p className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-left">
            You're using <b>{new URL(API_ORIGIN).host}</b> through the web app of <b>{location.host}</b>. Whoever runs {location.host} could read what you type here, your password included. If you don't trust them,{" "}
            <a href={API_ORIGIN} target="_blank" rel="noreferrer" className="font-semibold underline">
              open the server's own site
            </a>
            .
          </p>
        )}

        {/* STEP 1: WELCOME SCREEN */}
        {step === "welcome" && (
          <>
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">
                Welcome to {brandName()}
              </h1>
              <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                {brand().tagline || "Stateless, ephemeral, and privacy-focused messaging. No footprint, pure connection."}
              </p>
              {brand().welcome && <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed whitespace-pre-line">{brand().welcome}</p>}
            </div>

            <div className="space-y-3">
              {closed && (
                <p className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                  {signups === "setup"
                    ? "🔧 This server isn't open yet. Its owner sets it up with their setup link."
                    : "🔒 This server is invite-only. Ask its admin for an invite link. Have an account? Sign in below."}
                </p>
              )}
              <button
                hidden={closed}
                onClick={() => setStep("age")}
                className="[&[hidden]]:hidden w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
              >
                <span>Continue as Temporary Guest</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className={`grid gap-3 ${closed ? "grid-cols-1" : "grid-cols-2"}`}>
                <button
                  onClick={() => setStep("login")}
                  className="py-3 px-4 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-all"
                >
                  <Mail className="w-4 h-4" />
                  Sign In
                </button>
                <button
                  hidden={closed}
                  onClick={() => setStep("register")}
                  className="[&[hidden]]:hidden py-3 px-4 flex items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 text-indigo-700 hover:bg-indigo-50 font-semibold text-xs transition-all"
                >
                  Register Profile
                </button>
              </div>

              {/* 🎯 SOCIAL LOGIN WIDGETS INTEGRATION CHUNK */}
              <div hidden={!botUsername && !(googleClientId && AT_HOME && !IS_APP)} className="[&[hidden]]:hidden pt-4 border-t border-slate-100 flex flex-col gap-3">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Or Connect via Messenger
                </p>
                <div className="flex flex-col gap-2.5 items-center justify-center">
                  {botUsername && (
                    <TelegramLoginButton
                      botUsername={botUsername}
                      onSession={(sessionId, userId) => {
                        session.save(sessionId, userId);
                        window.location.reload();
                      }}
                      onError={setErrorText}
                    />
                  )}

                  {/* Google only signs in on addresses its admin registered, and isn't in the app (no Google code there). */}
                  {googleClientId && AT_HOME && !IS_APP && (
                    <GoogleLoginButton
                      clientId={googleClientId}
                      onSuccess={handleGoogleLogin}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* LOGIN VIEW */}
        {step === "login" && (
          <form onSubmit={handleManualLogin} className="space-y-4 text-left">
            <h2 className="text-2xl font-bold text-center text-slate-800">
              Sign In
            </h2>
            <div className="space-y-3">
              <input
                type="email"
                required
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
              />
            </div>
            {errorText && (
              <p className="text-xs text-red-500 font-semibold text-center">
                {errorText}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-indigo-500 text-white rounded-2xl font-bold text-sm transition-all hover:bg-indigo-600 flex justify-center items-center"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Access Dashboard"
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorText("");
                setSentText("");
                setStep("forgot");
              }}
              className="block mx-auto text-xs font-semibold text-indigo-500 hover:underline"
            >
              Forgot password?
            </button>
            <p className="text-center text-xs text-slate-400">
              Need an account?{" "}
              <span
                className="text-indigo-500 cursor-pointer font-bold hover:underline"
                onClick={() => setStep("register")}
              >
                Register
              </span>
            </p>
          </form>
        )}

        {/* A NEW PASSWORD */}
        {step === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4 text-left">
            <h2 className="text-2xl font-bold text-center text-slate-800">Forgot password?</h2>
            {resetBy !== "email" ? (
              <p className="text-sm text-slate-500 text-center">This server sends no email. Ask its admin for a link to set a new password.</p>
            ) : sentText ? (
              <p role="status" className="text-sm text-slate-600 text-center">{sentText}</p>
            ) : (
              <>
                <p className="text-sm text-slate-500 text-center">We'll email you a link to set a new one.</p>
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
                />
                {errorText && <p role="alert" className="text-xs text-red-500 font-semibold text-center">{errorText}</p>}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-indigo-500 text-white rounded-2xl font-bold text-sm transition-all hover:bg-indigo-600 flex justify-center items-center"
                >
                  {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send the link"}
                </button>
              </>
            )}
          </form>
        )}

        {/* REGISTER VIEW */}
        {step === "register" && (
          <form onSubmit={handleManualRegister} className="space-y-4 text-left">
            <h2 className="text-2xl font-bold text-center text-slate-800">
              {link?.kind === "setup" ? "Set up your server" : "Register Account"}
            </h2>
            {link?.kind === "setup" && (
              <p className="text-sm text-slate-500 text-center">
                This account becomes the admin of this server. The link works once, so don't share it. Next you choose the name, rooms and rules.
              </p>
            )}
            <div className="space-y-3">
              <input
                type="text"
                required
                placeholder="Choose Username"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
              />
              <input
                type="password"
                required
                placeholder="Security Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
              />
            </div>
            {errorText && (
              <p className="text-xs text-red-500 font-semibold text-center">
                {errorText}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-indigo-500 text-white rounded-2xl font-bold text-sm transition-all hover:bg-indigo-600 flex justify-center items-center"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Create Account"
              )}
            </button>
            <p className="text-center text-xs text-slate-400">
              Have an account?{" "}
              <span
                className="text-indigo-500 cursor-pointer font-bold hover:underline"
                onClick={() => setStep("login")}
              >
                Sign In
              </span>
            </p>
          </form>
        )}

        {/* STEP 2: AGE SELECTION */}
        {step === "age" && (
          <form onSubmit={handleAgeSubmit} className="space-y-5 text-left">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-slate-800">
                How old are you?
              </h2>
              <p className="text-xs text-slate-400 leading-normal">
                {brandName()} strictly enforces age-gate filters to keep our
                communities safe.
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="number"
                required
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                placeholder="Enter your age"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-center text-lg font-bold focus:outline-none focus:border-indigo-500 text-slate-800"
              />
              {errorText && (
                <p className="text-xs text-red-500 font-semibold text-center">
                  {errorText}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-md transition-all"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Continue"
              )}
            </button>
          </form>
        )}

        {/* STEP 3: NSFW SAFETY GATE */}
        {step === "nsfw" && (
          <div className="space-y-6 text-left">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-full bg-amber-50 text-amber-500 border border-amber-200 mb-2">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800">
                Safety Filter
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => onJoin(parseInt(ageInput, 10), false)}
                disabled={loading}
                className="p-4 border border-slate-200 hover:border-indigo-500 rounded-2xl bg-slate-50/50 hover:bg-indigo-50/10 text-left transition-all flex items-start gap-3.5"
              >
                <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 border border-emerald-100 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    SFW (Clean Chat Only)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Standard clean rooms and zero-tolerance filters.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onJoin(parseInt(ageInput, 10), true)}
                disabled={loading}
                className="p-4 border border-slate-200 hover:border-red-500 rounded-2xl bg-slate-50/50 hover:bg-red-50/10 text-left transition-all flex items-start gap-3.5"
              >
                <div className="p-2 bg-red-50 rounded-lg text-red-600 border border-red-100 mt-0.5">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    NSFW (18+ Adult Channels)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Access uncensored explicit text and media groups.
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Return Button */}
        {step !== "welcome" && (
          <button
            onClick={() => {
              setStep("welcome");
              setErrorText("");
            }}
            className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-all hover:underline block mx-auto"
          >
            ← Back to Main Gate
          </button>
        )}

        <div className="pt-4 border-t border-slate-100 flex justify-center gap-4 text-xs font-mono text-slate-400">
          <span>© {new Date().getFullYear()} {brandName()}</span>
          <NetworkLink className="hover:text-slate-600 hover:underline" />
        </div>
      </div>
    </div>
  );
}
