// src/components/EmojiGifPicker.tsx
import { apiRequest } from "../services/api";
import { useState, useEffect, useRef } from "react";
import { Smile, Film, Search, Loader2, RotateCw } from "lucide-react";
import { useRetry } from "../hooks/useRetry";

interface EmojiGifPickerProps {
  onSelectEmoji: (emoji: string) => void;
  onSelectGif: (gifUrl: string) => void;
}

// Lightweight, categorized list of popular emojis (No heavy packages required)
const EMOJIS = {
  smileys: [
    "😀",
    "😃",
    "😄",
    "😁",
    "😆",
    "😅",
    "😂",
    "🤣",
    "😊",
    "😇",
    "🙂",
    "🙃",
    "😉",
    "😌",
    "😍",
    "🥰",
    "😘",
    "😗",
    "😙",
    "😚",
    "😋",
    "😛",
    "😝",
    "😜",
    "🤪",
    "🤨",
    "🧐",
    "🤓",
    "😎",
    "🥸",
    "🤩",
    "🥳",
    "😏",
    "😒",
    "😞",
    "😔",
    "😟",
    "😕",
    "🙁",
    "☹️",
    "😣",
    "😖",
    "😫",
    "😩",
    "🥺",
    "😢",
    "😭",
    "😤",
    "😠",
    "😡",
    "🤬",
    "🤯",
    "😳",
    "🥵",
    "🥶",
    "😱",
    "😨",
    "😰",
    "😥",
    "😓",
    "🤫",
    "🫠",
  ],
  gestures: [
    "👍",
    "👎",
    "✊",
    "👊",
    "🤛",
    "🤜",
    "🤝",
    "🙌",
    "👐",
    "🤲",
    "👏",
    "🙏",
    "✍️",
    "💅",
    "🤳",
    "💪",
    "🦾",
    "🖕",
    "🖕",
    "✍️",
    "🤳",
    "✌️",
    "🤞",
    "🤟",
    "🤘",
    "🤙",
    "👈",
    "👉",
    "👆",
    "🖕",
    "👇",
    "☝️",
  ],
  hearts: [
    "❤️",
    "🧡",
    "💛",
    "💚",
    "💙",
    "💜",
    "🖤",
    "🤍",
    "🤎",
    "💔",
    "❤️‍🔥",
    "❤️‍🩹",
    "❣️",
    "💕",
    "💞",
    "💓",
    "💗",
    "💖",
    "💘",
    "💝",
    "💟",
  ],
  misc: [
    "🔥",
    "✨",
    "🌟",
    "⭐",
    "🌈",
    "⚡",
    "💥",
    "🎈",
    "🎉",
    "🎊",
    "🎨",
    "🎭",
    "🎮",
    "🎰",
    "🚀",
    "🛸",
    "🌹",
    "🌸",
    "🍕",
    "🍔",
    "🍻",
    "🥂",
    "🥃",
  ],
};

/** A GIF in the grid. If it didn't load, a tap loads it again instead of sending it unseen. */
function Preview({ url, title }: { url: string; title: string }) {
  const load = useRetry(url);
  if (load.failed)
    return (
      <span
        title="Couldn't load. Tap to try again."
        onClick={(e) => {
          e.stopPropagation();
          load.again();
        }}
        className="w-full h-full flex items-center justify-center text-slate-400"
      >
        <RotateCw className={`w-5 h-5 ${load.retrying ? "animate-spin" : ""}`} aria-label="Try again" />
      </span>
    );
  return <img key={load.attempt} src={url} alt={title} onLoad={load.onLoaded} onError={load.onFailed} className="w-full h-full object-cover" />;
}

export default function EmojiGifPicker({
  onSelectEmoji,
  onSelectGif,
}: EmojiGifPickerProps) {
  const [activeTab, setActiveTab] = useState<"emoji" | "gif">("emoji");
  const [gifQuery, setGifQuery] = useState("");
  const [gifs, setGifs] = useState<any[]>([]);
  const [loadingGifs, setLoadingGifs] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [gifNotice, setGifNotice] = useState<string | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchTry, setSearchTry] = useState(0);

  const pickerRef = useRef<HTMLDivElement>(null);
  // Search goes through the server (/api/gifs: its Giphy key, set by the admin).
  // A key built into this web app (VITE_GIPHY_API_KEY) is the fallback.
  const builtInKey = import.meta.env.VITE_GIPHY_API_KEY as string | undefined;

  // Close picker when clicking outside of it
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch GIPHY content
  useEffect(() => {
    if (!isOpen || activeTab !== "gif") return;

    let debounceTimeout: any;

    const fetchGifs = async () => {
      setLoadingGifs(true);
      setGifNotice(null);
      setSearchFailed(false);
      const q = gifQuery.trim();
      try {
        const res = await apiRequest(`/gifs?q=${encodeURIComponent(q)}`).catch((e: any) => ({ error: e?.message || "failed" }));
        if (res?.gifs) {
          setGifs(res.gifs);
        } else if (builtInKey) {
          const endpoint = q
            ? `https://api.giphy.com/v1/gifs/search?api_key=${builtInKey}&q=${encodeURIComponent(q)}&limit=18&rating=g`
            : `https://api.giphy.com/v1/gifs/trending?api_key=${builtInKey}&limit=18&rating=g`;
          const data = await (await fetch(endpoint)).json();
          setGifs(
            (data?.data || []).map((g: any) => ({ id: g.id, url: g.images?.fixed_width_downsampled?.url || g.images?.original?.url, preview: g.images?.fixed_width_small?.url, title: g.title })),
          );
        } else {
          setGifs([]);
          setSearchFailed(!!res?.error);
          setGifNotice(res?.error || "GIFs aren't set up on this server yet.");
        }
      } catch (err) {
        console.error("GIF search failed:", err);
        setGifs([]);
        setSearchFailed(true);
        setGifNotice("Couldn't reach the GIF search.");
      } finally {
        setLoadingGifs(false);
      }
    };

    if (gifQuery.trim()) {
      // Debounce API calls as the user types
      debounceTimeout = setTimeout(fetchGifs, 400);
    } else {
      fetchGifs();
    }

    return () => clearTimeout(debounceTimeout);
  }, [gifQuery, activeTab, isOpen, builtInKey, searchTry]);

  return (
    <div ref={pickerRef} className="relative inline-block">
      {/* Trigger Button (Smiley Face) */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-xl transition-all ${
          isOpen
            ? "text-indigo-500 bg-indigo-50"
            : "text-slate-400 hover:text-slate-650 hover:bg-slate-100"
        }`}
        title="Emojis & GIFs"
      >
        <Smile className="w-5 h-5" />
      </button>

      {/* Picker Drawer */}
      {isOpen && (
        <div className="absolute bottom-12 right-0 md:right-auto md:left-0 z-50 bg-white border border-slate-200 w-[300px] h-[350px] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-scale-in">
          {/* Header Tab Bar */}
          <div className="flex border-b border-slate-100 bg-slate-50/50 p-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("emoji")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "emoji"
                  ? "bg-white text-indigo-500 shadow-sm border border-slate-150"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              <span>Emojis</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gif")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "gif"
                  ? "bg-white text-indigo-500 shadow-sm border border-slate-150"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>GIFs</span>
            </button>
          </div>

          {/* EMOJI DRAWER VIEW */}
          {activeTab === "emoji" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {Object.entries(EMOJIS).map(([category, list]) => (
                <div key={category} className="space-y-1.5">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {category}
                  </h4>
                  <div className="grid grid-cols-8 gap-1.5">
                    {list.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onSelectEmoji(emoji)}
                        className="text-xl p-1 hover:bg-slate-50 active:scale-90 rounded-lg transition-transform text-center"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* GIPHY DRAWER VIEW */}
          {activeTab === "gif" && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Search Bar */}
              <div className="p-3 border-b border-slate-100 bg-white relative shrink-0">
                <Search className="absolute left-6 top-5.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search GIPHY..."
                  value={gifQuery}
                  onChange={(e) => setGifQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800"
                />
              </div>

              {/* GIFs Grid */}
              <div className="flex-1 overflow-y-auto p-3">
                {loadingGifs && gifs.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {gifs.map((gif) => (
                      <button
                        key={gif.id}
                        type="button"
                        onClick={() => {
                          // Pass GIPHY's high-speed CDN rendering URL
                          onSelectGif(gif.url);
                          setIsOpen(false);
                        }}
                        className="relative aspect-square bg-slate-100 rounded-xl overflow-hidden hover:opacity-90 active:scale-95 transition-all"
                      >
                        <Preview url={gif.preview || gif.url} title={gif.title} />
                      </button>
                    ))}
                  </div>
                )}
                {!loadingGifs && gifs.length === 0 && (
                  <div className="text-center text-xs text-slate-400 py-8 px-4">
                    {gifNotice || "No GIFs found."}
                    {searchFailed && (
                      <button type="button" onClick={() => setSearchTry((n) => n + 1)} className="block mx-auto mt-2 font-semibold text-indigo-600">
                        Try again
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
