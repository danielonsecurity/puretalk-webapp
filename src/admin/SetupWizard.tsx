// src/admin/SetupWizard.tsx
//
// Instance setup (admin only, /admin#setup): SFW only or with 18+ content, which
// rooms to offer (plus custom ones), and a Telegram bot. Opens by itself on a new
// instance until it is finished; afterwards it stays available to change things.

import BrandStep, { LanguagePicker, type BrandSettings } from "./BrandStep";
import NetworkNumbers from "./NetworkNumbers";
import { setBrand as showBrand } from "../lib/brand";
import { forgetInstanceConfig, getInstanceConfig } from "../lib/instance";
import TelegramLoginButton from "../components/TelegramLoginButton";
import { explainPeerError } from "./federationText";
import { ConnectionCheck } from "./ConnectionCheck";
import { admin } from "./api";
import { useEffect, useMemo, useState } from "react";
import { Check, ExternalLink, Loader2, Plus, Send, Trash2 } from "lucide-react";

const API_ORIGIN = ((import.meta.env.VITE_API_URL as string | undefined) || "").replace(/\/$/, "");

async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  const token = localStorage.getItem("puretalk_session_id") || "";
  const res = await fetch(`${API_ORIGIN}/api/admin/setup${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `HTTP ${res.status}`);
  return data as T;
}

type Room = { id: string; name: string; type: "sfw" | "nsfw"; group: string; hint: string | null };
type Custom = { id?: string; name: string; type: "sfw" | "nsfw" };
type Matching = { network: "now" | "wait" | "off"; languages: string[] };
type SetupView = {
  settings: { setupDone: boolean; nsfw: boolean; rooms: string[] | null; custom: Custom[]; welcomeBot?: boolean; matching: Matching; signups?: "open" | "invite" };
  invite?: { web: string; telegram: string | null } | null;
  brand: BrandSettings;
  catalog: Room[];
  telegram: { source: "env" | "web" | null; username: string | null; mode: string };
  publicUrl: string;
  webhookPossible: boolean;
  gifs?: { source: "env" | "web" | null };
};

const GROUPS: { id: string; label: string; note?: string }[] = [
  { id: "general", label: "General" },
  { id: "interests", label: "Interests", note: "Shown to people who picked that interest in their profile." },
  { id: "people", label: "Communities" },
  { id: "regions", label: "Regions", note: "Shown to people from that region." },
  { id: "countries", label: "Countries", note: "Shown to people from that country." },
  { id: "nsfw", label: "18+ rooms", note: "Only adults who turned NSFW on can see them." },
];
const STARTER = new Set(["global_sfw_lounge", "lobby_casino_sfw", "global_nsfw_den"]);
const STEPS = ["Brand", "Content", "Rooms", "Network", "Telegram", "Done"] as const;

export default function SetupWizard({ notify, onDone }: { notify: (t: string) => void; onDone: () => void }) {
  const [view, setView] = useState<SetupView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [nsfw, setNsfw] = useState(true);
  const [rooms, setRooms] = useState<Set<string>>(new Set());
  const [custom, setCustom] = useState<Custom[]>([]);
  const [welcomeBot, setWelcomeBot] = useState(true);
  const [brand, setBrand] = useState<BrandSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<SetupView>("GET", "").then(
      (v) => {
        setView(v);
        setNsfw(v.settings.nsfw);
        // A new instance starts from a small, sensible selection instead of all 30+ rooms.
        const picked = v.settings.rooms ?? (v.settings.setupDone ? v.catalog.map((r) => r.id) : v.catalog.filter((r) => STARTER.has(r.id)).map((r) => r.id));
        setRooms(new Set(picked));
        setCustom(v.settings.custom);
        setWelcomeBot(v.settings.welcomeBot !== false);
        setBrand(v.brand);
      },
      (e) => setError(e.message),
    );
  }, []);

  const save = async (extra: Record<string, unknown> = {}) => {
    setSaving(true);
    try {
      const v = await api<SetupView>("POST", "", { nsfw, rooms: [...rooms], custom, welcomeBot, brand, ...extra });
      setView(v);
      setBrand(v.brand);
      forgetInstanceConfig();
      getInstanceConfig().then((c) => c.brand && showBrand(c.brand));
      setCustom(v.settings.custom);
      return v;
    } finally {
      setSaving(false);
    }
  };

  if (error) return <div className="text-sm text-red-600">{error}</div>;
  if (!view) return <div className="text-sm text-slate-400">Loading…</div>;
  const firstRun = !view.settings.setupDone;

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-bold mb-1">{firstRun ? "Set up your PureTalk server" : "Server setup"}</h1>
      <p className="text-sm text-slate-500 mb-5">
        {firstRun ? "A few choices and your server is ready. You can change all of this later here." : "What this server offers. Changes apply within seconds."}
      </p>

      <ol className="flex gap-2 mb-6 text-xs font-semibold">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              onClick={() => (!firstRun || i <= step) && setStep(i)}
              className={`px-3 py-1.5 rounded-full border ${
                i === step ? "bg-indigo-600 text-white border-indigo-600" : i < step ? "bg-indigo-50 text-indigo-700 border-indigo-200" : "bg-white text-slate-400 border-slate-200"
              }`}
            >
              {i + 1}. {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 md:p-6">
        {step === 0 && brand && <BrandStep brand={brand} setBrand={setBrand} notify={notify} />}
        {step === 1 && (
          <>
            <ContentStep nsfw={nsfw} setNsfw={setNsfw} />
            <SignupsSetting view={view} setView={setView} notify={notify} />
            <label className="mt-5 flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={welcomeBot} onChange={(e) => setWelcomeBot(e.target.checked)} className="mt-1" />
              <span>
                <span className="block font-semibold text-sm">🤖 WelcomeBot</span>
                <span className="block text-sm text-slate-500">Says hi to everyone who joins a lobby: friendly in SFW rooms, cheeky in 18+ ones. No AI, a fixed list of greetings.</span>
              </span>
            </label>
            <GifsSetting view={view} setView={setView} notify={notify} />
          </>
        )}
        {step === 2 && <RoomsStep catalog={view.catalog} nsfw={nsfw} rooms={rooms} setRooms={setRooms} custom={custom} setCustom={setCustom} />}
        {step === 3 && <NetworkStep notify={notify} matching={view.settings.matching} setView={setView} />}
        {step === 4 && <TelegramStep view={view} setView={setView} notify={notify} />}
        {step === 5 && <DoneStep view={view} rooms={rooms.size + custom.length} nsfw={nsfw} />}

        <div className="flex items-center gap-3 mt-6 pt-5 border-t border-slate-100">
          {step > 0 && step < 5 && (
            <button onClick={() => setStep(step - 1)} className="text-sm text-slate-500 hover:text-slate-800">
              Back
            </button>
          )}
          <div className="ml-auto flex gap-2">
            {!firstRun && step < 3 && (
              <button
                disabled={saving}
                onClick={() => save().then(() => notify("Saved"), (e) => notify(e.message))}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50"
              >
                Save
              </button>
            )}
            {firstRun && step < 4 && (
              <button
                disabled={saving || (step === 2 && rooms.size + custom.length === 0)}
                onClick={() => (step === 0 || step === 2 ? save(step === 0 ? { rooms: undefined, custom: undefined } : {}) : Promise.resolve()).then(() => setStep(step + 1), (e) => notify(e.message))}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50"
              >
                Next
              </button>
            )}
            {firstRun && step === 4 && (
              <button
                disabled={saving}
                onClick={() => save({ setupDone: true }).then(() => setStep(5), (e) => notify(e.message))}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50"
              >
                {view.telegram.source ? "Finish" : "Skip Telegram and finish"}
              </button>
            )}
            {step === 5 && (
              <button onClick={onDone} className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white">
                Go to the admin panel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** GIF search in the web chat: a free Giphy key, kept on the server. */
function GifsSetting({ view, setView, notify }: { view: SetupView; setView: (v: SetupView) => void; notify: (t: string) => void }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const source = view.gifs?.source || null;
  const save = async (value: string) => {
    setBusy(true);
    try {
      setView(await api<SetupView>("POST", "", { giphyKey: value }));
      setKey("");
      notify(value ? "GIFs are on" : "GIF key removed");
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-3 p-4 rounded-xl border border-slate-200">
      <div className="font-semibold text-sm">🎞️ GIFs</div>
      {source === "env" ? (
        <p className="text-sm text-slate-500">On: the Giphy key is set in the server's configuration (GIPHY_API_KEY).</p>
      ) : source === "web" ? (
        <div className="text-sm text-slate-500 flex items-center gap-3">
          <span>✅ On. People can search GIFs in the web chat.</span>
          <button onClick={() => save("")} disabled={busy} className="text-xs text-red-600 font-semibold">
            Remove key
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500 mb-2">
            Lets people search and send GIFs in the web chat. Get a free key at{" "}
            <a href="https://developers.giphy.com/dashboard/" target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold">
              developers.giphy.com
            </a>{" "}
            (Create an app → API) and paste it here. It stays on your server.
          </p>
          <div className="flex gap-2">
            <input
              value={key}
              onChange={(e) => setKey(e.target.value.trim())}
              placeholder="Giphy API key"
              autoComplete="off"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono"
            />
            <button onClick={() => save(key)} disabled={busy || !key} className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50 flex items-center gap-1">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Save
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Choice({ on, onClick, title, children }: { on: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-4 rounded-xl border-2 transition ${on ? "border-indigo-600 bg-indigo-50" : "border-slate-200 hover:border-slate-300"}`}
    >
      <div className="font-semibold mb-1 flex items-center gap-2">
        {on && <Check className="w-4 h-4 text-indigo-600" />}
        {title}
      </div>
      <div className="text-sm text-slate-600">{children}</div>
    </button>
  );
}

/** Anyone, or only people with the invite link. */
function SignupsSetting({ view, setView, notify }: { view: SetupView; setView: (v: SetupView) => void; notify: (t: string) => void }) {
  const [busy, setBusy] = useState(false);
  const run = async (path: string, body: unknown, done: string) => {
    setBusy(true);
    try {
      setView(await api<SetupView>("POST", path, body));
      notify(done);
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };
  const inviteOnly = view.settings.signups === "invite";
  const copy = (text: string) => navigator.clipboard.writeText(text).then(() => notify("Copied"), () => notify("Select the link and copy it"));
  return (
    <div className="mt-5">
      <h3 className="font-semibold text-sm mb-2">Who can sign up</h3>
      <div className="grid md:grid-cols-2 gap-3">
        <Choice on={!inviteOnly} onClick={() => inviteOnly && !busy && run("", { signups: "open" }, "Anyone can sign up")} title="🌐 Anyone">
          Whoever finds your server can make an account.
        </Choice>
        <Choice on={inviteOnly} onClick={() => !inviteOnly && !busy && run("", { signups: "invite" }, "Only people with your link can sign up")} title="🔒 Invite only">
          Only people with your invite link. Those who have an account stay.
        </Choice>
      </div>
      {inviteOnly && view.invite && (
        <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm space-y-2">
          <div className="font-semibold">Your invite link</div>
          {[view.invite.web, view.invite.telegram].filter((l): l is string => !!l).map((l) => (
            <div key={l} className="flex gap-2">
              <input readOnly value={l} onFocus={(e) => e.target.select()} aria-label="Invite link" className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-xs" />
              <button onClick={() => copy(l)} className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-xs">Copy</button>
            </div>
          ))}
          <p className="text-slate-500">
            It works for everyone who has it. Got into the wrong hands?{" "}
            <button disabled={busy} onClick={() => run("/invite", {}, "New link made; the old one no longer works")} className="font-semibold text-indigo-600">Make a new one</button>
          </p>
        </div>
      )}
    </div>
  );
}

function ContentStep({ nsfw, setNsfw }: { nsfw: boolean; setNsfw: (v: boolean) => void }) {
  return (
    <div>
      <h2 className="font-semibold mb-1">What kind of server is this?</h2>
      <p className="text-sm text-slate-500 mb-4">This decides whether adults can opt in to 18+ chats and rooms here.</p>
      <div className="grid md:grid-cols-2 gap-3">
        <Choice on={!nsfw} onClick={() => setNsfw(false)} title="🟢 SFW only">
          Clean chat for everyone. Nobody can turn on NSFW, and there are no 18+ rooms.
        </Choice>
        <Choice on={nsfw} onClick={() => setNsfw(true)} title="🔞 SFW and 18+">
          Everyone starts SFW. Adults can opt in to NSFW matching and 18+ rooms; minors never can.
        </Choice>
      </div>
    </div>
  );
}

function RoomsStep({
  catalog,
  nsfw,
  rooms,
  setRooms,
  custom,
  setCustom,
}: {
  catalog: Room[];
  nsfw: boolean;
  rooms: Set<string>;
  setRooms: (s: Set<string>) => void;
  custom: Custom[];
  setCustom: (c: Custom[]) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"sfw" | "nsfw">("sfw");
  const byGroup = useMemo(() => {
    const m = new Map<string, Room[]>();
    for (const r of catalog) if (nsfw || r.type !== "nsfw") m.set(r.group, [...(m.get(r.group) || []), r]);
    return m;
  }, [catalog, nsfw]);
  const toggle = (id: string) => {
    const next = new Set(rooms);
    next.has(id) ? next.delete(id) : next.add(id);
    setRooms(next);
  };
  const setGroup = (list: Room[], on: boolean) => {
    const next = new Set(rooms);
    list.forEach((r) => (on ? next.add(r.id) : next.delete(r.id)));
    setRooms(next);
  };
  const add = () => {
    if (!name.trim()) return;
    setCustom([...custom, { name: name.trim().slice(0, 40), type: nsfw ? type : "sfw" }]);
    setName("");
  };

  return (
    <div>
      <h2 className="font-semibold mb-1">Which rooms should people find here?</h2>
      <p className="text-sm text-slate-500 mb-4">Pick from the built-in rooms and add your own. Start small: busy rooms are more fun than many empty ones.</p>

      <div className="space-y-5">
        {GROUPS.filter((g) => byGroup.get(g.id)?.length).map((g) => {
          const list = byGroup.get(g.id)!;
          const all = list.every((r) => rooms.has(r.id));
          return (
            <section key={g.id}>
              <div className="flex items-baseline gap-3 mb-2">
                <h3 className="text-sm font-semibold">{g.label}</h3>
                <button onClick={() => setGroup(list, !all)} className="text-xs text-indigo-600 font-semibold">
                  {all ? "none" : "all"}
                </button>
              </div>
              {g.note && <p className="text-xs text-slate-400 mb-2">{g.note}</p>}
              <div className="grid sm:grid-cols-2 gap-2">
                {list.map((r) => (
                  <label key={r.id} className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer ${rooms.has(r.id) ? "border-indigo-300 bg-indigo-50/50" : "border-slate-200"}`}>
                    <input type="checkbox" checked={rooms.has(r.id)} onChange={() => toggle(r.id)} className="mt-0.5" />
                    <span className="text-sm">
                      {r.name}
                      {r.hint && <span className="block text-xs text-slate-400">{r.hint}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </section>
          );
        })}

        <section>
          <h3 className="text-sm font-semibold mb-2">Your own rooms</h3>
          {custom.length > 0 && (
            <ul className="mb-3 space-y-1.5">
              {custom
                .filter((c) => nsfw || c.type !== "nsfw")
                .map((c, i) => (
                  <li key={c.id || `${c.name}-${i}`} className="flex items-center gap-2 text-sm p-2 rounded-lg border border-slate-200">
                    <span>{c.type === "nsfw" ? "🔞" : "🟢"}</span>
                    <span className="mr-auto">{c.name}</span>
                    <button onClick={() => setCustom(custom.filter((x) => x !== c))} className="p-1 text-slate-400 hover:text-red-600" title="Remove">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              maxLength={40}
              placeholder="e.g. Book Club"
              className="flex-1 min-w-[10rem] px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
            {nsfw && (
              <select value={type} onChange={(e) => setType(e.target.value as "sfw" | "nsfw")} className="px-2 py-2 rounded-lg border border-slate-200 text-sm">
                <option value="sfw">SFW</option>
                <option value="nsfw">18+</option>
              </select>
            )}
            <button onClick={add} className="px-3 py-2 rounded-lg text-sm font-semibold border border-slate-200 hover:bg-slate-50 flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

type NetPeer = { name: string; source: string; status: string; remote_status: string | null; last_error: string | null; url: string | null };
type NetView = { peers: NetPeer[]; mode: "open" | "private"; self: { name: string; url: string | null }; active: number };

/** Joining the PureTalk network (federation): on by default, with puretalk.chat's status in plain words. */
function NetworkStep({ notify, matching, setView }: { notify: (t: string) => void; matching: Matching; setView: (v: SetupView) => void }) {
  const [net, setNet] = useState<NetView | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => admin<NetView>("GET", "/peers").then(setNet, (e) => notify(e.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };
  if (!net) return <div className="text-sm text-slate-400">Loading…</div>;
  const main = net.peers.find((p) => p.source === "seed") || net.peers.find((p) => p.name === "puretalk.chat");
  const ok = main && main.status === "approved" && main.remote_status === "approved" && !main.last_error;
  const noAddress = !net.self.url || !net.self.url.startsWith("https://");

  return (
    <div>
      <h2 className="font-semibold mb-1">The PureTalk network</h2>
      <p className="text-sm text-slate-500 mb-4">
        Servers can join one network: people on yours can be matched with people on puretalk.chat and other servers, and visit their rooms; theirs can visit yours. Everyone keeps
        their own account and server, and each server moderates its own people. A new server is much livelier connected.
      </p>
      <div className="grid md:grid-cols-2 gap-3 mb-4">
        {(["open", "private"] as const).map((m) => (
          <Choice key={m} on={net.mode === m} onClick={() => net.mode !== m && run(() => admin("POST", "/federation/mode", { mode: m }))} title={m === "open" ? "🌐 Join the network (recommended)" : "🔒 Keep it private"}>
            {m === "open" ? "Connected to puretalk.chat and the servers it knows. Block any server you don't want." : "Only servers you add yourself. Your people only meet each other."}
          </Choice>
        ))}
      </div>
      {net.mode === "open" && (
        <div className={`p-4 rounded-xl border text-sm ${ok ? "bg-emerald-50 border-emerald-200" : noAddress || main?.last_error ? "bg-amber-50 border-amber-200" : "bg-slate-50 border-slate-200"}`}>
          <div className="font-semibold mb-1">
            {ok ? "✅ Connected to puretalk.chat" : main ? `🌐 puretalk.chat: ${main.remote_status === "pending" ? "waiting for approval" : main.last_error ? "not connected yet" : "connecting…"}` : "🌐 Not connected yet"}
            {net.active > 1 && ok ? ` · ${net.active} servers in your network` : ""}
          </div>
          {noAddress ? (
            <p className="text-slate-700">{explainPeerError("no public address", net.self)}</p>
          ) : main?.last_error ? (
            <p className="text-slate-700">{explainPeerError(main.last_error, net.self)}</p>
          ) : (
            !ok && <p className="text-slate-600">Your server is <b className="font-mono">{net.self.name}</b>. Press Retry if this doesn't change in a minute.</p>
          )}
          {!ok && (
            <button onClick={() => run(() => admin("POST", "/federation/sync", {}))} disabled={busy} className="mt-3 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Retry
            </button>
          )}
        </div>
      )}
      {net.mode === "open" && (
        <div className="mt-4">
          <ConnectionCheck onDone={load} />
        </div>
      )}
      <div className="mt-4">
        <NetworkNumbers />
      </div>
      <h3 className="font-semibold text-sm mt-6 mb-1">Who your people are matched with</h3>
      <p className="text-sm text-slate-500 mb-3">When someone looks for a 1-on-1. You can change this any time.</p>
      <div className="grid md:grid-cols-3 gap-3">
        {MATCHING.map((m) => (
          <Choice
            key={m.id}
            on={matching.network === m.id}
            onClick={() => matching.network !== m.id && run(() => api<SetupView>("POST", "", { matching: { network: m.id } }).then(setView))}
            title={m.title}
          >
            {m.text}
          </Choice>
        ))}
      </div>
      {matching.network !== "off" && (
        <LanguagePicker
          label="Only people from other servers who speak (nothing picked: any language)"
          value={matching.languages}
          onChange={(languages) => run(() => api<SetupView>("POST", "", { matching: { languages } }).then(setView))}
        />
      )}
    </div>
  );
}

const MATCHING: { id: Matching["network"]; title: string; text: string }[] = [
  { id: "now", title: "Yours first, then everyone", text: "If nobody here fits, the other servers are asked right away. The shortest wait." },
  { id: "wait", title: "Yours only for 20 seconds", text: "Then the other servers are asked too. More chats among your own people." },
  { id: "off", title: "Only yours", text: "Never with people from other servers. They can still visit." },
];

function TelegramStep({ view, setView, notify }: { view: SetupView; setView: (v: SetupView) => void; notify: (t: string) => void }) {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const tg = view.telegram;
  const link = tg.username ? `https://t.me/${tg.username}` : null;

  const connect = async () => {
    setBusy(true);
    try {
      setView(await api<SetupView>("POST", "/telegram", { token }));
      setToken("");
      notify("Telegram bot connected");
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };
  const disconnect = async () => {
    if (!confirm(`Disconnect @${tg.username}? Telegram users can't reach this server until you connect a bot again.`)) return;
    setBusy(true);
    try {
      setView(await api<SetupView>("DELETE", "/telegram"));
    } catch (e: any) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="font-semibold mb-1">Telegram (optional)</h2>
      <p className="text-sm text-slate-500 mb-4">
        With a Telegram bot, people can chat on your server from Telegram as well as the web, and you get admin alerts there. Skip this for a web-only server.
      </p>

      {tg.source ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm">
          <div className="font-semibold text-emerald-800 mb-1 flex items-center gap-2">
            <Check className="w-4 h-4" /> Connected as @{tg.username}
          </div>
          <p className="text-emerald-900/80 mb-3">
            {tg.source === "env" ? "This bot is set in the server's configuration (BOT_TOKEN), so it can only be changed there." : "Messages reach this server by webhook."}
          </p>
          <div className="flex flex-wrap gap-2 items-start">
            {tg.username && (
              <div>
                <TelegramLoginButton
                  mode="link"
                  botUsername={tg.username}
                  label={`Use @${tg.username} as me`}
                  className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold flex items-center gap-1 disabled:opacity-70"
                  onLinked={() => notify("Linked: your Telegram account and this account are now one.")}
                  onError={notify}
                />
              </div>
            )}
            {link && (
              <a href={link} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-lg border border-emerald-300 text-emerald-800 font-semibold flex items-center gap-1">
                <Send className="w-4 h-4" /> Open @{tg.username}
              </a>
            )}
            {tg.source === "web" && (
              <button onClick={disconnect} disabled={busy} className="px-3 py-2 rounded-lg border border-emerald-300 text-emerald-800">
                Disconnect
              </button>
            )}
          </div>
          <p className="text-xs text-emerald-900/70 mt-3">
            <b>Use @{tg.username} as me</b> opens the bot: tap Start and your Telegram becomes this same account (admin on both). People can also log in on the web with Telegram:
            the start page sends them to the bot, nothing else to set up.
          </p>
        </div>
      ) : !view.webhookPossible ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Telegram delivers messages to an <b>https://</b> address, and this server's public address is <code>{view.publicUrl || "not set"}</code>. Put it behind HTTPS and set{" "}
          <code>PUBLIC_BASE_URL</code> first (see the install guide), or use <code>TELEGRAM_MODE=polling</code> with <code>BOT_TOKEN</code> in the server configuration.
        </div>
      ) : (
        <div className="space-y-4">
          <ol className="text-sm text-slate-600 space-y-2 list-decimal pl-5">
            <li>
              Open{" "}
              <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="text-indigo-600 font-semibold inline-flex items-center gap-0.5">
                @BotFather <ExternalLink className="w-3 h-3" />
              </a>{" "}
              in Telegram and send <code>/newbot</code>.
            </li>
            <li>Pick a name (shown in chats) and a username ending in "bot".</li>
            <li>Copy the token BotFather sends you and paste it here.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <input
              value={token}
              onChange={(e) => setToken(e.target.value.trim())}
              placeholder="123456789:AA…"
              type="password"
              autoComplete="off"
              className="flex-1 min-w-[14rem] px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono"
            />
            <button
              onClick={connect}
              disabled={busy || !token}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white disabled:opacity-50 flex items-center gap-1"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Connect
            </button>
          </div>
          <p className="text-xs text-slate-400">
            The server checks the token, points the bot's webhook at {view.publicUrl}, and sets its command menu and description. The token stays on the server.
          </p>
        </div>
      )}
    </div>
  );
}

function DoneStep({ view, rooms, nsfw }: { view: SetupView; rooms: number; nsfw: boolean }) {
  return (
    <div className="text-center py-4">
      <div className="text-4xl mb-3">🎉</div>
      <h2 className="font-bold text-lg mb-2">Your server is ready</h2>
      <p className="text-sm text-slate-600 mb-4">
        {nsfw ? "SFW with optional 18+" : "SFW only"} · {rooms} room{rooms === 1 ? "" : "s"} · {view.telegram.username ? `Telegram: @${view.telegram.username}` : "web only"}
      </p>
      <p className="text-sm text-slate-500">
        Share <b>{view.publicUrl}</b>
        {view.telegram.username ? (
          <>
            {" "}
            or <b>t.me/{view.telegram.username}</b>
          </>
        ) : null}{" "}
        to invite people. Everything here can be changed later under <b>Setup</b>.
      </p>
    </div>
  );
}
