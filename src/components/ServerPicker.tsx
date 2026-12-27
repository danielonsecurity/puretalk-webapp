// src/components/ServerPicker.tsx: which server this app uses, as a drop-down menu.
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Plus, Server } from "lucide-react";
import { API_ORIGIN, hasSession, HOME } from "../lib/server";
import { goTo, listServers, type Choice } from "../lib/servers";
import { getInstanceConfig } from "../lib/instance";
import { cx } from "../ui/primitives";

const hereHost = new URL(API_ORIGIN || location.origin).host;

export default function ServerPicker({ busy, className }: { /** In a chat or searching: ask first. */ busy?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(hereHost);
  const [servers, setServers] = useState<Choice[] | null>(null);
  const [address, setAddress] = useState("");
  const [going, setGoing] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getInstanceConfig().then((c) => c.name && setName(String(c.name).slice(0, 100)));
  }, []);
  useEffect(() => {
    if (!open) return;
    if (!servers) listServers().then(setServers);
    const away = (e: Event) => box.current?.contains(e.target as Node) || setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const go = async (to: string) => {
    if (busy && !confirm("Switch servers? You'll leave the chat or search you're in.")) return;
    setGoing(to);
    setError("");
    setError(await goTo(to));
    setGoing("");
  };

  return (
    <div ref={box} className={cx("relative text-left", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3.5 h-11 rounded-xl border border-slate-200 bg-white hover:border-slate-300 text-sm text-slate-800"
      >
        <Server className="w-4 h-4 text-slate-400 flex-shrink-0" />
        <span className="text-slate-500">Server</span>
        <span className="font-semibold truncate mr-auto">{name}</span>
        <ChevronDown className={cx("w-4 h-4 text-slate-400 flex-shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-lift overflow-hidden">
          <div className="max-h-64 overflow-y-auto py-1">
            {!servers && (
              <div className="px-4 py-3 text-sm text-slate-400 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Looking for servers…
              </div>
            )}
            {servers?.map((s) => {
              const here = s.origin === API_ORIGIN;
              return (
                <button
                  key={s.name}
                  type="button"
                  disabled={!!going}
                  aria-current={here || undefined}
                  onClick={() => (here ? setOpen(false) : go(s.origin))}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 disabled:opacity-60"
                >
                  <span className="min-w-0 mr-auto">
                    <span className="block text-sm font-semibold text-slate-800 truncate">{s.name}</span>
                    <span className="block text-xs text-slate-500 truncate">
                      {[s.title !== s.name && s.title !== "PureTalk" && s.title, s.topic, s.online != null && `${s.online} online`, s.nsfw && "18+ allowed", s.origin === HOME && "default", hasSession(s.origin) && "signed in"].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {going === s.origin && going !== "" ? <Loader2 className="w-4 h-4 animate-spin text-slate-400" /> : here && <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
          <form
            className="border-t border-slate-100 p-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (address.trim()) go(address.trim());
            }}
          >
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              aria-label="Another server's address or invite link"
              placeholder="Another address, or an invite link"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-indigo-400"
            />
            <button type="submit" disabled={!address.trim() || !!going} aria-label="Go to this server" className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center disabled:opacity-40">
              {going && going === address.trim() ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </button>
          </form>
          {error && (
            <p role="alert" className="px-4 pb-3 text-xs text-red-600">
              {error}
            </p>
          )}
          <p className="px-4 pb-3 text-xs text-slate-500">You have a separate account on each server.</p>
        </div>
      )}
    </div>
  );
}
