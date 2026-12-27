import { useState } from "react";
import { Loader2 } from "lucide-react";
import { admin } from "./api";

type Check = { ok: boolean; server: string | null; steps: { id: string; ok: boolean; message: string }[] };

/** Tries a whole match with another server, using test partners: nobody on either side sees anything. */
export function ConnectionCheck({ onDone }: { onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Check | null>(null);
  const [error, setError] = useState<string | null>(null);
  const check = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await admin<Check>("POST", "/federation/check", {}));
      onDone?.();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[14rem]">
          <div className="font-semibold">Does it work?</div>
          <div className="text-slate-500">Tries your address and a whole test chat with another server. No real person is involved.</div>
        </div>
        <button onClick={check} disabled={busy} className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold hover:bg-slate-50 disabled:opacity-50 flex items-center gap-1.5">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Check connection
        </button>
      </div>
      {error && <p className="mt-3 text-red-600">{error}</p>}
      {result && !busy && (
        <ul className="mt-3 space-y-1" aria-live="polite">
          {result.steps.map((s) => (
            <li key={s.id} className={s.ok ? "text-slate-700" : "text-red-700"}>
              {s.ok ? "✅" : "❌"} {s.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
