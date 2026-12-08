import type { Language } from "@/hooks/useLanguage";

/** Cache shared with the service worker (public/push-handler.js reads the same key). */
export const PUSH_PREFS_CACHE = "push-prefs";
export const PUSH_LANG_KEY = "/__push-lang";
const LOCAL_KEY = "push-lang";

export const PUSH_LANGUAGES: readonly Language[] = ["uz", "ru", "en"];

export function isPushLanguage(value: unknown): value is Language {
  return typeof value === "string" && (PUSH_LANGUAGES as readonly string[]).includes(value);
}

export function getPushLanguage(): Language | null {
  if (typeof localStorage === "undefined") return null;
  const value = localStorage.getItem(LOCAL_KEY);
  return isPushLanguage(value) ? value : null;
}

export async function setPushLanguage(lang: Language): Promise<void> {
  localStorage.setItem(LOCAL_KEY, lang);
  if (typeof caches === "undefined") return;
  const cache = await caches.open(PUSH_PREFS_CACHE);
  await cache.put(PUSH_LANG_KEY, new Response(lang, { headers: { "Content-Type": "text/plain" } }));
}

/** Re-sync the cache copy (e.g. after the SW cache was cleared). */
export async function syncPushLanguage(): Promise<void> {
  const lang = getPushLanguage();
  if (lang) await setPushLanguage(lang).catch(() => undefined);
}
