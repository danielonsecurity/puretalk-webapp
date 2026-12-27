// src/components/ReportDialog.tsx — report your 1-on-1 partner, or someone in your room.
import { brandName } from "../lib/brand";
import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { apiRequest } from "../services/api";
import { Avatar, Button, Dialog, cx } from "../ui/primitives";

const REASONS: { id: string; label: string; hint: string }[] = [
  { id: "harass", label: "Harassment or bullying", hint: "Insults, threats, stalking" },
  { id: "minor", label: "Seems to be underage", hint: "In an 18+ chat, or claims to be a minor" },
  { id: "nsfw", label: "Unwanted sexual content", hint: "Explicit messages or media nobody asked for" },
  { id: "hate", label: "Hate speech", hint: "Attacks on identity, race, religion, gender…" },
  { id: "scam", label: "Scam or fraud", hint: "Money, links, fake offers" },
  { id: "spam", label: "Spam or ads", hint: "Repeated messages, promotion" },
  { id: "other", label: "Something else", hint: "Anything that breaks the rules" },
];

export type ReportTarget = { id?: string; name: string };

export default function ReportDialog({
  open,
  onClose,
  candidates,
  initial,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  /** Room members to choose from; empty in a 1-on-1 (the partner is implied). */
  candidates: ReportTarget[];
  initial?: ReportTarget | null;
  onDone: (message: string) => void;
}) {
  const [target, setTarget] = useState<ReportTarget | null>(initial || null);
  const [reason, setReason] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setTarget(initial || (candidates.length === 0 ? { name: "your partner" } : null));
      setReason(null);
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (!reason || !target) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest("/chat/action", { method: "POST", body: JSON.stringify({ action: "report", reason, target: target.id }) });
      onDone(res.alreadyReported ? "You already reported them. Thanks, the team is on it." : `Report sent. Thanks for keeping ${brandName()} safe.`);
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-500" /> Report
        </span>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="!bg-red-600 hover:!bg-red-500" disabled={!reason || !target} loading={busy} onClick={submit}>
            Send report
          </Button>
        </>
      }
    >
      {!target ? (
        <div>
          <p className="text-sm text-slate-500 mb-3">Who do you want to report?</p>
          <ul className="space-y-1.5">
            {candidates.map((c) => (
              <li key={c.id}>
                <button onClick={() => setTarget(c)} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 text-left">
                  <Avatar name={c.name} size={32} />
                  <span className="text-sm font-semibold text-slate-800">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div>
          <p className="text-sm text-slate-500 mb-3">
            What's wrong with <b className="text-slate-800">{target.name}</b>? Moderators see your report{candidates.length ? "" : " and the chat continues unless you leave"}; they won't know who sent it.
          </p>
          <ul className="space-y-1.5">
            {REASONS.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setReason(r.id)}
                  className={cx(
                    "w-full text-left p-3 rounded-xl border transition-colors",
                    reason === r.id ? "border-red-300 bg-red-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                  )}
                >
                  <div className="text-sm font-semibold text-slate-800">{r.label}</div>
                  <div className="text-xs text-slate-500">{r.hint}</div>
                </button>
              </li>
            ))}
          </ul>
          {candidates.length > 0 && !initial && (
            <button onClick={() => setTarget(null)} className="mt-3 text-xs text-slate-500 hover:text-slate-800">
              ← Someone else
            </button>
          )}
          {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
        </div>
      )}
    </Dialog>
  );
}
