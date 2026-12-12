"use client";

import { hasThaiCharacters } from "@/lib/thaiLabels";

const memCache = new Map<string, string>();
const STORAGE_KEY = "doanime_th_translations_v2";

function hashString(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return `${str.length}:${h.toString(36)}`;
}

function readStorageCache(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeStorageCache(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = readStorageCache();
    const keys = Object.keys(current);
    if (keys.length > 120) {
      delete current[keys[0]];
    }
    current[key] = value;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
}

function makeCacheKey(text: string, isHeadline = false): string {
  const trimmed = text.trim();
  return `${isHeadline ? "H:" : "B:"}${hashString(trimmed)}`;
}

export function getCachedThaiTranslation(
  text?: string | null,
  isHeadline = false
): string | null {
  if (!text) return null;
  if (hasThaiCharacters(text)) return text;
  const key = makeCacheKey(text, isHeadline);
  const fromMem = memCache.get(key);
  if (fromMem) return fromMem;
  const fromStore = readStorageCache()[key];
  if (fromStore) {
    memCache.set(key, fromStore);
    return fromStore;
  }
  return null;
}

export async function translateTextsToThai(
  texts: string[],
  options?: { isHeadline?: boolean }
): Promise<string[]> {
  const isHeadline = Boolean(options?.isHeadline);
  const results = [...texts];
  const pendingIndices: number[] = [];
  const pendingTexts: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const raw = (texts[i] || "").trim();
    if (!raw || hasThaiCharacters(raw)) {
      results[i] = raw;
      continue;
    }
    const cached = getCachedThaiTranslation(raw, isHeadline);
    if (cached) {
      results[i] = cached;
      continue;
    }
    pendingIndices.push(i);
    pendingTexts.push(raw);
  }

  if (pendingTexts.length === 0) return results;

  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts: pendingTexts, isHeadline }),
    });
    if (res.ok) {
      const data = (await res.json()) as { translations?: string[] };
      const translated = data.translations ?? [];
      for (let j = 0; j < pendingIndices.length; j++) {
        const idx = pendingIndices[j];
        const orig = pendingTexts[j];
        const th = translated[j] || orig;
        results[idx] = th;
        if (th && hasThaiCharacters(th)) {
          const k = makeCacheKey(orig, isHeadline);
          memCache.set(k, th);
          writeStorageCache(k, th);
        }
      }
    }
  } catch {
    // Fallback to original text silently
  }

  return results;
}
