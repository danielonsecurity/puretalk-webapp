// src/lib/telegramHtml.tsx
//
// Renders the Telegram HTML subset (what the bot sends) as React elements.
// Allow-list based: unknown tags are unwrapped to their text, attributes are
// dropped except a vetted href. Nothing is ever passed to innerHTML.

import { API_ORIGIN, isOwnAddress } from "./server";
import React, { useState } from "react";

const TAGS: Record<string, string> = {
  b: "strong",
  strong: "strong",
  i: "em",
  em: "em",
  u: "u",
  ins: "u",
  s: "s",
  strike: "s",
  del: "s",
  code: "code",
  pre: "pre",
  blockquote: "blockquote",
};

const SAFE_HREF = /^(https?:|tg:|mailto:)/i;

function Spoiler({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState(false);
  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setShown(true);
      }}
      className={
        shown
          ? "bg-slate-200/40 rounded px-0.5"
          : "bg-slate-400 text-transparent rounded px-0.5 cursor-pointer select-none"
      }
      title={shown ? undefined : "Tap to reveal"}
    >
      {children}
    </span>
  );
}

export interface RenderOptions {
  /** Called for t.me/<bot>?start=<payload> links so they run in-app. */
  onDeepLink?: (payload: string) => void;
  botUsername?: string | null;
}

export function parseDeepLink(href: string, botUsername?: string | null): string | null {
  try {
    const u = new URL(href, API_ORIGIN || location.origin);
    // PureTalk's own share links: <web app>/start/<payload>
    const own = /^\/start\/(.+)$/.exec(u.pathname);
    if (own && (isOwnAddress(u.origin) || /(^|\.)puretalk\.chat$/.test(u.hostname))) return decodeURIComponent(own[1]);
    if (u.host !== "t.me" && u.host !== "telegram.me") return null;
    const name = u.pathname.replace(/^\//, "");
    if (botUsername && name.toLowerCase() !== botUsername.toLowerCase()) return null;
    const start = u.searchParams.get("start");
    return start !== null ? start : name ? "" : null;
  } catch {
    return null;
  }
}

function renderNode(node: Node, key: number, opts: RenderOptions): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((c, i) => renderNode(c, i, opts));

  if (tag === "br") return <br key={key} />;
  if (tag === "tg-spoiler" || (tag === "span" && el.classList.contains("tg-spoiler"))) {
    return <Spoiler key={key}>{children}</Spoiler>;
  }
  if (tag === "a") {
    const href = el.getAttribute("href") || "";
    if (!SAFE_HREF.test(href)) return <React.Fragment key={key}>{children}</React.Fragment>;
    const payload = opts.onDeepLink ? parseDeepLink(href, opts.botUsername) : null;
    if (payload !== null && opts.onDeepLink) {
      return (
        <a
          key={key}
          href={href}
          onClick={(e) => {
            e.preventDefault();
            opts.onDeepLink!(payload);
          }}
          className="underline font-semibold"
        >
          {children}
        </a>
      );
    }
    return (
      <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow" className="underline">
        {children}
      </a>
    );
  }
  const mapped = TAGS[tag];
  if (mapped === "code") {
    return (
      <code key={key} className="font-mono text-[0.92em] bg-black/5 rounded px-1">
        {children}
      </code>
    );
  }
  if (mapped === "pre") {
    return (
      <pre key={key} className="font-mono text-xs bg-black/5 rounded p-2 overflow-x-auto whitespace-pre-wrap">
        {children}
      </pre>
    );
  }
  if (mapped === "blockquote") {
    return (
      <blockquote key={key} className="border-l-2 border-current/30 pl-2 opacity-90">
        {children}
      </blockquote>
    );
  }
  if (mapped) return React.createElement(mapped, { key }, children);
  return <React.Fragment key={key}>{children}</React.Fragment>;
}

/** Removes the first `n` characters of visible text (used to drop "Name: " relay prefixes). */
function stripLeadingText(root: Node, n: number) {
  let remaining = n;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (remaining > 0 && walker.nextNode()) {
    const t = walker.currentNode as Text;
    const len = t.data.length;
    if (len <= remaining) {
      remaining -= len;
      t.data = "";
    } else {
      t.data = t.data.slice(remaining);
      remaining = 0;
    }
  }
}

export function TelegramHtml({
  html,
  stripPrefix,
  ...opts
}: { html: string; stripPrefix?: string } & RenderOptions) {
  const doc = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
  const body = doc.body;
  if (stripPrefix && (body.textContent || "").startsWith(stripPrefix)) {
    stripLeadingText(body, stripPrefix.length);
  }
  return <>{Array.from(body.childNodes).map((n, i) => renderNode(n, i, opts))}</>;
}
