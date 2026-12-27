// Setup → Brand: this server's own name, logo, colour and welcome text.
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { API_ORIGIN } from "../services/api";
import { languageName } from "../pages/ServersPage";
import { shades } from "../lib/brand";
import { admin } from "./api";

export type BrandSettings = {
  name: string | null;
  tagline: string | null;
  welcome: string | null;
  color: string | null;
  topic: string | null;
  languages: string[];
  logo: string | null;
};

const COLORS = ["#4f46e5", "#0f766e", "#be123c", "#b45309", "#7c3aed", "#0369a1", "#15803d", "#334155"];
const LANGUAGES = ["en", "de", "es", "fr", "it", "pt", "nl", "pl", "ro", "ru", "uk", "tr", "ar", "fa", "hi", "id", "ja", "ko", "zh"];

/** The picture as a PNG of at most 256 px: small, and without what a photo carries along (place, camera). */
async function toLogo(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 256 / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(img.width * scale)), height: Math.max(1, Math.round(img.height * scale)) });
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

export function LanguagePicker({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="mt-4">
      <div className="text-sm text-slate-600 mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {[...new Set([...LANGUAGES, ...value])].map((l) => {
          const on = value.includes(l);
          return (
            <button
              key={l}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((x) => x !== l) : [...value, l].slice(0, 10))}
              className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${on ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
            >
              {languageName(l)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function BrandStep({ brand, setBrand, notify }: { brand: BrandSettings; setBrand: (b: BrandSettings) => void; notify: (t: string) => void }) {
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<BrandSettings>) => setBrand({ ...brand, ...patch });
  const color = brand.color && /^#[0-9a-f]{6}$/i.test(brand.color) ? brand.color : COLORS[0];

  const logo = async (method: "POST" | "DELETE", picked?: File) => {
    setBusy(true);
    try {
      const v = await admin<{ brand: BrandSettings }>(method, "/setup/logo", picked && { data: await toLogo(picked) });
      set({ logo: v.brand.logo });
    } catch (e: any) {
      notify(e?.name === "InvalidStateError" ? "That file isn't a picture this browser can read." : e.message);
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full px-3 py-2 rounded-lg border border-slate-200 text-sm";
  const field = (label: string, hint: string, child: React.ReactNode) => (
    <label className="block">
      <span className="block text-sm font-semibold">{label}</span>
      <span className="block text-xs text-slate-500 mb-1.5">{hint}</span>
      {child}
    </label>
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-semibold mb-1">Make it yours</h2>
        <p className="text-sm text-slate-500">Used on the web, in your Telegram bot, in emails, and in the list of servers. Everything is optional.</p>
      </div>
      {field("Name", "What your community is called.", <input className={input} maxLength={40} value={brand.name || ""} placeholder="PureTalk" onChange={(e) => set({ name: e.target.value })} />)}
      {field("In one line", "Shown under the name.", <input className={input} maxLength={120} value={brand.tagline || ""} placeholder="Where night owls talk" onChange={(e) => set({ tagline: e.target.value })} />)}
      <div>
        <div className="text-sm font-semibold mb-1.5">Logo</div>
        <div className="flex items-center gap-3">
          {brand.logo ? (
            <img src={API_ORIGIN + brand.logo} alt="" className="w-14 h-14 rounded-2xl object-contain border border-slate-200" />
          ) : (
            <div style={{ background: `rgb(${shades(color)[600].join(" ")})` }} className="w-14 h-14 rounded-2xl text-snow text-2xl font-extrabold flex items-center justify-center">
              {[...(brand.name || "PureTalk")][0]?.toUpperCase()}
            </div>
          )}
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && logo("POST", e.target.files[0]).finally(() => file.current && (file.current.value = ""))} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} {brand.logo ? "Change" : "Upload"}
          </button>
          {brand.logo && (
            <button type="button" disabled={busy} onClick={() => logo("DELETE")} aria-label="Remove the logo" className="p-2 text-slate-400 hover:text-red-600">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <div>
        <div className="text-sm font-semibold mb-1.5">Colour</div>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => set({ color: c === COLORS[0] ? null : c })} style={{ background: c }} className={`w-8 h-8 rounded-full border-2 ${color === c ? "border-slate-900" : "border-transparent"}`} />
          ))}
          <input type="color" aria-label="Another colour" value={color} onChange={(e) => set({ color: e.target.value })} className="w-10 h-8 rounded border border-slate-200 bg-white" />
          <span style={{ background: `rgb(${shades(color)[600].join(" ")})` }} className="ml-2 px-3 py-1.5 rounded-lg text-snow text-sm font-semibold">
            Buttons look like this
          </span>
        </div>
      </div>
      {field("Welcome text", "What newcomers read first, on the web and in the bot.", <textarea className={input} rows={3} maxLength={600} value={brand.welcome || ""} onChange={(e) => set({ welcome: e.target.value })} />)}
      {field("Topic", "Helps people find you in the list of servers.", <input className={input} maxLength={40} value={brand.topic || ""} placeholder="Books, gaming, my city…" onChange={(e) => set({ topic: e.target.value })} />)}
      <LanguagePicker label="Languages spoken here" value={brand.languages} onChange={(languages) => set({ languages })} />
    </div>
  );
}
