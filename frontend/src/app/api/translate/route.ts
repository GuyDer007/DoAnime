import { NextRequest, NextResponse } from "next/server";

// Simple in-memory translation cache (persists across warm server requests)
const cache = new Map<string, string>();
const MAX_CACHE = 400;

function hasThai(text: string): boolean {
  return /[\u0e00-\u0e7f]/.test(text);
}

async function translateSingleToThai(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || hasThai(trimmed)) return trimmed;

  const key = trimmed.slice(0, 1800);
  const hit = cache.get(key);
  if (hit) return hit;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=th&dt=t&q=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const translated = data[0]
          .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
          .join("")
          .trim();
        if (translated) {
          if (cache.size >= MAX_CACHE) {
            const firstKey = cache.keys().next().value;
            if (firstKey) cache.delete(firstKey);
          }
          cache.set(key, translated);
          return translated;
        }
      }
    }
  } catch {
    // Graceful fallback to original text if offline or blocked
  }

  return trimmed;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const texts: unknown = body?.texts;
    if (!Array.isArray(texts)) {
      return NextResponse.json({ translations: [] }, { status: 400 });
    }

    const limited = texts.slice(0, 12).map((t) => (typeof t === "string" ? t : ""));
    const translations = await Promise.all(limited.map((t) => translateSingleToThai(t)));
    return NextResponse.json({ translations });
  } catch {
    return NextResponse.json({ translations: [] }, { status: 200 });
  }
}
