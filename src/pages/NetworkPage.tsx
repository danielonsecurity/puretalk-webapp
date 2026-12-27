// src/pages/NetworkPage.tsx
//
// Other PureTalk servers: PureTalk is a network of servers run by different
// people. Visiting one puts you in its rooms, matching and games as yourself;
// the banner at the top brings you back. Server: platform/federation.

import { useEffect, useState } from "react";
import { Globe2, Loader2, Users } from "lucide-react";
import { apiRequest } from "../services/api";
import { Badge, Button, Card } from "../ui/primitives";

type Server = { name: string; title: string; topic: string | null; url: string; online: number | null; rooms: number | null; description: string | null; nsfw: boolean; main: boolean };
type Directory = { canVisit: boolean; here: string; visiting: string | null; servers: Server[] };

export function useServers() {
  const [data, setData] = useState<Directory | null>(null);
  useEffect(() => {
    apiRequest("/network/servers").then(setData, () => setData({ canVisit: false, here: "", visiting: null, servers: [] }));
  }, []);
  return data;
}

export default function NetworkPage({
  onVisit,
  onHome,
  visiting,
  home,
}: {
  onVisit: (name: string) => void;
  onHome: () => void;
  visiting: string | null;
  home: string | null;
}) {
  const data = useServers();
  const here = home || data?.here || "your server";
  const away = visiting || data?.visiting || null;
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Globe2 className="w-6 h-6 text-indigo-600" /> Other PureTalk servers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            PureTalk is a network of servers run by different people. Visit one to meet its people, join its rooms and play its games, as yourself: your profile comes with you, and the
            banner at the top brings you back{data?.here ? <> to <b>{data.here}</b></> : null}.
          </p>
        </div>
        {away && (
          <Card className="p-4 flex flex-wrap items-center gap-3 border-indigo-300 bg-indigo-50/60">
            <div className="mr-auto text-sm text-slate-700">
              🌐 You're visiting <b>{away}</b>. Your home server is <b>{here}</b>.
            </div>
            <Button variant="primary" onClick={onHome}>
              🏠 Back to {here}
            </Button>
          </Card>
        )}
        {!data && (
          <div className="text-sm text-slate-400 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Asking the other servers…
          </div>
        )}
        {data && !data.canVisit && <Card className="p-5 text-sm text-slate-600">Visiting other servers isn't available on this server.</Card>}
        {data?.canVisit && !data.servers.length && (
          <Card className="p-5 text-sm text-slate-600">This server isn't connected to any other server yet. Its admin can join the PureTalk network under Setup → Network.</Card>
        )}
        <div className="grid md:grid-cols-2 gap-3">
          {data && (
            <Card className="p-4 flex flex-col gap-2 border-indigo-200">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-900">{here}</span>
                <Badge tone="indigo">your home</Badge>
                {!away && <Badge tone="emerald">you're here</Badge>}
              </div>
              <p className="text-sm text-slate-600">Where your account lives. You come back here whenever you leave another server.</p>
              <div className="mt-auto pt-1">
                {away ? (
                  <Button size="sm" variant="primary" onClick={onHome}>
                    🏠 Go back
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" disabled>
                    You're here
                  </Button>
                )}
              </div>
            </Card>
          )}
          {data?.servers.map((s) => (
            <Card key={s.name} className="p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-900">{s.title || s.name}</span>
                {s.topic && <Badge tone="violet">{s.topic}</Badge>}
                {s.main && <Badge tone="indigo">main</Badge>}
                {s.nsfw && <Badge tone="red">18+ allowed</Badge>}
                {away === s.name && <Badge tone="emerald">you're here</Badge>}
              </div>
              {s.title && s.title !== s.name && <div className="text-xs font-mono text-slate-400">{s.name}</div>}
              {s.description && <p className="text-sm text-slate-600">{s.description}</p>}
              <div className="text-xs text-slate-500 flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" /> {s.online ?? "?"} online
                </span>
                {s.rooms != null && <span>{s.rooms} rooms</span>}
              </div>
              <div className="mt-auto pt-1">
                <Button size="sm" variant="primary" disabled={away === s.name} onClick={() => onVisit(s.name)}>
                  {away === s.name ? "You're here" : "Visit"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
