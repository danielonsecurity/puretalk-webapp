import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { BrandLogo } from "../lib/brand";
import { apiRequest } from "../services/api";

/** The link to set a new password (#reset=…), from an email or the admin. */
export default function ResetPasswordPage({ code }: { code: string }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await apiRequest("/auth/reset-password", { method: "POST", body: JSON.stringify({ code, password }) });
      localStorage.setItem("puretalk_session_id", r.session_id);
      localStorage.setItem("puretalk_user_id", r.user_id);
      window.location.replace("/");
    } catch (err: any) {
      setError(err.message || "That didn't work. Try again.");
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-screen bg-slate-50 p-4">
      <form onSubmit={submit} className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-xl space-y-4">
        <div className="flex justify-center">
          <BrandLogo className="w-40 max-h-40 object-contain" />
        </div>
        <h1 className="text-2xl font-bold text-center text-slate-800">Choose a new password</h1>
        <p className="text-sm text-slate-500 text-center">You'll be signed in here, and signed out everywhere else.</p>
        <input
          type="password"
          required
          autoFocus
          minLength={8}
          maxLength={200}
          autoComplete="new-password"
          aria-label="New password"
          placeholder="New password (at least 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-slate-800"
        />
        {error && <p role="alert" className="text-xs text-red-500 font-semibold text-center">{error}</p>}
        <button type="submit" disabled={busy} className="w-full py-3 bg-indigo-500 text-white rounded-2xl font-bold text-sm hover:bg-indigo-600 flex justify-center items-center">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save and sign in"}
        </button>
        <a href="/" className="block text-center text-xs font-semibold text-slate-400 hover:text-slate-600 hover:underline">Back to the start page</a>
      </form>
    </div>
  );
}
