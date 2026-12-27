// src/pages/ShopPage.tsx
//
// The shop: Premium (7 days for coins, once a month), monthly style, getting
// noticed, titles, and what you do from someone's card or an event (tips,
// gifts, prizes). The same catalog and purchases as Telegram (server:
// src/core/shop.js). Stars purchases aren't on the web yet: they point to the
// admin (or the Telegram bot).

import { brandName } from "../lib/brand";
import { useCallback, useEffect, useState } from "react";
import { Check, Coins, Loader2, X } from "lucide-react";
import { apiRequest } from "../services/api";
import { Badge, Button, Card, Dialog, SectionTitle, cx } from "../ui/primitives";

type Option = { id: string; label: string; preview?: string };
type Item = {
  id: string;
  title: string;
  desc?: string;
  price: number | null;
  currency: "coins" | "stars";
  state: "buy" | "owned" | "active" | "soon" | "info";
  note?: string | null;
  options?: Option[];
  action?: string;
};
type Section = { id: string; title: string; blurb?: string; items: Item[] };
type Shop = { coins: number; isPremium: boolean; sections: Section[]; contact: string | null };

export default function ShopPage({ onNotice, onAction }: { onNotice: (m: string) => void; onAction: (data: string) => void }) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [picking, setPicking] = useState<Item | null>(null);
  const [starsInfo, setStarsInfo] = useState<Item | null>(null);

  const load = useCallback(() => {
    apiRequest("/shop").then(
      (d) => (setShop(d), setError(null)),
      (e) => setError(e.message),
    );
  }, []);
  useEffect(load, [load]);

  const buy = async (item: Item, option?: string) => {
    if (item.currency === "stars") return setStarsInfo(item);
    if (item.options && !option) return setPicking(item);
    if (item.id === "premium_coins" && !confirm(`Spend ${item.price?.toLocaleString()} coins on ${item.title}?`)) return;
    setBusy(item.id + (option || ""));
    try {
      const res = await apiRequest("/shop/buy", { method: "POST", body: JSON.stringify({ item: item.id, option }) });
      onNotice(res.message);
      setPicking(null);
      load();
    } catch (e: any) {
      onNotice(e.message);
    } finally {
      setBusy(null);
    }
  };

  const priceLabel = (it: Item) => (it.price == null ? null : it.currency === "stars" ? `${it.price} ⭐` : `${it.price.toLocaleString()} 🪙`);

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-10 space-y-8">
        <div className="flex flex-wrap items-end gap-3">
          <div className="mr-auto">
            <h1 className="text-2xl font-bold text-slate-900">Shop</h1>
            <p className="text-sm text-slate-500">Look good, get noticed, and make things happen for others.</p>
          </div>
          {shop && (
            <div className="flex items-center gap-2 h-10 px-4 rounded-full bg-amber-50 text-amber-700 font-bold">
              <Coins className="w-4 h-4" /> {shop.coins.toLocaleString()}
              {shop.isPremium && <Badge tone="violet">Premium</Badge>}
            </div>
          )}
        </div>
        {error && <div className="text-sm text-red-600">{error}</div>}
        {!shop && !error && <div className="text-sm text-slate-400 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>}

        {shop?.sections.map((sec) => (
          <section key={sec.id}>
            <SectionTitle>{sec.title}</SectionTitle>
            {sec.blurb && <p className="text-sm text-slate-500 -mt-2 mb-3">{sec.blurb}</p>}
            <div className={cx("grid gap-3", sec.id === "titles" || sec.id === "coins" ? "grid-cols-2 md:grid-cols-4" : "md:grid-cols-2")}>
              {sec.items.map((it) => {
                const compact = sec.id === "titles" || sec.id === "coins";
                const price = priceLabel(it);
                return (
                  <Card key={it.id} className={cx("p-4 flex flex-col gap-2", it.state === "active" && "border-emerald-300", it.state === "owned" && "border-indigo-200")}>
                    <div className="flex items-start gap-2">
                      <div className="font-semibold text-slate-900 mr-auto">{it.title}</div>
                      {price && <span className="text-sm font-bold text-amber-700 whitespace-nowrap">{price}</span>}
                    </div>
                    {!compact && it.desc && <p className="text-sm text-slate-600">{it.desc}</p>}
                    {it.note && <p className={cx("text-xs", it.state === "soon" ? "text-slate-500" : "text-emerald-700")}>{it.note}</p>}
                    <div className="mt-auto pt-1">
                      {it.state === "info" ? (
                        it.action ? (
                          <Button size="sm" variant="soft" onClick={() => onAction(it.action!)}>
                            Open
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">From someone's profile</span>
                        )
                      ) : it.state === "soon" ? (
                        <Button size="sm" variant="secondary" disabled>
                          Not yet
                        </Button>
                      ) : it.state === "owned" ? (
                        <Button size="sm" variant="secondary" loading={busy === it.id} onClick={() => buy(it)} icon={<Check className="w-4 h-4" />}>
                          {it.note ? "Wearing" : "Wear it"}
                        </Button>
                      ) : (
                        <Button size="sm" variant={it.currency === "stars" ? "secondary" : "primary"} loading={busy === it.id} onClick={() => buy(it)}>
                          {it.state === "active" ? "Add more" : it.options ? "Choose" : "Buy"}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Dialog open={!!picking} onClose={() => setPicking(null)} title={picking?.title}>
        {picking && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              {picking.desc} {priceLabel(picking)} for 30 days.
            </p>
            <div className={cx("grid gap-2", picking.options?.[0]?.preview ? "grid-cols-1" : "grid-cols-4")}>
              {picking.options?.map((o) => (
                <button
                  key={o.id}
                  disabled={!!busy}
                  onClick={() => buy(picking, o.id)}
                  className={cx("rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition text-left", o.preview ? "px-3 py-2.5 text-sm" : "py-3 text-2xl text-center")}
                >
                  {busy === picking.id + o.id ? <Loader2 className="w-4 h-4 animate-spin inline" /> : o.preview || o.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={!!starsInfo} onClose={() => setStarsInfo(null)} title="Buying with money">
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            Paying with money isn't on the website yet. To get <b>{starsInfo?.title}</b>, contact the admin
            {shop?.contact ? (
              <>
                {" "}
                at <b>{shop.contact}</b>
              </>
            ) : (
              " (Help → contact the team)"
            )}
            , or buy it with Telegram Stars in the {brandName()} Telegram bot.
          </p>
          <p>Premium for coins is right here though: 7 days for 5,000 🪙, once a month.</p>
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setStarsInfo(null)} icon={<X className="w-4 h-4" />}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
