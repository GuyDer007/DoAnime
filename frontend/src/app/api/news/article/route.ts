import { NextRequest, NextResponse } from "next/server";
import { translateNaturalThai } from "@/lib/thaiTranslatorServer";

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

function extractLeadImage(html: string): string | null {
  const candidates = [
    extractMetaContent(html, "og:image"),
    extractMetaContent(html, "twitter:image"),
  ];
  for (const c of candidates) {
    if (c && c.startsWith("http")) return c;
  }

  // Fallback: first ANN thumbnail / CDN image inside article body
  const imgMatch =
    html.match(/(?:data-src|src)=["'](https?:\/\/(?:www\.|cdn\.)?animenewsnetwork\.com\/(?:thumbnails|images\/cms)[^"']+)["']/i) ||
    html.match(/(?:data-src|src)=["'](\/thumbnails\/[^"']+)["']/i);
  if (imgMatch?.[1]) {
    return imgMatch[1].startsWith("http")
      ? imgMatch[1]
      : `https://www.animenewsnetwork.com${imgMatch[1]}`;
  }
  return null;
}

function extractArticleParagraphs(html: string, host: string): string[] {
  let scope = html;

  if (host.includes("animenewsnetwork.com")) {
    const meatMatch =
      html.match(
        /<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<div[^>]+class="[^"]*(?:article-footer|comments|related|social|news-footer)[^"]*"/i
      ) ||
      html.match(/<div[^>]+class="[^"]*KonaBody[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
      html.match(/<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
      html.match(/<article[\s\S]*?<\/article>/i);
    if (meatMatch) scope = meatMatch[1] || meatMatch[0];
  } else {
    const artMatch =
      html.match(/<article[\s\S]*?<\/article>/i) || html.match(/<main[\s\S]*?<\/main>/i);
    if (artMatch) scope = artMatch[0];
  }

  const pMatches = scope.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
  const paragraphs: string[] = [];
  const seen = new Set<string>();

  for (const pHtml of pMatches) {
    const text = stripTags(pHtml);
    if (text.length < 35) continue;
    if (
      /^(cookie|subscribe|sign in|login|copyright|all rights reserved|advertisement|source:?\s*$)/i.test(
        text
      )
    ) {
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
          const ogDesc = extractMetaContent(html, "og:description");
          const pubTime = extractMetaContent(html, "article:published_time");

          if (ogTitle && !extractedTitle) extractedTitle = ogTitle;
          imageUrl = extractLeadImage(html);
          if (pubTime) publishedAt = pubTime;

          paragraphs = extractArticleParagraphs(html, parsedUrl.hostname.toLowerCase());
          if (paragraphs.length === 0 && ogDesc) {
            paragraphs = [ogDesc];
          }
        }
      } catch {
        // Graceful fallback
      }
    }

    if (paragraphs.length === 0 && fallbackSummary) {
      paragraphs = fallbackSummary
        .split(/\n+/)
        .map((s: string) => s.trim())
        .filter(Boolean);
    }

    const [title_th, ...paragraphs_th] = await Promise.all([
      extractedTitle
        ? translateNaturalThai(extractedTitle, { isHeadline: true })
        : Promise.resolve(""),
      ...paragraphs.slice(0, 14).map((p) => translateNaturalThai(p)),
    ]);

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
