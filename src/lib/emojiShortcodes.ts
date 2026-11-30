// src/lib/emojiShortcodes.ts
//
// :shortcode: → emoji (GitHub/Slack names like :rofl:, plus Emojibase names).
// The tables load on first use, so they don't weigh on the initial page.

export type EmojiHit = { code: string; emoji: string };

let loading: Promise<EmojiHit[]> | null = null;
const byCode = new Map<string, string>();

function toEmoji(hexcode: string): string {
  const points = hexcode.split("-").map((h) => parseInt(h, 16));
  let s = String.fromCodePoint(...points);
  // Older symbols (❤, ☀, ✔ ...) need the emoji presentation selector to render as emoji.
  if (points.length === 1 && points[0] < 0x1f000) s += "️";
  return s;
}

export function loadEmojiIndex(): Promise<EmojiHit[]> {
  if (!loading) {
    loading = Promise.all([
      import("emojibase-data/en/shortcodes/github.json"),
      import("emojibase-data/en/shortcodes/emojibase.json"),
    ]).then(([github, base]) => {
      const list: EmojiHit[] = [];
      for (const table of [github.default, base.default] as Record<string, string | string[]>[]) {
        for (const [hex, codes] of Object.entries(table)) {
          const emoji = toEmoji(hex);
          for (const code of ([] as string[]).concat(codes)) {
            if (byCode.has(code)) continue;
            byCode.set(code, emoji);
            list.push({ code, emoji });
          }
        }
      }
      return list;
    });
  }
  return loading;
}

/** Best matches for a partial shortcode: exact, then prefix, then contains. */
export function searchEmoji(index: EmojiHit[], query: string, limit = 8): EmojiHit[] {
  const q = query.toLowerCase();
  const exact: EmojiHit[] = [];
  const prefix: EmojiHit[] = [];
  const contains: EmojiHit[] = [];
  for (const hit of index) {
    if (hit.code === q) exact.push(hit);
    else if (hit.code.startsWith(q)) prefix.push(hit);
    else if (q.length >= 3 && hit.code.includes(q)) contains.push(hit);
  }
  prefix.sort((a, b) => a.code.length - b.code.length);
  const seen = new Set<string>();
  return [...exact, ...prefix, ...contains].filter((h) => !seen.has(h.emoji) && seen.add(h.emoji)).slice(0, limit);
}

/** Replaces complete :shortcodes: in text (unknown ones are left alone). */
export function replaceShortcodes(text: string): string {
  if (!byCode.size || !text.includes(":")) return text;
  return text.replace(/:([a-z0-9_+-]{2,40}):/gi, (whole, code) => byCode.get(code.toLowerCase()) || whole);
}
