// src/admin/ToolsTab.tsx
//
// Every /admin and /mod command, from the server's catalog (src/admin/catalog.js):
// pick one, fill in what it needs, run it, and see the same output Telegram
// would show. Pagination buttons in the output work. ToolRunner is the same
// thing for one command, used inline in the user panel.

import { webLink } from "../lib/server";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Play, Search } from "lucide-react";
import { admin } from "./api";
import { TelegramHtml } from "../lib/telegramHtml";

export type Arg = { name: string; label: string; kind: "user" | "room" | "number" | "text" | "choice"; optional?: boolean };
export type Command = { cmd: string; group: string; role: "mod" | "admin"; args: Arg[]; desc: string; confirm: string | null; native: boolean };
type Catalog = { groups: { id: string; label: string }[]; commands: Command[] };
type Button = { text: string; callback_data?: string; url?: string };
type Output = { kind: "message" | "toast"; text: string; parseMode: string | null; buttons: Button[][] | null };
type RunResult = { command: string; messages: Output[] };

let catalogCache: Promise<Catalog> | null = null;
export const loadCatalog = () => (catalogCache ||= admin<Catalog>("GET", "/catalog"));

/** The output of a run: Telegram-formatted messages, with working pagination buttons. */
function OutputView({ result, onPress, busy }: { result: RunResult; onPress: (callback: string) => void; busy: boolean }) {
  if (!result.messages.length) return <div className="text-sm text-slate-500">Done. (No output.)</div>;
  return (
    <div className="space-y-3">
      {result.messages.map((m, i) =>
        m.kind === "toast" ? (
          <div key={i} className="text-sm text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">
            {m.text}
          </div>
        ) : (
          <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm whitespace-pre-wrap break-words">
            {m.parseMode === "HTML" ? <TelegramHtml html={m.text} /> : m.text}
            {m.buttons && m.buttons.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {m.buttons.flat().map((b, j) => {
                  const pressable = !!b.callback_data && b.callback_data.startsWith("admin_");
                  return b.url ? (
                    <a key={j} href={webLink(b.url)} target="_blank" rel="noreferrer" className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50">
                      {b.text}
                    </a>
                  ) : (
                    <button
                      key={j}
                      disabled={!pressable || busy}
                      onClick={() => pressable && onPress(b.callback_data!)}
                      title={pressable ? undefined : "This button works on Telegram (or use the matching tab here)"}
                      className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {b.text}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ),
      )}
    </div>
  );
}

const hint: Record<Arg["kind"], string> = {
  user: "uuid, u_ alias, Telegram id or nickname",
  room: "e.g. global_sfw_lounge or party_…",
  number: "a number",
  text: "",
  choice: "",
};

/** One command: its form, Run, and the output. */
export function ToolRunner({ command, initial = {}, autoRun = false, compact = false }: { command: Command; initial?: Record<string, string>; autoRun?: boolean; compact?: boolean }) {
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const call = async (body: unknown) => {
    setBusy(true);
    setError(null);
    try {
      setResult(await admin<RunResult>("POST", "/run", body));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const run = () => {
    if (command.confirm && !confirm(`${command.confirm}\n\nRun /${command.cmd}?`)) return;
    call({ cmd: command.cmd, values });
  };
  useEffect(() => {
    setValues(initial);
    setResult(null);
    setError(null);
    if (autoRun && !command.confirm) call({ cmd: command.cmd, values: initial });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command.cmd, JSON.stringify(initial)]);

  const missing = command.args.some((a) => !a.optional && !(values[a.name] || "").trim());
  return (
    <div className="space-y-3">
      {!compact && (
        <div>
          <div className="font-mono text-sm font-semibold">/{command.cmd}</div>
          <p className="text-sm text-slate-500 mt-0.5">{command.desc}</p>
        </div>
      )}
      {command.args.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {command.args.map((a) => (
            <label key={a.name} className={`block ${a.kind === "text" ? "sm:col-span-2" : ""}`}>
              <span className="text-xs font-semibold text-slate-600">
                {a.label}
                {a.optional && <span className="font-normal text-slate-400"> (optional)</span>}
              </span>
              {a.kind === "text" && a.name === "message" ? (
                <textarea
                  rows={3}
                  value={values[a.name] || ""}
                  onChange={(e) => setValues({ ...values, [a.name]: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              ) : (
                <input
                  value={values[a.name] || ""}
                  inputMode={a.kind === "number" ? "numeric" : undefined}
                  placeholder={hint[a.kind]}
                  onChange={(e) => setValues({ ...values, [a.name]: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && !missing && run()}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              )}
            </label>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <button
          onClick={run}
          disabled={busy || missing}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 ${command.confirm ? "bg-red-600 hover:bg-red-500" : "bg-indigo-600 hover:bg-indigo-500"}`}
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Run
        </button>
        {command.confirm && <span className="text-xs text-red-600">{command.confirm}</span>}
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      {result && <OutputView result={result} busy={busy} onPress={(callback) => call({ callback })} />}
    </div>
  );
}

export default function ToolsTab() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(() => new URLSearchParams(location.search).get("cmd"));
  useEffect(() => {
    loadCatalog().then(setCatalog, (e) => setError(e.message));
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (catalog?.commands || []).filter((c) => !c.native && (!needle || c.cmd.includes(needle) || c.desc.toLowerCase().includes(needle)));
  }, [catalog, q]);
  const current = catalog?.commands.find((c) => c.cmd === selected) || null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <h1 className="text-xl font-bold mr-auto">Tools</h1>
        <span className="text-xs text-slate-500">Every /admin and /mod command. Changes are written to the audit log.</span>
      </div>
      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      <div className="grid lg:grid-cols-[18rem_1fr] gap-4 items-start">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <label className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-slate-200 mb-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a tool" className="flex-1 text-sm outline-none bg-transparent" />
          </label>
          {catalog?.groups.map((g) => {
            const cmds = filtered.filter((c) => c.group === g.id);
            if (!cmds.length) return null;
            return (
              <div key={g.id} className="mb-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">{g.label}</div>
                {cmds.map((c) => (
                  <button
                    key={c.cmd}
                    onClick={() => setSelected(c.cmd)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-sm ${selected === c.cmd ? "bg-indigo-50 text-indigo-700 font-semibold" : "hover:bg-slate-50"}`}
                  >
                    <span className="font-mono">{c.cmd}</span>
                    {c.confirm && <span className="ml-1 text-[10px] text-red-500">●</span>}
                    <span className="block text-xs text-slate-500 truncate font-normal">{c.desc}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 min-h-[12rem]">
          {current ? <ToolRunner command={current} /> : <div className="text-sm text-slate-500">Pick a tool on the left. A red dot means it changes data or messages people, and asks first.</div>}
        </div>
      </div>
    </>
  );
}
