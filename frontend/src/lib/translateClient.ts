"use client";

import { hasThaiCharacters } from "@/lib/thaiLabels";

const memCache = new Map<string, string>();
const STORAGE_KEY = "doanime_th_translations_v1";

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
    if (keys.length > 150) {
      delete current[keys[0]];
    }
    current[key] = value;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
}

function makeCacheKey(text: string): string {
  return text.trim().slice(0, 160);
}

export function getCachedThaiTranslation(text?: string | null): string | null {
  if (!text) return null;
  if (hasThaiCharacters(text)) return text;
  const key = makeCacheKey(text);
  const fromMem = memCache.get(key);
  if (fromMem) return fromMem;
  const fromStore = readStorageCache()[key];
  if (fromStore) {
    memCache.set(key, fromStore);
    return fromStore;
  }
  return null;
}

export async function translateTextsToThai(texts: string[]): Promise<string[]> {
  const results = [...texts];
  const pendingIndices: number[] = [];
  const pendingTexts: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const raw = (texts[i] || "").trim();
    if (!raw || hasThaiCharacters(raw)) {
      results[i] = raw;
      continue;
    }
    const cached = getCachedThaiTranslation(raw);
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
      body: JSON.stringify({ texts: pendingTexts }),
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
          const k = makeCacheKey(orig);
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
