// src/components/RestrictedBanner.tsx
import { useState } from "react";
import { ShieldAlert, Mail, ArrowRight, X } from "lucide-react";

interface RestrictedBannerProps {
  status: "guest" | "unverified" | "registered";
  onUpgrade: () => void;
}

export default function RestrictedBanner({
  status,
  onUpgrade,
}: RestrictedBannerProps) {
  const [visible, setVisible] = useState(true);

  if (status === "registered" || !visible) return null;

  return (
    <div
      className={`w-full px-4 py-3 border-b flex items-center justify-between transition-all duration-300 ${
        status === "guest"
          ? "bg-amber-50 border-amber-100 text-amber-800"
          : "bg-indigo-50 border-indigo-100 text-indigo-800"
      }`}
    >
      <div className="flex items-center gap-3 text-xs md:text-sm">
        {status === "guest" ? (
          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
        ) : (
          <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
        )}
        <span className="font-medium">
          {status === "guest" ? (
            <>
              <strong>Guest Profile:</strong> Your account has limited actions.
              Sign up to unlock private DMs, matchmaking, and profile options.
            </>
          ) : (
            <>
              <strong>Email Verification Pending:</strong> Check your inbox for
              the activation link to unlock link sharing, media attachments, and
              friend lists.
            </>
          )}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onUpgrade}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold tracking-wide transition-all ${
            status === "guest"
              ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
          }`}
        >
          <span>{status === "guest" ? "Register" : "Resend Link"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setVisible(false)}
          className="p-1 hover:bg-black/5 rounded-lg text-slate-400 hover:text-slate-600"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
