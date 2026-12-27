// src/lib/servers.ts: the servers to choose from, and checking one before going there.
import { API_ORIGIN, HOME, keyFor, knownServers, rememberServer, serverOrigin, switchServer } from "./server";

export type Choice = { origin: string; name: string; title: string; topic?: string | null; online?: number | null; nsfw?: boolean };

const get = (url: string, ms: number) => fetch(url, { signal: AbortSignal.timeout(ms), credentials: "omit" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
const text = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** What a server says about itself, or null: it can't be reached from here, or has no web app API. */
async function ask(origin: string): Promise<Choice | null> {
  try {
    const c = await get(`${origin}/api/config`, 8000);
    // The protocol alone (a server in 200 lines) has no accounts for people from the web.
    if (!c || typeof c !== "object" || typeof c.signups !== "string") return null;
    const host = new URL(origin || location.origin).host;
    const name = text(c.name, 100) || host;
    return { origin, name, title: text(c.brand?.name, 40) || name, nsfw: !!c.nsfw };
  } catch {
    return null;
  }
}

/** The network's open servers, as seen from the server in use and from the home server, and those chosen before. Home first. */
export async function listServers(): Promise<Choice[]> {
  const sources = [...new Set([HOME, API_ORIGIN])];
  const [home, here, ...lists] = await Promise.all([
    ask(HOME),
    API_ORIGIN === HOME ? null : ask(API_ORIGIN),
    ...sources.map((o) =>
      get(`${o}/api/network/directory`, 10000).then(
        (d) => (Array.isArray(d?.servers) ? d.servers : []).slice(0, 200).map((s: any) => ({ ...s, origin: s.here ? o : serverOrigin(text(s.url, 300)) })),
        () => [],
      ),
    ),
  ]);
  const all = new Map<string, Choice>(); // by name: one server can have two addresses (its API, its web app)
  const add = (s: Choice) => {
    const known = all.get(s.name);
    all.set(s.name, known ? { ...known, topic: known.topic ?? s.topic, online: known.online ?? s.online, nsfw: known.nsfw ?? s.nsfw } : s);
  };
  add(home || { origin: HOME, name: new URL(HOME || location.origin).host, title: new URL(HOME || location.origin).host });
  if (API_ORIGIN !== HOME) add(here || knownServers().find((k) => k.origin === API_ORIGIN) || { origin: API_ORIGIN, name: new URL(API_ORIGIN).host, title: new URL(API_ORIGIN).host });
  const found: Choice[] = lists
    .flat()
    .filter((s: any) => typeof s.origin === "string")
    .map((s: any) => ({ origin: s.origin, name: text(s.name, 100), title: text(s.title, 40) || text(s.name, 100), topic: text(s.topic, 40) || null, online: Number.isFinite(s.online) ? s.online : null, nsfw: !!s.nsfw }))
    .filter((s: Choice) => s.name);
  found.sort((a, b) => (b.online || 0) - (a.online || 0) || a.name.localeCompare(b.name));
  found.forEach(add);
  knownServers().forEach(add);
  return [...all.values()];
}

/** Goes to a server if it answers (the page reloads). Else says why not. An address or a link someone sent (…/#invite=…): the invite counts there. */
export async function goTo(address: string): Promise<string> {
  if (address === HOME) return switchServer(HOME), "";
  const origin = serverOrigin(address);
  if (!origin) return "That doesn't look like a server's address. It should be like chat.example.com.";
  const s = await ask(origin);
  if (!s) return `${new URL(origin).host} can't be used from here. It may be offline, or not allow it. Try its own website.`;
  rememberServer({ origin, name: s.name, title: s.title });
  const link = /#(invite|setup)=([a-f0-9]{32})\s*$/.exec(address);
  if (link) sessionStorage.setItem(keyFor("puretalk_invite", origin), JSON.stringify({ kind: link[1], code: link[2] }));
  switchServer(origin);
  return "";
}
