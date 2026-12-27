// src/LinkDevicePage.tsx
//
// /link?code=ABCD-1234: lets a CLI or script sign in with this account
// (device login). Requires being logged in to the web app in this browser.

import { BrandLogo, brandName } from "./lib/brand";
import { useState } from "react";

const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");

export default function LinkDevicePage() {
  const code = new URLSearchParams(location.search).get("code") || "";
  const session = (() => {
    try {
      return localStorage.getItem("puretalk_session_id");
    } catch {
      return null;
    }
  })();
  const [status, setStatus] = useState<"ask" | "busy" | "done" | "error">("ask");
  const [detail, setDetail] = useState("");

  const approve = async () => {
    setStatus("busy");
    const res = await fetch(`${API_ORIGIN}/api/auth/device/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session}`, "Content-Type": "application/json" },
      body: JSON.stringify({ user_code: code }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      setDetail(data.client_name || "the device");
      setStatus("done");
    } else {
      setDetail(
        { unknown_or_expired_code: "That code is unknown or expired. Start the login again.", already_used: "That code was already used.", unauthorized: "Log in first." }[
          data.error as string
        ] || "Something went wrong.",
      );
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-8 max-w-sm w-full text-center">
        <BrandLogo className="w-14 h-14 mx-auto mb-4 object-contain" letter="w-14 h-14 mb-4 text-2xl rounded-2xl" />
        <h1 className="text-lg font-bold text-slate-800 mb-2">Sign in a device</h1>
        {!session ? (
          <>
            <p className="text-sm text-slate-500 mb-6">Log in to {brandName()} in this browser first, then open this link again.</p>
            <a href="/" className="block w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm">
              Log in
            </a>
          </>
        ) : status === "done" ? (
          <p className="text-sm text-emerald-700">✅ {detail} is signed in. You can close this tab.</p>
        ) : (
          <>
            <p className="text-sm text-slate-500 mb-2">A program wants to use your {brandName()} account. Only allow it if you started it yourself and it shows this code:</p>
            <div className="font-mono text-2xl font-bold tracking-widest text-slate-800 my-4">{code || "—"}</div>
            {status === "error" && <p className="text-sm text-red-600 mb-3">{detail}</p>}
            <button
              disabled={!code || status === "busy"}
              onClick={approve}
              className="block w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm disabled:opacity-50"
            >
              Allow
            </button>
            <a href="/" className="block mt-3 text-sm text-slate-500">
              Cancel
            </a>
          </>
        )}
      </div>
    </div>
  );
}
