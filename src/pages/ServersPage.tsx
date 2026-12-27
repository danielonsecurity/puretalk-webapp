// src/pages/ServersPage.tsx
//
// /servers: every open server of the network that wants to be found, for people
// choosing where to join. Public, no login. Server: platform/federation/network.js.

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, Users } from "lucide-react";
import { API_ORIGIN, apiRequest } from "../services/api";
import { goTo } from "../lib/servers";
import { Badge, Card } from "../ui/primitives";

type Listed = {
  name: string;
  url: string;
  title: string;
  description: string | null;
  topic: string | null;
  languages: string[];
  online: number | null;
  rooms: number | null;
  nsfw: boolean;
  here: boolean;
};

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });
export function languageName(code: string) {
  try {
    return languageNames.of(code) || code;
  } catch {
    return code;
  }
}

/** Only web addresses: they come from other servers. */
const safe = (url: string) => (/^https?:\/\//i.test(url) ? url : undefined);

export default function ServersPage() {
  const [servers, setServers] = useState<Listed[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [lang, setLang] = useState("");
  useEffect(() => {
    apiRequest("/network/directory").then(
      (d) => setServers(d.servers || []),
      () => setFailed(true),
    );
  }, []);
  const [going, setGoing] = useState("");
  const [problem, setProblem] = useState<{ name: string; text: string } | null>(null);
  const join = async (s: Listed) => {
    setGoing(s.name);
    const text = await goTo(s.here ? API_ORIGIN : s.url);
    setProblem(text ? { name: s.name, text } : null);
    setGoing("");
  };
  const langs = useMemo(() => [...new Set((servers || []).flatMap((s) => s.languages))].sort((a, b) => languageName(a).localeCompare(languageName(b))), [servers]);
  const shown = (servers || []).filter((s) => !lang || s.languages.includes(lang));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-12 space-y-6">
        <div>
          <a href="/" className="text-sm font-semibold text-indigo-600">
            ← Back
          </a>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight mt-3">Servers in the PureTalk network</h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Each one is run by different people, with its own rooms and rules. Join the one you like: they're connected, so you can still be matched with people from the others.
          </p>
        </div>
        {langs.length > 1 && (
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm">
            <option value="">All languages</option>
            {langs.map((l) => (
              <option key={l} value={l}>
                {languageName(l)}
              </option>
            ))}
          </select>
        )}
        {!servers && !failed && (
          <div className="text-sm text-slate-400 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Asking the servers…
          </div>
        )}
        {failed && <Card className="p-5 text-sm text-slate-600">The list couldn't be loaded. Try again in a minute.</Card>}
        {servers && !servers.length && <Card className="p-5 text-sm text-slate-600">No open servers to show from here.</Card>}
        <div className="grid md:grid-cols-2 gap-3">
          {shown.map((s) => (
            <Card key={s.name} className="p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold">{s.title}</span>
                {s.topic && <Badge tone="violet">{s.topic}</Badge>}
                {s.nsfw && <Badge tone="red">18+ allowed</Badge>}
                {s.here && <Badge tone="emerald">you're here</Badge>}
              </div>
              {s.title !== s.name && <div className="text-xs font-mono text-slate-400">{s.name}</div>}
              {s.description && <p className="text-sm text-slate-600">{s.description}</p>}
              <div className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" /> {s.online ?? "?"} online
                </span>
                {s.rooms != null && <span>{s.rooms} rooms</span>}
                {s.languages.length > 0 && <span>{s.languages.map(languageName).join(", ")}</span>}
              </div>
              <div className="mt-auto pt-2 flex items-center gap-4 text-sm font-semibold text-indigo-600">
                <button type="button" onClick={() => join(s)} className="flex items-center gap-1.5">
                  {going === s.name && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Use it here
                </button>
                {!s.here && (
                  <a href={safe(s.url)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-slate-500">
                    Its own site <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              {problem?.name === s.name && <p role="alert" className="text-xs text-red-600">{problem.text}</p>}
            </Card>
          ))}
        </div>
        <Card className="p-5 text-sm text-slate-600">
          <b className="text-slate-900">Run your own.</b> Your name, your rooms, your rules, and people to talk to from the first day.{" "}
          <a href="https://github.com/danielonsecurity/puretalk" target="_blank" rel="noreferrer" className="font-semibold text-indigo-600">
            See how
          </a>
        </Card>
      </div>
    </div>
  );
}
