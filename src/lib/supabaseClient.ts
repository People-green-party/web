"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isAuthDevMode } from "./authDevMode";
import { getTokenForCurrentPath } from "./portalAuth";
import publicAuth from "./supabaseBrowser.public.json";

// Use the public anon pair only on the live site when both build settings
// are absent. Never mix projects or point unconfigured previews at production.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const useSiteDefaults =
  !url && !anonKey &&
  typeof window !== "undefined" &&
  (window.location.origin === "https://www.peoplesgreen.org" ||
    window.location.origin === "https://peoplesgreen.org");
const auth = useSiteDefaults ? publicAuth : { url, anonKey };

// Keep static prerendering build-safe when no browser origin exists.
export const supabase: SupabaseClient = createClient(
  auth.url || "https://placeholder.supabase.co",
  auth.anonKey || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder",
);

export function isSupabaseConfigured(): boolean {
  return Boolean(auth.url && auth.anonKey && !auth.url.includes("placeholder.supabase.co"));
}

export async function getAuthHeader(
  opts?: { allowSession?: boolean }
): Promise<Record<string, string>> {
  const allowSession = opts?.allowSession !== false;

  if (typeof window !== "undefined") {
    // Portal-scoped PIN / API JWT first
    const portalToken = getTokenForCurrentPath();
    if (portalToken) {
      try {
        const payload = JSON.parse(atob(portalToken.split(".")[1]));
        if (payload.exp * 1000 > Date.now() + 60000) {
          return { Authorization: `Bearer ${portalToken}` };
        }
      } catch {
        /* fall through */
      }
    }

    if (isAuthDevMode()) {
      const devUserId = window.localStorage.getItem("devUserId");
      if (devUserId) {
        return { Authorization: `Dev ${devUserId}` };
      }
    }
  }

  if (!allowSession || !isSupabaseConfigured()) {
    return {};
  }

  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
