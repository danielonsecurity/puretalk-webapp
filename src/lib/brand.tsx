// src/lib/brand.tsx
//
// How this server presents itself: name, logo, colour (its admin sets them under
// Setup → Brand; server: src/config/brand.js). Kept in localStorage, so the next
// visit starts with the right look. brandName() is for text, <BrandLogo> for the logo.

import { addOwnAddress, mediaUrl, serverKey, setSite } from "./server";
import { getInstanceConfig } from "./instance";

export type Brand = {
  name: string;
  tagline: string | null;
  welcome: string | null;
  color: string | null;
  topic: string | null;
  languages: string[];
  logo: string | null;
  custom: boolean;
};

const KEY = serverKey("puretalk_brand");
const PLAIN: Brand = { name: "PureTalk", tagline: null, welcome: null, color: null, topic: null, languages: [], logo: null, custom: false };
let current: Brand = PLAIN;
let network = true;
let rerender = () => {};

export const brand = () => current;
export const brandName = () => current.name;
export const inNetwork = () => network;
/** The logo's address, or null: no logo of its own. */
export const brandLogo = () => (current.logo ? mediaUrl(current.logo) : current.custom ? null : "/logo.svg");

// --- colour: the server's accent in place of indigo, for light and dark -------------------

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, w: number) => a.map((v, i) => Math.round(v * (1 - w) + b[i] * w)) as RGB;
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];
const DARK_BG: RGB = [12, 13, 17]; // as in scripts/make-theme.cjs

function luminance(c: RGB) {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Shades 50-950 around `hex` (as 600), dark enough for white text on it. */
export function shades(hex: string): Record<number, RGB> {
  let base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
  while (1.05 / (luminance(base) + 0.05) < 4.5) base = mix(base, BLACK, 0.06);
  const light: [number, number][] = [[50, 0.93], [100, 0.86], [200, 0.72], [300, 0.52], [400, 0.3], [500, 0.13]];
  const dark: [number, number][] = [[700, 0.16], [800, 0.32], [900, 0.45], [950, 0.64]];
  return Object.fromEntries([...light.map(([s, w]) => [s, mix(base, WHITE, w)]), [600, base], ...dark.map(([s, w]) => [s, mix(base, BLACK, w)])]);
}

function colorCss(hex: string) {
  const c = shades(hex);
  const steps = Object.keys(c).map(Number);
  const line = (name: string, v: RGB) => `--c-${name}:${v.join(" ")};`;
  const tint: Record<number, number> = { 50: 0.72, 100: 0.6, 200: 0.42, 300: 0.15 };
  const mirror = (s: number) => (s === 50 ? 950 : s === 950 ? 50 : 1000 - s);
  const own = [400, 500, 600, 700].map((s) => line(`brand-${s}`, c[s])).join("") + line("brand-violet", c[400]);
  return `:root{${steps.map((s) => line(`indigo-${s}`, c[s])).join("")}${own}}.dark{${steps.map((s) => line(`indigo-${s}`, mix(c[mirror(s)], DARK_BG, tint[s] || 0))).join("")}}`;
}

function apply(b: Brand) {
  current = { ...PLAIN, ...b };
  document.title = current.name;
  let style = document.getElementById("brand-color");
  if (!style) document.head.appendChild((style = Object.assign(document.createElement("style"), { id: "brand-color" })));
  style.textContent = current.color && /^#[0-9a-f]{6}$/i.test(current.color) ? colorCss(current.color) : "";
  let icon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (current.logo) {
    if (!icon) document.head.appendChild((icon = Object.assign(document.createElement("link"), { rel: "icon" })));
    icon.removeAttribute("type");
    icon.href = brandLogo()!;
  }
}

/** After the admin changes it. */
export function setBrand(b: Brand) {
  apply(b);
  localStorage.setItem(KEY, JSON.stringify(b));
  rerender();
}

/** Calls `render` with the brand known: at once from last time, and again if it changed. */
export async function startWithBrand(render: () => void) {
  rerender = render;
  let known: string | null = null;
  try {
    known = localStorage.getItem(KEY);
    if (known) apply(JSON.parse(known));
  } catch {}
  if (known) render();
  const loading = getInstanceConfig().then((c) => {
    addOwnAddress(c.webapp_url);
    setSite(c.webapp_url);
    if (c.network !== undefined) network = c.network;
    if (c.brand) setBrand(c.brand);
    else render();
  });
  if (known) return;
  // First visit: wait a moment for it rather than showing another name first.
  await Promise.race([loading, new Promise((r) => setTimeout(r, 1200))]);
  render();
}

/** Every page links to the network it is part of. */
export function NetworkLink({ className }: { className?: string }) {
  if (!network)
    return current.custom ? (
      <a href="https://puretalk.chat" target="_blank" rel="noreferrer" className={className}>
        Made with PureTalk
      </a>
    ) : null;
  return (
    <a href="/servers" className={className}>
      🌐 {current.custom ? "Part of the PureTalk network" : "All servers"}
    </a>
  );
}

/** The logo; a server with its own name but no logo gets its initial. */
export function BrandLogo({ className, letter = "w-20 h-20 text-4xl rounded-3xl" }: { className: string; letter?: string }) {
  const src = brandLogo();
  if (src) return <img src={src} alt={current.name} className={className} />;
  return (
    <div aria-hidden className={`${letter} mx-auto bg-gradient-to-br from-brand-500 to-brand-violet text-snow font-extrabold flex items-center justify-center`}>
      {[...current.name][0]?.toUpperCase()}
    </div>
  );
}
