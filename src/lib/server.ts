// src/lib/server.ts
//
// Which PureTalk server this app talks to. By default the one it came from (HOME); people can
// pick another (components/ServerPicker.tsx), where they have a separate account. The choice is
// read once per page load, so switching reloads the page.
//
// Everything a server sends is untrusted here: logins to other servers are in the same
// localStorage. So no address of theirs is opened or shown before webLink() / mediaUrl().

/** Built for Android (npm run build:android): the pages come from the app itself, not from a server. */
export const IS_APP = import.meta.env.MODE === "android";

const trim = (s?: string) => (s || "").replace(/\/+$/, "");
/** "" is the server this page came from (/api, proxied by Vite in development). VITE_API_URL: an API on another host. */
export const HOME = trim(import.meta.env.VITE_API_URL as string | undefined) || (IS_APP ? "https://puretalk.chat" : "");

const CHOICE = "puretalk_server";
const KNOWN = "puretalk_servers";
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/** The address of a server from what someone typed or another server said; null if it can't be one. https only, except on this computer. */
export function serverOrigin(input: string): string | null {
  const s = input.trim();
  if (!s || s.length > 300) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    if (u.username || u.password || !u.hostname) return null;
    if (u.protocol === "https:" || (u.protocol === "http:" && LOCAL.test(u.hostname))) return u.origin;
  } catch {}
  return null;
}

/** HOME has more than one spelling: "" and, on the web, this page's own address. */
const isHome = (origin: string) => origin === HOME || (!IS_APP && !HOME && origin === location.origin);

/** Links to this very server: invites, new passwords, shared links, device logins. And its own admin panel and list. */
const HOME_LINK = /^#(invite|setup|reset)=[a-f0-9]{32}$/.test(location.hash) || /^\/(start\/|link$)/.test(location.pathname);
const HOME_PAGE = /^\/(admin|servers)/.test(location.pathname);

function choose(): string {
  try {
    if (!IS_APP && HOME_LINK) remember(HOME);
    if (!IS_APP && HOME_PAGE) return HOME;
    // This tab's own choice first, so two tabs can be on two servers.
    const saved = sessionStorage.getItem(CHOICE) ?? localStorage.getItem(CHOICE);
    const origin = saved && serverOrigin(saved);
    if (origin && !isHome(origin)) return origin;
  } catch {}
  return HOME;
}

function remember(origin: string) {
  sessionStorage.setItem(CHOICE, origin);
  if (origin === HOME) localStorage.removeItem(CHOICE);
  else localStorage.setItem(CHOICE, origin);
}

/** The server in use, without a slash at the end. "" is this page's own. */
export const API_ORIGIN = choose();
export const AT_HOME = API_ORIGIN === HOME;
/** In use through the web app of another server, whose admin could read along. */
export const THROUGH_ANOTHER = !IS_APP && !AT_HOME;

export function switchServer(origin: string) {
  remember(isHome(origin) ? HOME : origin);
  location.replace("/"); // a new load, also from "/" itself
}

/** A storage key of a server. The home server's keep their old names. */
export const keyFor = (key: string, origin: string) => (isHome(origin) ? key : `${key}@${origin}`);
export const serverKey = (key: string) => keyFor(key, API_ORIGIN);

export type KnownServer = { origin: string; name: string; title: string };
/** Servers chosen before, wherever they were found. */
export function knownServers(): KnownServer[] {
  try {
    const list = JSON.parse(localStorage.getItem(KNOWN) || "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s?.name === "string" && typeof s?.title === "string" && typeof s?.origin === "string" && serverOrigin(s.origin) === s.origin) : [];
  } catch {
    return [];
  }
}
export function rememberServer(s: KnownServer) {
  if (isHome(s.origin)) return;
  localStorage.setItem(KNOWN, JSON.stringify([s, ...knownServers().filter((k) => k.origin !== s.origin)].slice(0, 30)));
}

// --- the login on this server -------------------------------------------------------------

const ID = "puretalk_session_id";
const USER = "puretalk_user_id";

export const session = {
  id: () => {
    try {
      return localStorage.getItem(serverKey(ID));
    } catch {
      return null;
    }
  },
  save: (id: string, userId: string) => {
    localStorage.setItem(serverKey(ID), id);
    localStorage.setItem(serverKey(USER), userId);
  },
  clear: () => {
    localStorage.removeItem(serverKey(ID));
    localStorage.removeItem(serverKey(USER));
  },
};
/** Logged in on that server? */
export const hasSession = (origin: string) => !!localStorage.getItem(keyFor(ID, origin));

// --- addresses from a server --------------------------------------------------------------

const base = () => API_ORIGIN || location.origin;

/** For links: only what a browser may open. Never javascript: and the like. */
export function webLink(url: unknown): string | undefined {
  return typeof url === "string" && /^(https?:|tg:|mailto:)/i.test(url.trim()) ? url.trim() : undefined;
}

/** For pictures, video and sound. Paths are on the server in use. */
export function mediaUrl(url: string): string;
export function mediaUrl(url: string | undefined): string | undefined;
export function mediaUrl(url: string | undefined) {
  if (typeof url !== "string") return undefined;
  if (/^data:(image|video|audio)\//i.test(url)) return url;
  try {
    const u = new URL(url, base());
    return /^https?:$/.test(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

const own = new Set([base()]);
/** The server's web app may be at another address than its API. */
export function addOwnAddress(url?: string | null) {
  const o = url && serverOrigin(url);
  if (o) own.add(o);
}
export const isOwnAddress = (origin: string) => own.has(origin);

/** The admin panel: here for the home server and in the app, else on the server's own site. */
let site = "";
export const setSite = (url?: string | null) => void (site = (url && serverOrigin(url)) || API_ORIGIN);
export const adminLink = (hash = "") => (THROUGH_ANOTHER ? { href: `${site || API_ORIGIN}/admin${hash}`, target: "_blank", rel: "noreferrer" } : { href: `/admin${hash}` });
