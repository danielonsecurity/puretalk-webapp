// src/lib/native.ts
//
// What the Android app does itself (android/…/WebBridge.java) and a browser does in its own way:
// notifications, opening links outside, staying connected in the background.

import { API_ORIGIN, IS_APP, webLink } from "./server";

type Bridge = {
  notify(title: string, body: string): void;
  openUrl(url: string): void;
  setTheme(dark: boolean): void;
  /** "on", "off" or "blocked" (notifications aren't allowed in Android's settings). */
  background(): string;
  setBackground(on: boolean): void;
  /** Logged in on this server; "" when logged out. Without a login it doesn't stay connected. */
  session(server: string): void;
};
const bridge = IS_APP ? (window as unknown as { PureTalkAndroid?: Bridge }).PureTalkAndroid : undefined;

/** Opens an address from a server in a new tab (the app: in the browser or the app it belongs to). */
export function openLink(url: unknown) {
  const link = webLink(url);
  if (!link) return;
  if (bridge) bridge.openUrl(link);
  else window.open(link, "_blank", "noopener");
}

export const nativeTheme = (dark: boolean) => bridge?.setTheme(dark);

export const nativeSession = (loggedIn: boolean) => bridge?.session(loggedIn ? API_ORIGIN.replace(/^https?:\/\//, "") : "");

/** Android's back button. The page answers whether there was something to go back from; if not, the app goes to the background. */
export function onBack(goBack: () => boolean) {
  if (!bridge) return;
  // Dialogs and menus close on Escape, and say so.
  (window as any).puretalkBack = () => !document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })) || goBack();
}

/** A new message while the app isn't in front. */
export function notifyMessage(title: string, body: string, icon: string | null) {
  if (!document.hidden && document.hasFocus()) return;
  if (bridge) return bridge.notify(title, body);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const n = new Notification(title, { body, icon: icon || undefined, tag: "puretalk" });
  n.onclick = () => {
    window.focus();
    n.close();
  };
}

export type NotifyState = "on" | "off" | "blocked";
export function notifyState(): NotifyState {
  if (bridge) return bridge.background() as NotifyState;
  if (IS_APP || typeof Notification === "undefined") return "blocked";
  return Notification.permission === "granted" ? "on" : Notification.permission === "denied" ? "blocked" : "off";
}

/** Asks for permission where that's needed. In the app the answer comes as a "puretalk-notify" event. */
export async function turnOnNotifications(): Promise<NotifyState> {
  if (bridge) {
    bridge.setBackground(true);
    return new Promise((done) => window.addEventListener("puretalk-notify", () => done(notifyState()), { once: true }));
  }
  await Notification.requestPermission();
  return notifyState();
}
export function turnOffNotifications(): NotifyState {
  bridge?.setBackground(false);
  return notifyState();
}
