// src/components/TgsSticker.tsx
//
// Renders Telegram animated stickers (.tgs = gzipped Lottie JSON) from a URL.
// If it can't, onFailed says so and the chat shows the thumbnail or emoji, with a way to try again.

import { useEffect, useRef } from "react";
// The light build: the full one runs "expressions" from the sticker with eval(), so a sticker
// from anyone could run code here and take the login.
import lottie from "lottie-web/build/player/lottie_light_canvas";
import { gunzipSync } from "fflate";

interface TgsStickerProps {
  url: string;
  onLoaded?: () => void;
  onFailed?: () => void;
  className?: string;
}

export default function TgsSticker({ url, onLoaded, onFailed, className }: TgsStickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !url) return;
    let anim: ReturnType<typeof lottie.loadAnimation> | null = null;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        // Some proxies transparently gunzip; accept plain JSON too.
        const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
        const json = JSON.parse(new TextDecoder().decode(isGzip ? gunzipSync(bytes) : bytes));
        if (cancelled || !containerRef.current) return;
        anim = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "canvas",
          loop: true,
          autoplay: true,
          animationData: json,
        });
        onLoaded?.();
      } catch (e) {
        console.error("[TGS-RENDER-ERROR]", e);
        if (!cancelled) onFailed?.();
      }
    })();

    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [url]);

  return <div ref={containerRef} className={className || "w-32 h-32 flex items-center justify-center"} />;
}
