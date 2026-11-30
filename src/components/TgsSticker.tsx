// src/components/TgsSticker.tsx
//
// Renders Telegram animated stickers (.tgs = gzipped Lottie JSON) from a URL.
// Falls back to the static thumbnail, then to the sticker's emoji.

import { useEffect, useRef, useState } from "react";
import lottie from "lottie-web";
import { gunzipSync } from "fflate";

interface TgsStickerProps {
  url: string;
  thumbUrl?: string;
  emoji?: string;
  className?: string;
}

export default function TgsSticker({ url, thumbUrl, emoji, className }: TgsStickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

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
      } catch (e) {
        console.error("[TGS-RENDER-ERROR]", e);
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [url]);

  if (error) {
    if (thumbUrl) return <img src={thumbUrl} alt={emoji || "sticker"} className={className || "w-32 h-32 object-contain"} />;
    return <span className="text-5xl select-none">{emoji || "🙂"}</span>;
  }

  return <div ref={containerRef} className={className || "w-32 h-32 flex items-center justify-center"} />;
}
