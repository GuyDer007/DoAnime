/**
 * Natural Thai Anime Translation Engine (Server-side)
 * - Cleans source noise (`(Source: ...)`, `[Written by MAL Rewrite]`) before translating
 * - Protects Romaji/proper anime titles in headlines so Google Translate doesn't mangle words like "Ore" -> "แร่"
 * - Splits arbitrarily long synopses/articles by paragraph & sentence boundaries (NEVER truncates!)
 * - Post-processes into natural Thai anime terminology (นักพากย์, วิดีโอโปรโมต PV, เพลงเปิด OP, ซีซั่นที่, ไลท์โนเวล, etc.)
 */

const translationCache = new Map<string, string>();
const MAX_CACHE = 600;

export function hasThai(text: string): boolean {
  return /[\u0e00-\u0e7f]/.test(text);
}

function hashText(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return `${str.length}:${h.toString(36)}`;
}

export function cleanEnglishSourceText(raw: string): string {
  return raw
    .replace(/\(Source:\s*[^)]+\)/gi, "")
    .replace(/\[Written by MAL Rewrite\]/gi, "")
    .replace(/\bNotes?:\s*$/gim, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function polishThaiAnimeText(text: string): string {
  let out = text;

  // Fix awkward literal translations common in anime synopses & news
  const replacements: [RegExp, string][] = [
    [/นักแสดงพากย์เสียง/g, "นักพากย์"],
    [/เปิดเผยนักแสดงเพิ่มเติม/g, "เผยรายชื่อนักพากย์เพิ่มเติม"],
    [/เปิดเผยนักแสดง/g, "เผยรายชื่อนักพากย์"],
    [/รายชื่อนักแสดง(?:เพิ่มเติม)?/g, "รายชื่อนักพากย์เพิ่มเติม"],
    [/เผยนักแสดง(?:เพิ่มเติม)?/g, "เผยรายชื่อนักพากย์เพิ่มเติม"],
    [/ประกาศนักแสดง/g, "ประกาศรายชื่อนักพากย์"],
    [/นักแสดงเพิ่มเติม/g, "นักพากย์เพิ่มเติม"],
    [/นักแสดงหลัก/g, "นักพากย์หลัก"],
    [/นักแสดงใหม่/g, "นักพากย์ใหม่"],
    [/และนักแสดง/g, "และรายชื่อนักพากย์"],
    [/ศิลปินปิดท้าย/g, "ศิลปินเพลงปิด (ED)"],
    [/ศิลปินเปิดเรื่อง/g, "ศิลปินเพลงเปิด (OP)"],
    [/หล่อเพิ่มเติม/g, "นักพากย์เพิ่มเติม"],
    [/เผยหล่อ/g, "เผยรายชื่อนักพากย์"],
    [/วิดีโอส่งเสริมการขายหลัก/g, "วิดีโอโปรโมตหลัก (PV)"],
    [/วิดีโอส่งเสริมการขาย/g, "วิดีโอโปรโมต (PV)"],
    [/วิดีโอโปรโมชั่นหลัก/g, "วิดีโอโปรโมตหลัก (PV)"],
    [/วิดีโอโปรโมชั่น/g, "วิดีโอโปรโมต (PV)"],
    [/ภาพยนตร์ส่งเสริมการขาย/g, "วิดีโอโปรโมต (PV)"],
    [/เพลงธีมเปิด/g, "เพลงเปิด (OP)"],
    [/เพลงเปิดธีม/g, "เพลงเปิด (OP)"],
    [/เพลงเปิดเรื่อง/g, "เพลงเปิด (OP)"],
    [/เพลงธีมปิด/g, "เพลงปิด (ED)"],
    [/เพลงปิดธีม/g, "เพลงปิด (ED)"],
    [/เพลงปิดท้าย/g, "เพลงปิด (ED)"],
    [/ศิลปินเพลงธีม/g, "ศิลปินเพลงประกอบ"],
    [/เพลงธีม/g, "เพลงประกอบ"],
    [/นิยายเบา/g, "ไลท์โนเวล"],
    [/นวนิยายเบา/g, "ไลท์โนเวล"],
    [/การ์ตูนมังงะ/g, "มังงะ"],
    [/อนิเมะโทรทัศน์/g, "ทีวีอนิเมะ"],
    [/อะนิเมะ/g, "อนิเมะ"],
    [/ฤดูกาลที่\s*(\d+)/g, "ซีซั่นที่ $1"],
    [/ฤดูกาลแรก/g, "ซีซั่นแรก"],
    [/ฤดูกาลที่สอง/g, "ซีซั่นที่ 2"],
    [/ฤดูกาลที่สาม/g, "ซีซั่นที่ 3"],
    [/ฤดูกาลใหม่/g, "ซีซั่นใหม่"],
    [/ซีซัน/g, "ซีซั่น"],
    [/การดัดแปลงเป็นอนิเมะ/g, "ฉบับอนิเมะ"],
    [/การดัดแปลงอนิเมะ/g, "ฉบับอนิเมะ"],
    [/สตูดิโอแอนิเมชั่น/g, "สตูดิโอผลิตอนิเมะ"],
    [/การผลิตแอนิเมชั่น/g, "งานสร้างอนิเมะ"],
    [/พากย์ภาษาอังกฤษ/g, "พากย์อังกฤษ"],
    [/ซับไตเติ้ลภาษาไทย/g, "ซับไทย"],
    [/คำบรรยายภาษาไทย/g, "ซับไทย"],
    [/เปิดตัวครั้งแรกในวันที่/g, "เริ่มออกอากาศวันที่"],
    [/ออกอากาศครั้งแรกในวันที่/g, "เริ่มออกอากาศวันที่"],
    [/ฉายรอบปฐมทัศน์ในวันที่/g, "เริ่มฉายวันที่"],
    [/กำหนดฉายรอบปฐมทัศน์/g, "มีกำหนดออกอากาศ"],
    [/\(\s+/g, "("],
    [/\s+\)/g, ")"],
    [/\s+,/g, ","],
    [/[ \t]{2,}/g, " "],
  ];

  for (const [pattern, repl] of replacements) {
    out = out.replace(pattern, repl);
  }

  // Clean up spacing around restored titles and quotes
  out = out.replace(/「\s+/g, "「").replace(/\s+」/g, "」");
  return out.trim();
}

/**
 * Protect proper anime titles in news headlines (e.g. `Ore to Yu Nii!! TV Anime's ...`)
 * so machine translation keeps the anime name intact instead of translating Romaji words literally.
 */
function protectHeadlineTitle(text: string): {
  masked: string;
  tokens: Map<string, string>;
} {
  const tokens = new Map<string, string>();
  let masked = text;

  const patterns = [
    /^([A-Z0-9][^,:]{2,60}?)(?=\s+(?:TV Anime|Anime Film|Anime|Manga|Light Novel|Novel|Game)(?:'s|\b))/i,
    /'([^']{3,50})'/g,
    /"([^"]{3,50})"/g,
  ];

  let idx = 0;
  const firstMatch = masked.match(patterns[0]);
  if (firstMatch && firstMatch[1]) {
    const candidate = firstMatch[1].trim();
    // Skip generic English prefixes like "Watch", "New", "Report", "Review"
    if (
      candidate.length >= 3 &&
      !/^(new|watch|report|review|interview|this week|north american|japanese|anime world|official)/i.test(
        candidate
      )
    ) {
      const placeholder = `ZXQ${idx++}QXZ`;
      tokens.set(placeholder, candidate);
      masked = masked.replace(candidate, placeholder);
    }
  }

  // Also protect quoted proper titles such as 'Song Name' or "Series Title"
  for (const qp of [patterns[1], patterns[2]]) {
    masked = masked.replace(qp, (full, inner: string) => {
      const trimmedInner = inner.trim();
      if (trimmedInner.length < 3 || trimmedInner.includes("ZXQ")) return full;
      const placeholder = `ZXQ${idx++}QXZ`;
      tokens.set(placeholder, trimmedInner);
      return full.replace(inner, placeholder);
    });
  }

  return { masked, tokens };
}

function restoreTokens(text: string, tokens: Map<string, string>): string {
  let out = text;
  tokens.forEach((orig, placeholder) => {
    out = out.replace(new RegExp(placeholder, "gi"), orig);
  });
  return out;
}

function splitParagraphIntoChunks(paragraph: string, maxLen = 1100): string[] {
  const chunks: string[] = [];
  let remaining = paragraph.trim();

  while (remaining.length > maxLen) {
    let splitAt = -1;
    // Prefer splitting at sentence end (`. `, `? `, `! `)
    for (const sep of [". ", "? ", "! ", "; "]) {
      const pos = remaining.lastIndexOf(sep, maxLen);
      if (pos > splitAt && pos >= 300) {
        splitAt = pos + sep.length - 1;
      }
    }
    if (splitAt < 250) {
      splitAt = remaining.lastIndexOf(" ", maxLen);
    }
    if (splitAt < 100) {
      splitAt = maxLen;
    }
    chunks.push(remaining.slice(0, splitAt + 1).trim());
    remaining = remaining.slice(splitAt + 1).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

async function callGoogleTranslateChunk(chunk: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=th&dt=t&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const joined = data[0]
          .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
          .join("")
          .trim();
        if (joined) return joined;
      }
    }
  } catch {
    // Graceful fallback to original chunk
  }
  return chunk;
}

export async function translateNaturalThai(
  rawText: string,
  options?: { isHeadline?: boolean }
): Promise<string> {
  const cleaned = cleanEnglishSourceText(rawText || "");
  if (!cleaned || hasThai(cleaned)) return cleaned;

  const cacheKey = `${options?.isHeadline ? "H:" : "B:"}${hashText(cleaned)}`;
  const hit = translationCache.get(cacheKey);
  if (hit) return hit;

  let textToTranslate = cleaned;
  let tokens = new Map<string, string>();
  if (options?.isHeadline) {
    const maskedRes = protectHeadlineTitle(cleaned);
    textToTranslate = maskedRes.masked;
    tokens = maskedRes.tokens;
  }

  // Preserve paragraph structure and translate EVERY paragraph + sentence completely
  const paragraphs = textToTranslate
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const translatedParagraphs = await Promise.all(
    paragraphs.map(async (para) => {
      const chunks = splitParagraphIntoChunks(para, 1100);
      const translatedChunks = await Promise.all(
        chunks.map((c) => callGoogleTranslateChunk(c))
      );
      return translatedChunks.join(" ");
    })
  );

  let finalTh = translatedParagraphs.join("\n\n");
  if (tokens.size > 0) {
    finalTh = restoreTokens(finalTh, tokens);
  }
  finalTh = polishThaiAnimeText(finalTh);

  if (finalTh) {
    if (translationCache.size >= MAX_CACHE) {
      const firstKey = translationCache.keys().next().value;
      if (firstKey) translationCache.delete(firstKey);
    }
    translationCache.set(cacheKey, finalTh);
  }

  return finalTh || cleaned;
}
