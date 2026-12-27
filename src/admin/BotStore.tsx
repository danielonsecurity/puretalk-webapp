// src/admin/BotStore.tsx
//
// Bots from the store: pick one, choose its rooms, switch it on. The programs run in a
// container next to the server (platform/bots/store.js there), which picks up changes
// within about 10 seconds.

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { admin } from "./api";

type Setting = { key: string; help: string; example: string; required: boolean };
type StoreBot = { id: string; name: string; icon: string; tagline: string; description: string; bot_name: string; adult: boolean; one_room: boolean; commands: [string, string][]; settings: Setting[] };
type Room = { id: string; name: string; nsfw: boolean };
type MyBot = { id: string; use: string; name: string; rooms: string[]; enabled: boolean; settings: Record<string, string>; saved: string[]; running: boolean; error: string | null };
type View = { runner: { set_up: boolean; online: boolean; max: number }; store: StoreBot[]; rooms: Room[]; bots: MyBot[] };
type Form = { use: string; id?: string; name: string; rooms: string[]; settings: Record<string, string> };

const isKey = (k: string) => /KEY|TOKEN|SECRET|PASS/i.test(k);
const label = (k: string) => k.replace(/^--/, "").replace(/[_-]+/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace(/\bapi\b/i, "API");

export default function BotStore({ notify, onChange }: { notify: (t: string) => void; onChange: () => void }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Form | null>(null);

  const load = useCallback(() => admin<View>("GET", "/bot-store").then((v) => (setView(v), setError("")), (e) => setError(e.message)), []);
  // Bots take a moment to start: keep looking.
  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const send = async (method: string, path: string, body: unknown, done: string) => {
    setBusy(true);
    try {
      setView(await admin<View>(method, `/bot-store${path}`, body));
      setForm(null);
      notify(done);
      onChange();
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (error && !view) return <p className="mb-4 text-sm text-red-600">{error}</p>;
  if (!view) return <Loader2 className="w-5 h-5 animate-spin text-slate-400" />;
  const about = (id: string) => view.store.find((b) => b.id === id);
  const on = view.bots.filter((b) => b.enabled).length;
  const roomName = (id: string) => view.rooms.find((r) => r.id === id)?.name || id;

  if (!view.store.length)
    return (
      <div className="mb-6 p-4 rounded-2xl border border-slate-200 bg-white text-sm text-slate-600">
        <div className="font-semibold text-slate-800 mb-1">Add bots here with a click</div>
        {view.runner.set_up
          ? "This server is ready for it; its bots container hasn't started yet. If this stays, ask whoever hosts this server."
          : "This server has no bots container yet. Whoever hosts it can start one: "}
        {!view.runner.set_up && (
          <a className="font-semibold text-indigo-700 hover:underline" href="https://github.com/danielonsecurity/puretalk/blob/main/docs/BOTS.md" target="_blank" rel="noreferrer">
            how to
          </a>
        )}
      </div>
    );

  return (
    <div className="mb-8">
      {!view.runner.online && (
        <p className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">The bots container isn't answering, so changes wait until it's back. If this stays, ask whoever hosts this server.</p>
      )}

      {view.bots.length > 0 && (
        <div className="mb-6 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {view.bots.map((b) => {
            const s = about(b.use);
            const state = !b.enabled ? "Off" : b.error ? "⚠️ Has a problem" : b.running ? "🟢 Running" : view.runner.online ? "⏳ Starting…" : "Waiting";
            return (
              <div key={b.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="text-2xl w-8 text-center">{s?.icon || "🤖"}</div>
                <div className="mr-auto min-w-0">
                  <div className="font-semibold text-sm">{b.name}</div>
                  <div className="text-xs text-slate-500">
                    {state} · {b.rooms.map(roomName).join(", ")}
                  </div>
                  {b.enabled && b.error && <div className="mt-1 text-xs text-red-600 break-words">{b.error}</div>}
                </div>
                <button
                  role="switch"
                  aria-checked={b.enabled}
                  aria-label={`${b.name} on or off`}
                  disabled={busy}
                  onClick={() => send("POST", `/${b.id}`, { enabled: !b.enabled }, b.enabled ? `${b.name} is off` : `${b.name} is on`)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors ${b.enabled ? "bg-emerald-500" : "bg-slate-300"}`}
                >
                  <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${b.enabled ? "translate-x-5" : ""}`} />
                </button>
                <button disabled={busy || !s} onClick={() => setForm({ use: b.use, id: b.id, name: b.name, rooms: b.rooms, settings: { ...b.settings } })} className="text-sm font-semibold text-indigo-700 disabled:opacity-40">
                  Edit
                </button>
                <button disabled={busy} onClick={() => confirm(`Remove ${b.name}? Its saved games and scores go too.`) && send("DELETE", `/${b.id}`, undefined, `${b.name} removed`)} className="text-sm font-semibold text-red-600">
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-baseline gap-3 mb-3">
        <h2 className="font-bold">Bot store</h2>
        <span className="text-xs text-slate-500">
          {on} of {view.runner.max} bots on
        </span>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {view.store.map((s) => (
          <div key={s.id} className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col">
            <div className="font-semibold text-sm">
              {s.icon} {s.name}
              {s.adult && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-700">18+ in 18+ rooms</span>}
            </div>
            <p className="mt-1 mb-3 text-xs text-slate-500">{s.tagline}</p>
            <button
              disabled={busy || on >= view.runner.max}
              title={on >= view.runner.max ? "Switch one off first" : undefined}
              onClick={() => setForm({ use: s.id, name: s.bot_name, rooms: view.rooms[0] ? [view.rooms.find((r) => r.id === "global_sfw_lounge")?.id || view.rooms[0].id] : [], settings: {} })}
              className="mt-auto self-start flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        ))}
      </div>

      {form && about(form.use) && (
        <BotForm
          form={form}
          bot={about(form.use)!}
          saved={view.bots.find((b) => b.id === form.id)?.saved || []}
          rooms={view.rooms}
          busy={busy}
          setForm={setForm}
          onSave={() => send("POST", form.id ? `/${form.id}` : "", form, form.id ? `${form.name} saved` : `${form.name} added; it starts in a few seconds`)}
        />
      )}
    </div>
  );
}

function BotForm({ form, bot, saved, rooms, busy, setForm, onSave }: { form: Form; bot: StoreBot; saved: string[]; rooms: Room[]; busy: boolean; setForm: (f: Form | null) => void; onSave: () => void }) {
  const input = "mt-1 w-full border border-slate-200 rounded-xl px-3 py-2 text-sm";
  const toggle = (id: string) =>
    setForm({ ...form, rooms: bot.one_room ? [id] : form.rooms.includes(id) ? form.rooms.filter((r) => r !== id) : [...form.rooms, id] });
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={() => setForm(null)}>
      <form
        role="dialog"
        aria-label={bot.name}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
        className="w-full max-w-lg max-h-full overflow-y-auto bg-white rounded-2xl shadow-xl p-6 space-y-4"
      >
        <div className="flex items-start gap-2">
          <h2 className="font-bold text-lg mr-auto">
            {bot.icon} {bot.name}
          </h2>
          <button type="button" aria-label="Close" onClick={() => setForm(null)} className="p-1 rounded hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-slate-600">{bot.description || bot.tagline}</p>
        {bot.commands.length > 0 && (
          <ul className="text-xs text-slate-500 space-y-0.5">
            {bot.commands.slice(0, 5).map(([c, what]) => (
              <li key={c}>
                <code className="font-semibold text-slate-700">{c}</code> {what}
              </li>
            ))}
          </ul>
        )}
        <label className="block text-sm font-semibold">
          Name in the chat
          <input required minLength={2} maxLength={32} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${input} font-normal`} />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold mb-1">{bot.one_room ? "Room (this bot works in one)" : "Rooms"}</legend>
          <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-2 grid sm:grid-cols-2 gap-1">
            {rooms.map((r) => (
              <label key={r.id} className="flex items-center gap-2 text-sm px-1 py-0.5">
                <input type={bot.one_room ? "radio" : "checkbox"} name="rooms" checked={form.rooms.includes(r.id)} onChange={() => toggle(r.id)} />
                {r.name}
                {r.nsfw && <span className="text-[10px] font-bold text-red-700">18+</span>}
              </label>
            ))}
          </div>
        </fieldset>
        {bot.settings.map((s) => {
          const kept = isKey(s.key) && saved.includes(s.key);
          return (
            <label key={s.key} className="block text-sm font-semibold">
              {label(s.key)} {!s.required && <span className="font-normal text-slate-400">(optional)</span>}
              <input
                type={isKey(s.key) ? "password" : "text"}
                autoComplete="off"
                required={s.required && !kept}
                maxLength={1000}
                placeholder={kept ? "Saved. Type a new one to replace it" : isKey(s.key) ? "" : s.example}
                value={form.settings[s.key] || ""}
                onChange={(e) => setForm({ ...form, settings: { ...form.settings, [s.key]: e.target.value } })}
                className={`${input} font-normal`}
              />
              <span className="block mt-1 text-xs font-normal text-slate-500">{s.help}</span>
            </label>
          );
        })}
        <button type="submit" disabled={busy || !form.rooms.length} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-40">
          {form.id ? "Save" : "Add this bot"}
        </button>
      </form>
    </div>
  );
}
