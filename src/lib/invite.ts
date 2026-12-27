// The code in a link the server's admin (#invite=…) or host (#setup=…) gave out. It comes
// after a #, so it never reaches server logs. Kept for this tab until an account is made.
import { serverKey } from "./server";

const KEY = serverKey("puretalk_invite"); // it counts on one server only

/** Once, before the app starts: takes the code out of the address. */
export function takeInviteFromUrl(): void {
  const m = /^#(invite|setup)=([a-f0-9]{32})$/.exec(window.location.hash);
  if (!m) return;
  sessionStorage.setItem(KEY, JSON.stringify({ kind: m[1], code: m[2] }));
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

/** The code of a link to set a new password (#reset=…), taken out of the address. Not kept: it's for now. */
export function takeResetFromUrl(): string | null {
  const m = /^#reset=([a-f0-9]{32})$/.exec(window.location.hash);
  if (m) history.replaceState(null, "", window.location.pathname + window.location.search);
  return m ? m[1] : null;
}

export function invite(): { kind: "invite" | "setup"; code: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export const forgetInvite = () => sessionStorage.removeItem(KEY);
