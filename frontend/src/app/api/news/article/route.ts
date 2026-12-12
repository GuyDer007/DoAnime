import { NextRequest, NextResponse } from "next/server";

interface CachedArticle {
  title: string;
  title_th: string;
  paragraphs: string[];
  paragraphs_th: string[];
  image_url: string | null;
  published_at: string | null;
  source_url: string;
}

const articleCache = new Map<string, CachedArticle>();
const MAX_CACHE = 100;

const ALLOWED_HOSTS = new Set([
  "www.animenewsnetwork.com",
  "animenewsnetwork.com",
  "anilist.co",
  "myanimelist.net",
  "www.myanimelist.net",
]);

function hasThai(text: string): boolean {
  return /[\u0e00-\u0e7f]/.test(text);
}

function decodeEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

async function translateToThai(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || hasThai(trimmed)) return trimmed;

  // Split very long text into safe chunks (~1400 chars)
  const chunks: string[] = [];
  let cursor = trimmed;
  while (cursor.length > 1400) {
    let splitAt = cursor.lastIndexOf(". ", 1400);
    if (splitAt < 400) splitAt = cursor.lastIndexOf(" ", 1400);
    if (splitAt < 200) splitAt = 1400;
    chunks.push(cursor.slice(0, splitAt + 1).trim());
    cursor = cursor.slice(splitAt + 1).trim();
  }
  if (cursor) chunks.push(cursor);

  const translatedChunks = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=th&dt=t&q=${encodeURIComponent(chunk)}`;
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.[0])) {
            const out = data[0]
              .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
              .join("")
              .trim();
            if (out) return out;
          }
        }
      } catch {
        // fallback to chunk
      }
      return chunk;
    })
  );

  return translatedChunks.join(" ");
}

function extractMetaContent(html: string, property: string): string | null {
  const re1 = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`,
    "i"
  );
  const m = html.match(re1) || html.match(re2);
  return m ? decodeEntities(m[1]).trim() : null;
}

function extractArticleParagraphs(html: string, host: string): string[] {
  let scope = html;

  if (host.includes("animenewsnetwork.com")) {
    // ANN article body lives inside `.meat` or `<div class="KonaBody">` or `<article>`
    const meatMatch =
      html.match(/<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<div[^>]+class="[^"]*(?:article-footer|comments|related|social|news-footer)[^"]*"/i) ||
      html.match(/<div[^>]+class="[^"]*KonaBody[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
      html.match(/<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
      html.match(/<article[\s\S]*?<\/article>/i);
    if (meatMatch) scope = meatMatch[1] || meatMatch[0];
  } else {
    const artMatch = html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
    if (artMatch) scope = artMatch[0];
  }

  const pMatches = scope.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
  const paragraphs: string[] = [];
  const seen = new Set<string>();

  for (const pHtml of pMatches) {
    const text = stripTags(pHtml);
    if (text.length < 35) continue;
    if (/^(cookie|subscribe|sign in|login|copyright|all rights reserved|advertisement|source:?\s*$)/i.test(text)) {
      continue;
    }
    if (seen.has(text)) continue;
    seen.add(text);
    paragraphs.push(text);
    if (paragraphs.length >= 18) break;
  }

  return paragraphs;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
    const fallbackTitle = typeof body?.title === "string" ? body.title.trim() : "";
    const fallbackSummary = typeof body?.summary === "string" ? body.summary.trim() : "";

    let parsedUrl: URL | null = null;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      parsedUrl = null;
    }

    if (parsedUrl && articleCache.has(parsedUrl.toString())) {
      return NextResponse.json(articleCache.get(parsedUrl.toString()));
    }

    let extractedTitle = fallbackTitle;
    let imageUrl: string | null = null;
    let publishedAt: string | null = null;
    let paragraphs: string[] = [];

    if (
      parsedUrl &&
      parsedUrl.protocol === "https:" &&
      ALLOWED_HOSTS.has(parsedUrl.hostname.toLowerCase())
    ) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const res = await fetch(parsedUrl.toString(), {
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        clearTimeout(timer);

        if (res.ok) {
          const html = await res.text();
          const ogTitle = extractMetaContent(html, "og:title");
          const ogImg = extractMetaContent(html, "og:image");
          const ogDesc = extractMetaContent(html, "og:description");
          const pubTime = extractMetaContent(html, "article:published_time");

          if (ogTitle && !extractedTitle) extractedTitle = ogTitle;
          if (ogImg && ogImg.startsWith("http")) imageUrl = ogImg;
          if (pubTime) publishedAt = pubTime;

          paragraphs = extractArticleParagraphs(html, parsedUrl.hostname.toLowerCase());
          if (paragraphs.length === 0 && ogDesc) {
            paragraphs = [ogDesc];
          }
        }
      } catch {
        // Graceful fallback to summary below
      }
    }

    if (paragraphs.length === 0 && fallbackSummary) {
      paragraphs = fallbackSummary
        .split(/\n+/)
        .map((s: string) => s.trim())
        .filter(Boolean);
    }

    const title_th = extractedTitle ? await translateToThai(extractedTitle) : "";
    // Batch-translate paragraphs (up to 14 paragraphs in parallel)
    const paragraphs_th = await Promise.all(
      paragraphs.slice(0, 14).map((p) => translateToThai(p))
    );

    const payload: CachedArticle = {
      title: extractedTitle,
      title_th: title_th || extractedTitle,
      paragraphs,
      paragraphs_th,
      image_url: imageUrl,
      published_at: publishedAt,
      source_url: rawUrl,
    };

    if (parsedUrl && paragraphs.length > 0) {
      if (articleCache.size >= MAX_CACHE) {
        const firstKey = articleCache.keys().next().value;
        if (firstKey) articleCache.delete(firstKey);
      }
      articleCache.set(parsedUrl.toString(), payload);
    }

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      {
        title: "",
        title_th: "",
        paragraphs: [],
        paragraphs_th: [],
        image_url: null,
        published_at: null,
        source_url: "",
      },
      { status: 200 }
    );
  }
}
