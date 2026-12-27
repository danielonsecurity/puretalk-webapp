// What this server offers (GET /api/config), loaded once per page.
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { Brand } from "./brand";

export type InstanceConfig = { name?: string; bot_username?: string | null; webapp_url?: string | null; nsfw?: boolean; signups?: "open" | "invite" | "setup"; brand?: Brand; network?: boolean };

let loading: Promise<InstanceConfig> | null = null;
export function getInstanceConfig(): Promise<InstanceConfig> {
  if (!loading) loading = apiRequest("/config").catch(() => ({}) as InstanceConfig);
  return loading;
}

/** After the admin changed it. */
export const forgetInstanceConfig = () => {
  loading = null;
};

/** False on SFW-only servers: hide every NSFW switch (the server refuses them anyway). */
export function useNsfwAllowed(): boolean {
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    getInstanceConfig().then((c) => setAllowed(c.nsfw !== false));
  }, []);
  return allowed;
}
