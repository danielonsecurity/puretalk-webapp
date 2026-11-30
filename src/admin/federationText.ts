// src/admin/federationText.ts — what a federation error means, in words, for the
// setup wizard and the Federation tab (errors come from the server's peers.js).
export function explainPeerError(err: string | null | undefined, self?: { name: string; url: string | null }): string | null {
  if (!err) return null;
  const e = err.toLowerCase();
  if (e.includes("key_mismatch") || e.includes("key changed"))
    return "The other server remembers a different key for yours (yours got a new one, e.g. after reinstalling or a new database). Press Retry: it accepts the new key once your https address shows it.";
  if (e.includes("pending_approval")) return "Waiting for the other server's admin to approve yours.";
  if (e.includes("blocked")) return "The other server blocked yours.";
  if (e.includes("name_mismatch")) return `Your server's name (${self?.name || "?"}) doesn't match its address. Set PUBLIC_BASE_URL to your real https address.`;
  if (e.includes("no public address") || e.includes("public_base_url"))
    return "Your server has no public https address yet, so other servers can't reach it. Set PUBLIC_BASE_URL (see the install guide).";
  if (e.includes("hello failed") || e.includes("network") || e.includes("timeout") || e.includes("fetch"))
    return "Couldn't reach the other server, or it couldn't reach yours. Check that your https address works from outside, then Retry.";
  return err;
}
