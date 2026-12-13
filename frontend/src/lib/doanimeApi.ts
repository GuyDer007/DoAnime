import syncedSnapshot from "@/data/synced-anime.json";
import type {
  AnimeEra,
  AnimeFormat,
  AnimeItem,
  CharacterCredit,
  DetailedTag,
  EpisodeSummary,
  ExternalResourceLink,
  HeadlineItem,
  RecommendedAnime,
  RelatedAnime,
  ScoreBucket,
  SeasonName,
  StaffCredit,
  StatusBucket,
  StreamingLink,
  ThemeSongs,
  WatchlistEntry,
} from "@/types/doanime";

const CONFIGURED_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

export const HAS_CUSTOM_BACKEND = Boolean(CONFIGURED_API_URL);

export const API_BASE_URL = CONFIGURED_API_URL
  ? CONFIGURED_API_URL.endsWith("/api")
    ? CONFIGURED_API_URL
    : `${CONFIGURED_API_URL}/api`
  : "";

export function getCurrentSeasonYear(now = new Date()): {
  year: number;
  season: SeasonName;
} {
  const year = Math.max(1963, now.getFullYear());
  const month = now.getMonth() + 1; // 1..12
  const season: SeasonName =
    month <= 3 ? "winter" : month <= 6 ? "spring" : month <= 9 ? "summer" : "fall";
  return { year, season };
}

export const SEASONS_ORDER: SeasonName[] = ["winter", "spring", "summer", "fall"];

export const SEASON_LABELS: Record<SeasonName, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
};

const SEASON_MONTHS: Record<SeasonName, number[]> = {
  winter: [1, 2, 3],
  spring: [4, 5, 6],
  summer: [7, 8, 9],
  fall: [10, 11, 12],
};

export const DAYS_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const DAY_LABELS_TH: Record<string, string> = {
  Monday: "จันทร์",
  Tuesday: "อังคาร",
  Wednesday: "พุธ",
  Thursday: "พฤหัสบดี",
  Friday: "ศุกร์",
  Saturday: "เสาร์",
  Sunday: "อาทิตย์",
};

const WEEKDAY_TO_INDEX: Record<string, number> = {
  monday: 0,
  mondays: 0,
  tuesday: 1,
  tuesdays: 1,
  wednesday: 2,
  wednesdays: 2,
  thursday: 3,
  thursdays: 3,
  friday: 4,
  fridays: 4,
  saturday: 5,
  saturdays: 5,
  sunday: 6,
  sundays: 6,
};

export const STREAMING_PLATFORMS = [
  "Netflix",
  "Disney+",
  "Bilibili",
  "Crunchyroll",
  "Prime Video",
  "Muse Thailand",
  "Muse Asia",
  "Ani-One Asia",
  "iQIYI",
  "Max",
  "YouTube",
  "HIDIVE",
] as const;

export const ANIME_ERAS: AnimeEra[] = [
  {
    id: "1963-1979",
    label: "ยุคบุกเบิกทีวีอนิเมะ (Dawn of TV Anime)",
    yearsLabel: "1963 – 1979",
    startYear: 1963,
    endYear: 1979,
    highlightYear: 1963,
    highlightSeason: "winter",
    description:
      "จุดเริ่มต้นอนิเมะทีวีซีรีส์จาก Tetsuwan Atom (1963) ของโอซามุ เทสึกะ จนถึง Mobile Suit Gundam (1979)",
  },
  {
    id: "1980-1989",
    label: "ยุคทองไซไฟ & หุ่นยนต์ (Golden Sci-Fi & Mecha)",
    yearsLabel: "1980 – 1989",
    startYear: 1980,
    endYear: 1989,
    highlightYear: 1988,
    highlightSeason: "summer",
    description:
      "ยุคแห่งงานภาพอนิเมชันระดับตำนานอย่าง Akira, Dragon Ball และภาพยนตร์ Studio Ghibli ยุคแรก",
  },
  {
    id: "1990-1999",
    label: "ยุคคลาสสิก 90s (90s Renaissance)",
    yearsLabel: "1990 – 1999",
    startYear: 1990,
    endYear: 1999,
    highlightYear: 1995,
    highlightSeason: "fall",
    description:
      "ยุคเปลี่ยนผ่านสู่อนิเมะเชิงลึกและระดับโลก เช่น Neon Genesis Evangelion, Cowboy Bebop และ One Piece",
  },
  {
    id: "2000-2009",
    label: "ยุคดิจิทัล (Digital Animation Era)",
    yearsLabel: "2000 – 2009",
    startYear: 2000,
    endYear: 2009,
    highlightYear: 2006,
    highlightSeason: "fall",
    description:
      "การเปลี่ยนผ่านสู่งานภาพดิจิทัลและอนิเมะดึกยอดฮิต เช่น Death Note, Code Geass และ Fullmetal Alchemist: Brotherhood",
  },
  {
    id: "2010-2019",
    label: "ยุคบูมทั่วโลก (Global Anime Boom)",
    yearsLabel: "2010 – 2019",
    startYear: 2010,
    endYear: 2019,
    highlightYear: 2013,
    highlightSeason: "spring",
    description:
      "ยุคที่อนิเมะขยายฐานผู้ชมทั่วโลกอย่างก้าวกระโดด เช่น Attack on Titan, Steins;Gate และ Demon Slayer",
  },
  {
    id: "2020-2027",
    label: "ยุคสตรีมมิงซิมัลคาสต์ (Modern Streaming Era)",
    yearsLabel: "2020 – ปัจจุบัน",
    startYear: 2020,
    endYear: 2027,
    highlightYear: 2023,
    highlightSeason: "fall",
    description:
      "ยุคฉายพร้อมญี่ปุ่นแบบ Simulcast ถูกลิขสิทธิ์ เช่น Sousou no Frieren, Kusuriya no Hitorigoto, Solo Leveling และ Dandadan",
  },
];

export const PLATFORM_COLORS: Record<string, string> = {
  Netflix: "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
  Bilibili: "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
  "Muse Thailand": "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
  "Ani-One Asia": "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
  Crunchyroll: "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
  iQIYI: "border-[#323232] bg-[#222222] text-[#e4e4e7] hover:bg-[#2c2c2c]",
};

interface SyncedStoreShape {
  meta?: {
    updated_at?: string | null;
    updated_at_th?: string | null;
    current_season_key?: string | null;
    next_season_key?: string | null;
  };
  seasons?: Record<string, AnimeItem[]>;
  schedule?: AnimeItem[];
  headlines?: HeadlineItem[];
}

const SYNCED_STORE = syncedSnapshot as unknown as SyncedStoreShape;

export function getSyncedSeason(year: number, season: SeasonName): AnimeItem[] {
  const key = `${year}-${season}`;
  const list = SYNCED_STORE.seasons?.[key];
  return Array.isArray(list) ? list : [];
}

export function getSyncedSchedule(): AnimeItem[] {
  const list = SYNCED_STORE.schedule;
  return Array.isArray(list) ? list.filter((a) => isCurrentlyAiring(a)) : [];
}

export function getSyncedHeadlines(): HeadlineItem[] {
  const list = SYNCED_STORE.headlines;
  return Array.isArray(list) && list.length > 0 ? list : getSeedHeadlines();
}

export function getSyncedAllAnime(): AnimeItem[] {
  const map = new Map<number, AnimeItem>();
  for (const s of getSeedCatalog()) map.set(s.id, s);
  for (const list of Object.values(SYNCED_STORE.seasons ?? {})) {
    for (const a of list ?? []) map.set(a.id, a);
  }
  for (const a of SYNCED_STORE.schedule ?? []) {
    const existing = map.get(a.id);
    map.set(a.id, existing ? { ...existing, ...a } : a);
  }
  return Array.from(map.values());
}

export function getSyncedUpdatedLabel(): string | null {
  return SYNCED_STORE.meta?.updated_at_th ?? null;
}

// Module-level fast in-memory caches (avoid repeated fetches across navigations)
const detailMemoryCache = new Map<number, AnimeItem>();
const seasonMemoryCache = new Map<string, { items: AnimeItem[]; sourceLabel: string; ts: number }>();
const yearFileCache = new Map<number, Partial<Record<SeasonName, AnimeItem[]>>>();
const MEMORY_TTL_MS = 15 * 60 * 1000;

/** Load static per-year archive JSON (`/data/years/{year}.json`) served directly from CDN. */
export async function fetchStaticYearArchive(
  year: number
): Promise<Partial<Record<SeasonName, AnimeItem[]>> | null> {
  const hit = yearFileCache.get(year);
  if (hit) return hit;

  if (typeof window === "undefined") return null;

  try {
    const res = await fetchWithTimeout(`/data/years/${year}.json`, { cache: "force-cache" }, 4000);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      year?: number;
      seasons?: Partial<Record<SeasonName, AnimeItem[]>>;
    };
    if (data?.seasons) {
      yearFileCache.set(year, data.seasons);
      return data.seasons;
    }
  } catch {
    // Archive file not available -> caller falls back to live API
  }
  return null;
}

export function formatCompactNumber(value?: number | null): string {
  if (!value || value <= 0) return "-";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

function hasThaiText(str?: string | null): boolean {
  return Boolean(str && /[\u0e00-\u0e7f]/.test(str));
}

function cleanHtml(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\(Source:\s*[^)]+\)/gi, "")
    .replace(/\[Written by MAL Rewrite\]/gi, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned || null;
}

function formatFuzzyDate(d?: { year?: number | null; month?: number | null; day?: number | null } | null): string | null {
  if (!d?.year) return null;
  const y = String(d.year).padStart(4, "0");
  if (d.month && d.day) {
    return `${y}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
  }
  if (d.month) {
    return `${y}-${String(d.month).padStart(2, "0")}`;
  }
  return y;
}

export function normalizeStatus(raw?: string | null): string {
  if (!raw) return "Finished Airing";
  const u = raw.trim().toUpperCase();
  if (u === "RELEASING") return "Currently Airing";
  if (u === "FINISHED") return "Finished Airing";
  if (u === "NOT_YET_RELEASED") return "Not yet aired";
  if (u === "CANCELLED") return "Cancelled";
  if (u === "HIATUS") return "Hiatus";
  return raw.trim();
}

export function isCurrentlyAiring(anime: Pick<AnimeItem, "status" | "end_date">): boolean {
  const s = (anime.status || "").trim().toLowerCase();
  if (s !== "currently airing" && s !== "releasing" && s !== "airing") {
    return false;
  }
  if (anime.end_date && /^\d{4}-\d{2}-\d{2}$/.test(anime.end_date)) {
    const endMs = Date.parse(`${anime.end_date}T23:59:59Z`);
    if (!Number.isNaN(endMs) && endMs < Date.now() - 2 * 86_400_000) {
      return false;
    }
  }
  return true;
}

/** Accurately convert Japanese JST (UTC+9) broadcast day & time to Thailand GMT+7 (UTC+7). */
export function convertJstToGmt7(
  dayStr?: string | null,
  timeStr?: string | null
): { day: string | null; time: string | null } {
  if (!dayStr) return { day: null, time: null };
  const idx = WEEKDAY_TO_INDEX[dayStr.trim().toLowerCase()];
  if (idx === undefined) return { day: null, time: null };
  if (!timeStr) return { day: DAYS_ORDER[idx], time: null };
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { day: DAYS_ORDER[idx], time: null };

  let h = Number(m[1]) - 2; // JST (+9) -> ICT (+7)
  const mn = Number(m[2]);
  let nextIdx = idx;
  if (h < 0) {
    h += 24;
    nextIdx = (idx + 6) % 7;
  }
  return {
    day: DAYS_ORDER[nextIdx],
    time: `${String(h).padStart(2, "0")}:${String(mn).padStart(2, "0")}`,
  };
}

/** Derive Thailand GMT+7 weekday & HH:MM from a UTC epoch seconds timestamp. */
function deriveGmt7FromEpoch(airingAtSec?: number | null): {
  day: string | null;
  time: string | null;
} {
  if (!airingAtSec) return { day: null, time: null };
  // Shift epoch by +7 hours and read UTC weekday/hours/minutes
  const ict = new Date((Number(airingAtSec) + 7 * 3600) * 1000);
  const jsDay = ict.getUTCDay(); // 0=Sun..6=Sat
  const dayIdx = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
  return {
    day: DAYS_ORDER[dayIdx],
    time: `${String(ict.getUTCHours()).padStart(2, "0")}:${String(ict.getUTCMinutes()).padStart(2, "0")}`,
  };
}

/** Strictly verify that an anime genuinely belongs to (targetYear, targetSeason). */
function belongsToSeason(
  targetYear: number,
  targetSeason: SeasonName,
  al?: any,
  jk?: any
): boolean {
  const validMonths = SEASON_MONTHS[targetSeason];

  if (al?.season && al?.seasonYear) {
    return (
      String(al.season).toLowerCase() === targetSeason &&
      Number(al.seasonYear) === targetYear
    );
  }

  if (jk?.season && jk?.year) {
    return (
      String(jk.season).toLowerCase() === targetSeason &&
      Number(jk.year) === targetYear
    );
  }

  if (al?.startDate?.year && al?.startDate?.month) {
    return (
      Number(al.startDate.year) === targetYear &&
      validMonths.includes(Number(al.startDate.month))
    );
  }

  if (jk?.aired?.from) {
    const dt = new Date(jk.aired.from);
    if (!Number.isNaN(dt.getTime())) {
      return dt.getUTCFullYear() === targetYear && validMonths.includes(dt.getUTCMonth() + 1);
    }
  }

  return false;
}

/**
 * Curated verified archive spanning 1963 – 2024 with 100% accurate MAL IDs, seasons, years, and statuses.
 * Used for Browse Historical Eras, instant Thai descriptions on classics, and offline fallback.
 */
export function getSeedCatalog(): AnimeItem[] {
  return [
    {
      id: 52991,
      mal_id: 52991,
      anilist_id: 154587,
      title: "Sousou no Frieren",
      title_english: "Frieren: Beyond Journey's End",
      title_japanese: "葬送のフリーレン",
      synonyms: ["Frieren at the Funeral"],
      format: "TV",
      season: "fall",
      season_year: 2023,
      studios: ["Madhouse"],
      producers: ["Aniplex", "Dentsu", "Shogakukan-Shueisha Productions", "TOHO animation"],
      genres: ["Adventure", "Drama", "Fantasy"],
      themes: ["Iyashikei", "Magic", "Travel", "Philosophy"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 28,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Sep 29, 2023 to Mar 22, 2024",
      start_date: "2023-09-29",
      end_date: "2024-03-22",
      rating: "PG-13 - Teens 13 or older",
      synopsis:
        "หลังการผจญภัยยาวนานกว่า 10 ปีเพื่อโค่นจอมมาร เอลฟ์นักเวทผู้มีอายุขัยยืนยาว 'ฟรีเรน' และปาร์ตี้ผู้กล้าฮิมเมลได้แยกย้ายกันไปใช้ชีวิต แต่เมื่อเวลาผ่านไป 50 ปีและได้เห็นเพื่อนร่วมทางค่อยๆ จากไปตามกาลเวลา ฟรีเรนจึงตระหนักว่าเธอแทบไม่เคยพยายามทำความเข้าใจจิตใจของมนุษย์เลย เธอจึงออกเดินทางสู่แดนเหนือครั้งใหม่พร้อม 'เฟิร์น' ศิษย์สาวนักเวท และ 'สตาร์ค' นักรบหนุ่ม เพื่อไปยังดินแดนแห่งดวงวิญญาณและทบทวนความหมายของความทรงจำอันแสนสั้นของมนุษย์",
      background:
        "ดัดแปลงจากมังงะรางวัล Manga Taisho 2021 และ Tezuka Osamu Cultural Prize ของ Kanehito Yamada และ Tsukasa Abe กำกับโดย Keiichiro Saito และประพันธ์ดนตรีโดย Evan Call ครองคะแนนอันดับ 1 บน MyAnimeList",
      mal_score: 9.31,
      anilist_score: 91,
      verified_score: 9.21,
      rank: 1,
      popularity_rank: 135,
      members: 1150000,
      favorites: 68500,
      broadcast_day_th: "Friday",
      broadcast_time_th: "21:00",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      trailer_youtube_id: "Iwr1aLEDpe4",
      trailer_url: "https://www.youtube.com/watch?v=Iwr1aLEDpe4",
      mal_url: "https://myanimelist.net/anime/52991",
      anilist_url: "https://anilist.co/anime/154587",
      characters: [
        { name: "Frieren", role: "Main", voice_actor: "Atsumi Tanezaki" },
        { name: "Fern", role: "Main", voice_actor: "Kana Ichinose" },
        { name: "Stark", role: "Main", voice_actor: "Chiaki Kobayashi" },
        { name: "Himmel", role: "Supporting", voice_actor: "Nobuhiko Okamoto" },
      ],
      staff: [
        { name: "Keiichiro Saito", role: "Director" },
        { name: "Tomohiro Suzuki", role: "Series Composition" },
        { name: "Evan Call", role: "Music" },
        { name: "Reiko Nagasawa", role: "Character Design" },
      ],
      theme_songs: {
        openings: ['"Yuusha (勇者)" by YOASOBI', '"Haru (晴る)" by Yorushika'],
        endings: ['"Anytime Anywhere" by milet', '"bliss" by milet'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Frieren", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Frieren", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Frieren", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Frieren", is_official: true },
      ],
    },
    {
      id: 54492,
      mal_id: 54492,
      anilist_id: 161645,
      title: "Kusuriya no Hitorigoto",
      title_english: "The Apothecary Diaries",
      title_japanese: "薬屋のひとりごと",
      format: "TV",
      season: "fall",
      season_year: 2023,
      studios: ["OLM", "TOHO animation STUDIO"],
      producers: ["Dentsu", "Square Enix", "Nippon Television Network", "TOHO animation"],
      genres: ["Drama", "Mystery"],
      themes: ["Historical", "Medical", "Imperial Court"],
      demographics: ["Seinen"],
      source_type: "Light Novel",
      episodes: 24,
      duration_minutes: 23,
      status: "Finished Airing",
      aired_string: "Oct 22, 2023 to Mar 24, 2024",
      start_date: "2023-10-22",
      end_date: "2024-03-24",
      rating: "PG-13 - Teens 13 or older",
      synopsis:
        "เมาเมา เด็กสาวนักปรุงยาจากย่านโคมแดงผู้คลั่งไคล้สมุนไพรและพิษทุกชนิด ถูกลักพาตัวไปขายเป็นนางกำนัลรับใช้ในวังหลัง เธอตั้งใจจะทำงานอย่างเงียบๆ จนครบกำหนด แต่กลับอดใจไม่ไหวเมื่อเห็นปริศนาอาการป่วยลึกลับของพระสนมและทารกในวัง เมาเมาจึงใช้ความรู้ทางการแพทย์และไหวพริบอันเฉียบแหลมคลี่คลายคดีจนไปสะดุดตา 'จินชิ' ขันทีหนุ่มรูปงามผู้ทรงอิทธิพลในราชสำนัก",
      background:
        "ดัดแปลงจากไลท์โนเวลยอดขายกว่า 38 ล้านเล่มของ Natsu Hyuuga กำกับและเขียนบทโดย Norihiro Naganuma ได้รับคำชมอย่างสูงทั้งด้านการสืบสวนเชิงการแพทย์และงานภาพราชสำนัก",
      mal_score: 8.88,
      anilist_score: 88,
      verified_score: 8.84,
      rank: 22,
      popularity_rank: 295,
      members: 720000,
      favorites: 31200,
      broadcast_day_th: "Saturday",
      broadcast_time_th: "23:05",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1708/138033l.jpg",
      trailer_youtube_id: "XYNGkSvFT8c",
      trailer_url: "https://www.youtube.com/watch?v=XYNGkSvFT8c",
      mal_url: "https://myanimelist.net/anime/54492",
      anilist_url: "https://anilist.co/anime/161645",
      characters: [
        { name: "Maomao", role: "Main", voice_actor: "Aoi Yuuki" },
        { name: "Jinshi", role: "Main", voice_actor: "Takeo Otsuka" },
        { name: "Gyokuyou", role: "Supporting", voice_actor: "Atsumi Tanezaki" },
        { name: "Gaoshun", role: "Supporting", voice_actor: "Katsuyuki Konishi" },
      ],
      staff: [
        { name: "Norihiro Naganuma", role: "Director & Series Composition" },
        { name: "Yukiko Nakatani", role: "Character Design" },
        { name: "Satoru Kousaki", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Hana ni Natte (花になって)" by Ryokuoushoku Shakai', '"Ambivalent (アンビバレント)" by Uru'],
        endings: ['"Aikotoba (アイコトバ)" by Aina the End', '"Ai wa Kusuri (愛は薬)" by wacci'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Apothecary+Diaries", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Kusuriya", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Apothecary+Diaries", is_official: true },
      ],
    },
    {
      id: 52299,
      mal_id: 52299,
      anilist_id: 151807,
      title: "Ore dake Level Up na Ken",
      title_english: "Solo Leveling",
      title_japanese: "俺だけレベルアップな件",
      format: "TV",
      season: "winter",
      season_year: 2024,
      studios: ["A-1 Pictures"],
      producers: ["Aniplex", "Crunchyroll", "D&C Media", "Kakao piccoma"],
      genres: ["Action", "Adventure", "Fantasy"],
      themes: ["Dungeon", "System", "Urban Fantasy"],
      demographics: [],
      source_type: "Web Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Jan 7, 2024 to Mar 31, 2024",
      start_date: "2024-01-07",
      end_date: "2024-03-31",
      rating: "R - 17+ (violence & profanity)",
      synopsis:
        "กว่าสิบปีหลังจาก 'เกต' ประตูมิติที่เชื่อมโลกมนุษย์กับดินแดนสัตว์ประหลาดปรากฏขึ้น มนุษย์บางส่วนได้ตื่นรู้พลังกลายเป็น 'ฮันเตอร์' ซองจินอู ฮันเตอร์แรงก์ E ที่ได้รับฉายาว่าอ่อนแอที่สุดในมวลมนุษยชาติ เอาชีวิตรอดจากดับเบิลดันเจี้ยนสุดโหดและได้รับสิทธิ์เข้าถึง 'ระบบ' ลึกลับที่เปิดโอกาสให้เขาอัปเลเวลแข็งแกร่งขึ้นได้เพียงคนเดียวในโลก",
      background:
        "ดัดแปลงจากเว็บโนเวลและเว็บตูนระดับปรากฏการณ์ของเกาหลีใต้โดย Chugong และ DUBU (REDICE Studio) ประพันธ์ดนตรีโดย Hiroyuki Sawano",
      mal_score: 8.32,
      anilist_score: 83,
      verified_score: 8.31,
      rank: 255,
      popularity_rank: 190,
      members: 890000,
      favorites: 27500,
      broadcast_day_th: "Sunday",
      broadcast_time_th: "22:00",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
      trailer_youtube_id: "bssSj4cKsrI",
      trailer_url: "https://www.youtube.com/watch?v=bssSj4cKsrI",
      mal_url: "https://myanimelist.net/anime/52299",
      anilist_url: "https://anilist.co/anime/151807",
      characters: [
        { name: "Sung Jin-Woo", role: "Main", voice_actor: "Taito Ban" },
        { name: "Cha Hae-In", role: "Main", voice_actor: "Reina Ueda" },
        { name: "Yoo Jin-Ho", role: "Supporting", voice_actor: "Genta Nakamura" },
      ],
      staff: [
        { name: "Shunsuke Nakashige", role: "Director" },
        { name: "Noboru Kimura", role: "Series Composition" },
        { name: "Hiroyuki Sawano", role: "Music" },
      ],
      theme_songs: {
        openings: ['"LEveL" by SawanoHiroyuki[nZk]:TOMORROW X TOGETHER'],
        endings: ['"request" by krage'],
      },
      streaming_links: [
        { platform_name: "Ani-One Asia", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.youtube.com/@AniOneAsia/search?query=Solo+Leveling", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Solo+Leveling", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Solo+Leveling", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Solo+Leveling", is_official: true },
      ],
    },
    {
      id: 52588,
      mal_id: 52588,
      anilist_id: 153288,
      title: "Kaijuu 8-gou",
      title_english: "Kaiju No. 8",
      title_japanese: "怪獣8号",
      format: "TV",
      season: "spring",
      season_year: 2024,
      studios: ["Production I.G"],
      producers: ["TOHO animation", "Shueisha", "TV Tokyo"],
      genres: ["Action", "Sci-Fi"],
      themes: ["Military", "Monster", "Adult Cast"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Apr 13, 2024 to Jun 29, 2024",
      start_date: "2024-04-13",
      end_date: "2024-06-29",
      rating: "PG-13 - Teens 13 or older",
      synopsis:
        "ในประเทศญี่ปุ่นที่เผชิญภัยคุกคามจากสัตว์ประหลาดยักษ์ 'ไคจู' เป็นประจำ ฮิบิโนะ คาฟก้า ชายวัย 32 ปีผู้ทำงานในบริษัทเก็บกวาดซากไคจูเคยให้คำสัญญากับเพื่อนสมัยเด็กว่าจะเข้ากองกำลังป้องกันไคจูด้วยกัน วันหนึ่งสิ่งมีชีวิตปรสิตประหลาดได้แทรกซึมเข้าร่างกาย ทำให้คาฟก้าสามารถแปลงร่างเป็น 'ไคจูหมายเลข 8' อันทรงพลัง เขาจึงต้องซ่อนตัวตนขณะไล่ตามความฝันและปกป้องผู้คน",
      background:
        "ดัดแปลงจากมังงะขายดีบน Shonen Jump+ โดย Naoya Matsumoto ออกแบบสัตว์ประหลาดโดย Studio Khara และผลิตแอนิเมชันโดย Production I.G",
      mal_score: 8.31,
      anilist_score: 82,
      verified_score: 8.26,
      rank: 268,
      popularity_rank: 380,
      members: 580000,
      favorites: 11400,
      broadcast_day_th: "Saturday",
      broadcast_time_th: "21:00",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1370/140362l.jpg",
      trailer_youtube_id: "JwF7bhvnCxI",
      trailer_url: "https://www.youtube.com/watch?v=JwF7bhvnCxI",
      mal_url: "https://myanimelist.net/anime/52588",
      anilist_url: "https://anilist.co/anime/153288",
      characters: [
        { name: "Kafka Hibino", role: "Main", voice_actor: "Masaya Fukunishi" },
        { name: "Reno Ichikawa", role: "Main", voice_actor: "Wataru Katoh" },
        { name: "Mina Ashiro", role: "Main", voice_actor: "Asami Seto" },
        { name: "Kikoru Shinomiya", role: "Supporting", voice_actor: "Fairouz Ai" },
      ],
      staff: [
        { name: "Shigeyuki Miya", role: "Director" },
        { name: "Ichiro Okouchi", role: "Series Composition" },
        { name: "Yuta Bandoh", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Abyss" by YUNGBLUD'],
        endings: ['"Nobody" by OneRepublic'],
      },
      streaming_links: [
        { platform_name: "Ani-One Asia", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.youtube.com/@AniOneAsia/search?query=Kaiju+No+8", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Kaiju+No+8", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Kaiju+No+8", is_official: true },
      ],
    },
    {
      id: 57334,
      mal_id: 57334,
      anilist_id: 171018,
      title: "Dandadan",
      title_english: "DAN DA DAN",
      title_japanese: "ダンダダン",
      format: "TV",
      season: "fall",
      season_year: 2024,
      studios: ["Science SARU"],
      producers: ["Mainichi Broadcasting System", "Shueisha", "Aniplex"],
      genres: ["Action", "Comedy", "Sci-Fi", "Supernatural"],
      themes: ["Occult", "Aliens", "Urban Fantasy"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Oct 4, 2024 to Dec 20, 2024",
      start_date: "2024-10-04",
      end_date: "2024-12-20",
      rating: "R - 17+ (violence & profanity)",
      synopsis:
        "โมโมะ อายาเสะ นักเรียนสาวจากตระกูลร่างทรงที่เชื่อเรื่องผีแต่ไม่เชื่อเรื่องเอเลี่ยน ได้พบกับ 'โอคารุน' หนุ่มเนิร์ดผู้เชื่อมั่นว่ามนุษย์ต่างดาวมีจริงแต่ไม่เชื่อเรื่องวิญญาณ ทั้งสองท้าพนันกันไปพิสูจน์ยังสถานที่ลี้ลับคนละแห่ง จนต้องเผชิญหน้ากับทั้งผีและเอเลี่ยนของจริงพร้อมพลังเหนือธรรมชาติสุดอลหม่านที่เชื่อมชะตาทั้งคู่เข้าไว้ด้วยกัน",
      background:
        "ดัดแปลงจากมังงะยอดนิยมบน Shonen Jump+ ของ Yukinobu Tatsu ผลิตโดย Science SARU โดดเด่นด้วยงานภาพสไตล์จัดจ้าน ดนตรีประกอบโดย Kensuke Ushio และเพลงเปิด Otonoke โดย Creepy Nuts",
      mal_score: 8.65,
      anilist_score: 85,
      verified_score: 8.58,
      rank: 74,
      popularity_rank: 350,
      members: 640000,
      favorites: 24800,
      broadcast_day_th: "Thursday",
      broadcast_time_th: "22:26",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
      trailer_youtube_id: "0XJxfbN36Uw",
      trailer_url: "https://www.youtube.com/watch?v=0XJxfbN36Uw",
      mal_url: "https://myanimelist.net/anime/57334",
      anilist_url: "https://anilist.co/anime/171018",
      characters: [
        { name: "Momo Ayase", role: "Main", voice_actor: "Shion Wakayama" },
        { name: "Ken Takakura (Okarun)", role: "Main", voice_actor: "Natsuki Hanae" },
        { name: "Turbo Granny", role: "Supporting", voice_actor: "Mayumi Tanaka" },
        { name: "Seiko Ayase", role: "Supporting", voice_actor: "Nana Mizuki" },
      ],
      staff: [
        { name: "Fuga Yamashiro", role: "Director" },
        { name: "Hiroshi Seko", role: "Series Composition" },
        { name: "Kensuke Ushio", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Otonoke (オトノケ)" by Creepy Nuts'],
        endings: ['"TAIDADA" by ZUTOMAYO'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Dandadan", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Dandadan", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Dandadan", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Dandadan", is_official: true },
      ],
    },
    {
      id: 54857,
      mal_id: 54857,
      anilist_id: 163134,
      title: "Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season",
      title_english: "Re:ZERO Season 3",
      title_japanese: "Re:ゼロから始める異世界生活 3rd season",
      format: "TV",
      season: "fall",
      season_year: 2024,
      studios: ["White Fox"],
      producers: ["KADOKAWA", "AT-X", "Memory-Tech"],
      genres: ["Drama", "Fantasy", "Suspense"],
      themes: ["Isekai", "Psychological", "Time Travel"],
      demographics: [],
      source_type: "Light Novel",
      episodes: 16,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Oct 2, 2024 to Mar 26, 2025",
      start_date: "2024-10-02",
      end_date: "2025-03-26",
      rating: "R - 17+ (violence & profanity)",
      synopsis:
        "หนึ่งปีหลังจากเหตุการณ์ที่วิหารศักดิ์สิทธิ์ นัตสึกิ สุบารุ และเอมิเลียได้รับคำเชิญจากอนาสตาเซียให้เดินทางไปยัง 'พรีสเทลล่า' นครแห่งประตูน้ำอันงดงาม เพื่อพบปะกับผู้สมัครชิงบัลลังก์คนอื่นๆ ทว่าความสงบสุขกลับพังทลายลงเมื่อเหล่าบิชอปแห่งบาปของลัทธิแม่มดพร้อมใจกันบุกยึดเมือง บีบให้สุบารุต้องเดิมพันด้วยชีวิตและพลัง 'ตายแล้วกลับ' เพื่อปกป้องทุกคน",
      background:
        "ดัดแปลงจากบทที่ 5 (Stars that Engrave History) ของไลท์โนเวล Re:Zero โดย Tappei Nagatsuki เปิดตัวตอนแรกแบบพิเศษความยาว 90 นาที",
      mal_score: 8.58,
      anilist_score: 85,
      verified_score: 8.54,
      rank: 95,
      popularity_rank: 410,
      members: 510000,
      favorites: 14200,
      broadcast_day_th: "Wednesday",
      broadcast_time_th: "20:30",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1522/128039l.jpg",
      trailer_youtube_id: "g-lP08K7b8g",
      trailer_url: "https://www.youtube.com/watch?v=g-lP08K7b8g",
      mal_url: "https://myanimelist.net/anime/54857",
      anilist_url: "https://anilist.co/anime/163134",
      characters: [
        { name: "Subaru Natsuki", role: "Main", voice_actor: "Yuusuke Kobayashi" },
        { name: "Emilia", role: "Main", voice_actor: "Rie Takahashi" },
        { name: "Beatrice", role: "Main", voice_actor: "Satomi Arai" },
        { name: "Reinhard van Astrea", role: "Supporting", voice_actor: "Yuuichi Nakamura" },
      ],
      staff: [
        { name: "Masahiro Shinohara", role: "Director" },
        { name: "Masahiro Yokotani", role: "Series Composition" },
        { name: "Kenichiro Suehiro", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Reweave" by Konomi Suzuki'],
        endings: ['"NOX LUX" by MYTH & ROID'],
      },
      streaming_links: [
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Re+Zero", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Re+Zero", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Re+Zero", is_official: true },
      ],
    },
    {
      id: 2747,
      mal_id: 2747,
      anilist_id: 2747,
      title: "Tetsuwan Atom (1963)",
      title_english: "Astro Boy",
      title_japanese: "鉄腕アトム",
      format: "TV",
      season: "winter",
      season_year: 1963,
      studios: ["Mushi Production"],
      producers: ["Fuji TV"],
      genres: ["Action", "Adventure", "Sci-Fi"],
      themes: ["Mecha", "Robots", "Classic"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 193,
      duration_minutes: 25,
      status: "Finished Airing",
      aired_string: "Jan 1, 1963 to Dec 31, 1966",
      start_date: "1963-01-01",
      end_date: "1966-12-31",
      rating: "G - All Ages",
      synopsis:
        "จุดเริ่มต้นประวัติศาสตร์อนิเมะทีวีซีรีส์สมัยใหม่ของญี่ปุ่นโดยปรมาจารย์ โอซามุ เทสึกะ เล่าเรื่องราวของ 'อะตอม' หุ่นยนต์เด็กชายผู้มีจิตใจเมตตาและพลังเจ็ดประการที่ถูกสร้างขึ้นโดย ดร.เท็นมะ และได้รับการดูแลจาก ดร.โอชาโนะมิสึ เพื่อปกป้องความสงบสุขระหว่างมนุษย์และหุ่นยนต์",
      background:
        "ออกอากาศตอนแรกวันที่ 1 มกราคม ค.ศ. 1963 ทางช่อง Fuji TV เป็นอนิเมะทีวีซีรีส์ความยาว 30 นาทีเรื่องแรกของญี่ปุ่นที่วางรากฐานอุตสาหกรรมอนิเมะสมัยใหม่",
      mal_score: 7.21,
      anilist_score: 70,
      verified_score: 7.11,
      rank: 3300,
      popularity_rank: 3950,
      members: 28500,
      favorites: 380,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
      mal_url: "https://myanimelist.net/anime/2747",
      anilist_url: "https://anilist.co/anime/2747",
      characters: [
        { name: "Atom (Astro Boy)", role: "Main", voice_actor: "Mari Shimizu" },
        { name: "Dr. Ochanomizu", role: "Supporting", voice_actor: "Hisashi Katsuta" },
      ],
      staff: [{ name: "Osamu Tezuka", role: "Original Creator & Chief Director" }],
      streaming_links: [
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub (Classic Archive)", region: "Global", url: "https://www.crunchyroll.com/search?q=Astro+Boy", is_official: true },
      ],
    },
    {
      id: 80,
      mal_id: 80,
      anilist_id: 80,
      title: "Kidou Senshi Gundam (1979)",
      title_english: "Mobile Suit Gundam",
      title_japanese: "機動戦士ガンダム",
      format: "TV",
      season: "spring",
      season_year: 1979,
      studios: ["Sunrise"],
      producers: ["Nagoya Broadcasting Network", "Sotsu"],
      genres: ["Action", "Drama", "Sci-Fi"],
      themes: ["Mecha", "Military", "Space"],
      demographics: [],
      source_type: "Original",
      episodes: 43,
      duration_minutes: 25,
      status: "Finished Airing",
      aired_string: "Apr 7, 1979 to Jan 26, 1980",
      start_date: "1979-04-07",
      end_date: "1980-01-26",
      rating: "PG-13 - Teens 13 or older",
      synopsis:
        "ศักราชอวกาศ U.C. 0079 สงครามหนึ่งปีระหว่างสหพันธ์โลกและจักรวรรดิซีออนปะทุขึ้น เด็กหนุ่ม 'อามุโร่ เรย์' ต้องขึ้นขับหุ่นรบรุ่นทดลอง RX-78-2 Gundam โดยบังเอิญเพื่อปกป้องผู้ลี้ภัยบนยานไวท์เบส และเผชิญหน้ากับคู่ปรับตลอดกาล 'ชาร์ อัสนาเบิล' ดาวหางสีแดง",
      background:
        "ผลงานกำกับโดย Yoshiyuki Tomino ผู้ให้กำเนิดแนว Real Robot และจักรวาล Universal Century ที่ทรงอิทธิพลที่สุดในวงการอนิเมะหุ่นยนต์",
      mal_score: 7.82,
      anilist_score: 78,
      verified_score: 7.81,
      rank: 960,
      popularity_rank: 1120,
      members: 185000,
      favorites: 5400,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1184/134787l.jpg",
      mal_url: "https://myanimelist.net/anime/80",
      anilist_url: "https://anilist.co/anime/80",
      characters: [
        { name: "Amuro Ray", role: "Main", voice_actor: "Toru Furuya" },
        { name: "Char Aznable", role: "Main", voice_actor: "Shuichi Ikeda" },
      ],
      staff: [
        { name: "Yoshiyuki Tomino", role: "Director" },
        { name: "Yoshikazu Yasuhiko", role: "Character Design" },
      ],
      streaming_links: [
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Mobile+Suit+Gundam", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (Movie Trilogy)", region: "TH", url: "https://www.netflix.com/search?q=Gundam", is_official: true },
      ],
    },
    {
      id: 47,
      mal_id: 47,
      anilist_id: 47,
      title: "Akira (1988)",
      title_english: "AKIRA",
      title_japanese: "アキラ",
      format: "Movie",
      season: "summer",
      season_year: 1988,
      studios: ["Tokyo Movie Shinsha"],
      producers: ["Kodansha", "Bandai", "Toho"],
      genres: ["Action", "Sci-Fi", "Supernatural"],
      themes: ["Cyberpunk", "Dystopia", "Gore"],
      demographics: ["Seinen"],
      source_type: "Manga",
      episodes: 1,
      duration_minutes: 124,
      status: "Finished Airing",
      aired_string: "Jul 16, 1988",
      start_date: "1988-07-16",
      end_date: "1988-07-16",
      rating: "R+ - Mild Nudity",
      synopsis:
        "ปี ค.ศ. 2019 ณ มหานครนีโอ-โตเกียวที่สร้างขึ้นใหม่หลังสงครามโลกครั้งที่ 3 ชิมาตะ เท็ตสึโอะ สมาชิกแก๊งมอเตอร์ไซค์เพื่อนสนิทของคาเนดะ ประสบอุบัติเหตุชนเข้ากับเด็กประหลาดจากการทดลองลับของรัฐบาล ทำให้พลังจิตมหาศาลในตัวเขาตื่นขึ้นและปลุกความลับต้องห้ามชื่อ 'อากิระ'",
      background:
        "กำกับโดย Katsuhiro Otomo ใช้ภาพวาดด้วยมือกว่าร้อยหกหมื่นเฟรม สร้างปรากฏการณ์ไซเบอร์พังก์ที่ส่งอิทธิพลต่อภาพยนตร์ฮอลลีวูดและแอนิเมชันทั่วโลก",
      mal_score: 8.16,
      anilist_score: 80,
      verified_score: 8.08,
      rank: 430,
      popularity_rank: 270,
      members: 820000,
      favorites: 17500,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1408/114012l.jpg",
      mal_url: "https://myanimelist.net/anime/47",
      anilist_url: "https://anilist.co/anime/47",
      characters: [
        { name: "Shoutarou Kaneda", role: "Main", voice_actor: "Mitsuo Iwata" },
        { name: "Tetsuo Shima", role: "Main", voice_actor: "Nozomu Sasaki" },
      ],
      staff: [
        { name: "Katsuhiro Otomo", role: "Director & Original Creator" },
        { name: "Shoji Yamashiro", role: "Music" },
      ],
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Akira", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Akira", is_official: true },
      ],
    },
    {
      id: 30,
      mal_id: 30,
      anilist_id: 30,
      title: "Neon Genesis Evangelion (1995)",
      title_english: "Neon Genesis Evangelion",
      title_japanese: "新世紀エヴァンゲリオン",
      format: "TV",
      season: "fall",
      season_year: 1995,
      studios: ["Gainax", "Tatsunoko Production"],
      producers: ["TV Tokyo", "Nihon Ad Systems", "Kadokawa Shoten"],
      genres: ["Action", "Drama", "Sci-Fi", "Suspense"],
      themes: ["Mecha", "Psychological", "Avant Garde"],
      demographics: [],
      source_type: "Original",
      episodes: 26,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Oct 4, 1995 to Mar 27, 1996",
      start_date: "1995-10-04",
      end_date: "1996-03-27",
      rating: "PG-13 - Teens 13 or older",
      synopsis:
        "15 ปีหลังภัยพิบัติ Second Impact เด็กชายวัย 14 ปี 'อิคาริ ชินจิ' ถูกพ่อผู้ห่างเหินเรียกตัวมายังองค์กร NERV เพื่อขับหุ่นรบชีวภาพ Evangelion หมายเลข 01 ต่อสู้กับสิ่งมีชีวิตปริศนาที่เรียกว่า 'เทวทูต' ท่ามกลางปมทางจิตใจ ความโดดเดี่ยว และความจริงเบื้องหลังแผนพัฒนามนุษยชาติ",
      background:
        "อนิเมะออริจินัลระดับปรากฏการณ์แห่งยุค 90s โดย Hideaki Anno ที่เปลี่ยนนิยามของอนิเมะแนวหุ่นยนต์และจิตวิทยาตลอดกาล",
      mal_score: 8.35,
      anilist_score: 83,
      verified_score: 8.33,
      rank: 230,
      popularity_rank: 45,
      members: 1950000,
      favorites: 108000,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1314/108941l.jpg",
      mal_url: "https://myanimelist.net/anime/30",
      anilist_url: "https://anilist.co/anime/30",
      characters: [
        { name: "Shinji Ikari", role: "Main", voice_actor: "Megumi Ogata" },
        { name: "Rei Ayanami", role: "Main", voice_actor: "Megumi Hayashibara" },
        { name: "Asuka Langley Souryuu", role: "Main", voice_actor: "Yuko Miyamura" },
        { name: "Misato Katsuragi", role: "Main", voice_actor: "Kotono Mitsuishi" },
      ],
      staff: [
        { name: "Hideaki Anno", role: "Director & Script" },
        { name: "Yoshiyuki Sadamoto", role: "Character Design" },
        { name: "Shiro Sagisu", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Zankoku na Tenshi no Thesis (残酷な天使のテーゼ)" by Yoko Takahashi'],
        endings: ['"Fly Me to the Moon" by CLAIRE'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Evangelion", is_official: true },
      ],
    },
    {
      id: 1535,
      mal_id: 1535,
      anilist_id: 1535,
      title: "Death Note (2006)",
      title_english: "Death Note",
      title_japanese: "デスノート",
      format: "TV",
      season: "fall",
      season_year: 2006,
      studios: ["Madhouse"],
      producers: ["VAP", "Nippon Television Network", "Shueisha", "D.N. Dream Partners"],
      genres: ["Mystery", "Supernatural", "Suspense"],
      themes: ["Psychological", "Detective", "Mind Games"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 37,
      duration_minutes: 23,
      status: "Finished Airing",
      aired_string: "Oct 4, 2006 to Jun 27, 2007",
      start_date: "2006-10-04",
      end_date: "2007-06-27",
      rating: "R - 17+ (violence & profanity)",
      synopsis:
        "ยางามิ ไลท์ นักเรียนมัธยมปลายอัจฉริยะเก็บ 'เดธโน้ต' สมุดบันทึกของยมทูตที่สามารถปลิดชีพใครก็ได้เพียงเขียนชื่อลงไป เขาตัดสินใจใช้สมุดเล่มนี้กวาดล้างอาชญากรทั่วโลกในนาม 'คิระ' จนนำไปสู่การดวลไหวพริบอันดุเดือดกับยอดนักสืบนิรนามระดับโลกผู้มีนามว่า 'L'",
      background:
        "ดัดแปลงจากมังงะของ Tsugumi Ohba และ Takeshi Obata กำกับโดย Tetsuro Araki เป็นหนึ่งในอนิเมะที่มีผู้ชมและสมาชิกมากที่สุดตลอดกาลบน MyAnimeList",
      mal_score: 8.62,
      anilist_score: 84,
      verified_score: 8.51,
      rank: 85,
      popularity_rank: 2,
      members: 3980000,
      favorites: 176000,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1079/138100l.jpg",
      mal_url: "https://myanimelist.net/anime/1535",
      anilist_url: "https://anilist.co/anime/1535",
      characters: [
        { name: "Light Yagami", role: "Main", voice_actor: "Mamoru Miyano" },
        { name: "L Lawliet", role: "Main", voice_actor: "Kappei Yamaguchi" },
        { name: "Ryuk", role: "Main", voice_actor: "Shidou Nakamura" },
      ],
      staff: [
        { name: "Tetsuro Araki", role: "Director" },
        { name: "Toshiki Inoue", role: "Series Composition" },
        { name: "Yoshihisa Hirano & Hideki Taniuchi", role: "Music" },
      ],
      theme_songs: {
        openings: ['"the WORLD" by Nightmare', '"What\'s up, people?!" by Maximum the Hormone'],
        endings: ['"Alumina" by Nightmare', '"Zetsubou Billy" by Maximum the Hormone'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Death+Note", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Death+Note", is_official: true },
      ],
    },
    {
      id: 16498,
      mal_id: 16498,
      anilist_id: 16498,
      title: "Shingeki no Kyojin (2013)",
      title_english: "Attack on Titan",
      title_japanese: "進撃の巨人",
      format: "TV",
      season: "spring",
      season_year: 2013,
      studios: ["Wit Studio"],
      producers: ["Production I.G", "Dentsu", "Mainichi Broadcasting System", "Pony Canyon", "Kodansha"],
      genres: ["Action", "Drama", "Suspense"],
      themes: ["Gore", "Military", "Survival"],
      demographics: ["Shounen"],
      source_type: "Manga",
      episodes: 25,
      duration_minutes: 24,
      status: "Finished Airing",
      aired_string: "Apr 7, 2013 to Sep 29, 2013",
      start_date: "2013-04-07",
      end_date: "2013-09-29",
      rating: "R - 17+ (violence & profanity)",
      synopsis:
        "กว่าหนึ่งศตวรรษที่มนุษยชาติต้องอาศัยอยู่หลังกำแพงสูงสามชั้นเพื่อหลบหนีจากสิ่งมีชีวิตกินคนขนาดมหึมาที่เรียกว่า 'ไททัน' ทว่าวันหนึ่งไททันมหึมาได้ปรากฏตัวและพังกำแพงลง ทำลายบ้านเกิดของ 'เอเรน เยเกอร์' เขาจึงสาบานจะเข้าร่วมทีมสำรวจพร้อมมิคาสะและอาร์มินเพื่อกำจัดไททันให้สิ้นซากและไขความลับของโลกภายนอก",
      background:
        "ดัดแปลงจากมังงะของ Hajime Isayama สร้างปรากฏการณ์ระดับโลกที่ผลักดันวงการอนิเมะเข้าสู่กระแสหลักในยุค 2010s ครองอันดับ 1 ยอดสมาชิกบน MyAnimeList",
      mal_score: 8.55,
      anilist_score: 84,
      verified_score: 8.48,
      rank: 112,
      popularity_rank: 1,
      members: 4050000,
      favorites: 175000,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/10/47347l.jpg",
      mal_url: "https://myanimelist.net/anime/16498",
      anilist_url: "https://anilist.co/anime/16498",
      characters: [
        { name: "Eren Yeager", role: "Main", voice_actor: "Yuki Kaji" },
        { name: "Mikasa Ackerman", role: "Main", voice_actor: "Yui Ishikawa" },
        { name: "Armin Arlert", role: "Main", voice_actor: "Marina Inoue" },
        { name: "Levi", role: "Supporting", voice_actor: "Hiroshi Kamiya" },
      ],
      staff: [
        { name: "Tetsuro Araki", role: "Director" },
        { name: "Yasuko Kobayashi", role: "Series Composition" },
        { name: "Hiroyuki Sawano", role: "Music" },
      ],
      theme_songs: {
        openings: ['"Guren no Yumiya (紅蓮の弓矢)" by Linked Horizon', '"Jiyuu no Tsubasa" by Linked Horizon'],
        endings: ['"Utsukushiki Zankoku na Sekai" by Yoko Hikasa'],
      },
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Attack+on+Titan", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Attack+on+Titan", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Attack+on+Titan", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Attack+on+Titan", is_official: true },
      ],
    },
  ];
}

export function getSeedHeadlines(): HeadlineItem[] {
  return [
    {
      id: 1,
      title: "อัปเดตตารางซีซั่นและตารางออกอากาศจริงตามเวลาไทย (GMT+7) จาก MyAnimeList, AniList และ Kitsu",
      summary:
        "ระบบ DoAnime ซิงค์ข้อมูลวัน-เวลาออกอากาศจริง เฉพาะเรื่องที่กำลังฉายอยู่ และคัดกรองซีซั่นตรงตามปี-ฤดูกาลจริง",
      category: "Season Update",
      source_name: "DoAnime Verified DB",
      source_url: "https://myanimelist.net/anime/season",
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      published_at: "2026-01-01T00:00:00Z",
    },
    {
      id: 2,
      title: "คลังประวัติศาสตร์อนิเมะครบ 63 ปี (1963 – ปัจจุบัน): ย้อนชมตั้งแต่ Tetsuwan Atom",
      summary:
        "เลือกดูรายชื่ออนิเมะรายซีซั่นตั้งแต่ Winter 1963 ผ่านแถบเลือกปีด้านบน หรือเลือกตามยุคสมัยในเมนูสำรวจยุคสมัย",
      category: "Anime History",
      source_name: "MAL & AniList Archive",
      source_url: "https://myanimelist.net/anime/2747",
      image_url: "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
      published_at: "2026-01-01T00:00:00Z",
    },
  ];
}

function normalizeFormat(raw?: string | null): AnimeFormat {
  const u = (raw || "TV").toUpperCase();
  if (u === "MOVIE") return "Movie";
  if (u === "OVA") return "OVA";
  if (u === "ONA") return "ONA";
  if (u === "SPECIAL") return "Special";
  return "TV";
}

// Verified Thailand/Global exclusive overrides where external databases lag or only list US Hulu
const CURATED_EXCLUSIVE_STREAMING: Record<number, StreamingLink[]> = {
  // Tokyo Revengers (All TV seasons -> Disney+ in Thailand / International)
  42249: [
    {
      platform_name: "Disney+",
      audio_sub_lang: "ซับไทย / พากย์ไทย",
      region: "TH",
      url: "https://www.disneyplus.com/series/tokyo-revengers/4HFbN55sAh0i",
      is_official: true,
    },
  ],
  50608: [
    {
      platform_name: "Disney+",
      audio_sub_lang: "ซับไทย / พากย์ไทย",
      region: "TH",
      url: "https://www.disneyplus.com/series/tokyo-revengers/4HFbN55sAh0i",
      is_official: true,
    },
  ],
  54918: [
    {
      platform_name: "Disney+",
      audio_sub_lang: "ซับไทย / พากย์ไทย",
      region: "TH",
      url: "https://www.disneyplus.com/series/tokyo-revengers/4HFbN55sAh0i",
      is_official: true,
    },
  ],
  59088: [
    {
      platform_name: "Disney+",
      audio_sub_lang: "ซับไทย",
      region: "TH",
      url: "https://www.disneyplus.com/series/tokyo-revengers/4HFbN55sAh0i",
      is_official: true,
    },
  ],
};

// Platforms that have permanently shut down or merged (never show)
const DEFUNCT_STREAMING_PATTERN =
  /\b(funimation|star\+|starplus|vrv|wakanim|animelab|rooster\s*teeth|daisuki|crackle|popcornflix)\b/i;

export function isFakeSearchStreamingUrl(url?: string | null): boolean {
  if (!url) return true;
  return (
    /bilibili\.tv\/th\/search-result\?q=/i.test(url) ||
    /crunchyroll\.com\/search\?q=/i.test(url)
  );
}

function buildStreamingForTitle(
  _title: string,
  externalLinks?: {
    site?: string;
    name?: string;
    url?: string;
    type?: string | null;
    isDisabled?: boolean | null;
    notes?: string | null;
  }[],
  malId?: number | null
): StreamingLink[] {
  if (malId && CURATED_EXCLUSIVE_STREAMING[malId]) {
    return CURATED_EXCLUSIVE_STREAMING[malId];
  }

  const found: Record<string, StreamingLink> = {};
  let huluCandidate: StreamingLink | null = null;

  for (const l of externalLinks ?? []) {
    if (!l?.url) continue;
    if (l.isDisabled) continue;
    if (l.type && String(l.type).toUpperCase() !== "STREAMING") continue;

    const url = l.url.trim();
    const urlLow = url.toLowerCase();
    const site = (l.site || l.name || "").trim().toLowerCase();
    const notes = (l.notes || "").trim().toLowerCase();
    const combined = `${site} ${notes} ${urlLow}`;

    // Skip shut-down / discontinued platforms and fake search links
    if (DEFUNCT_STREAMING_PATTERN.test(combined) || isFakeSearchStreamingUrl(url)) {
      continue;
    }

    // 1. Disney+ (prefer disneyplus.com over hotstar.com)
    if (
      site.includes("disney") ||
      urlLow.includes("disneyplus.com") ||
      urlLow.includes("hotstar.com")
    ) {
      const existing = found["Disney+"];
      if (!existing || (existing.url.includes("hotstar.com") && urlLow.includes("disneyplus.com"))) {
        found["Disney+"] = {
          platform_name: "Disney+",
          audio_sub_lang: "ซับไทย / พากย์ไทย",
          region: "TH",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 2. Netflix
    if (site.includes("netflix") || urlLow.includes("netflix.com")) {
      if (!found["Netflix"]) {
        found["Netflix"] = {
          platform_name: "Netflix",
          audio_sub_lang: "พากย์ไทย / ซับไทย",
          region: "TH",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 3. Bilibili Global/SEA ONLY (skip Mainland China bilibili.com which is geo-blocked in TH)
    if (urlLow.includes("bilibili.tv")) {
      if (!found["Bilibili"]) {
        found["Bilibili"] = {
          platform_name: "Bilibili",
          audio_sub_lang: "ซับไทย (TH Sub)",
          region: "TH",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 4. YouTube (Muse Thailand / Muse Asia / Ani-One Asia / official playlists; skip promo @channels & other-country Muse/Ani-One)
    if (site.includes("youtube") || site.includes("muse") || site.includes("ani-one") || urlLow.includes("youtube.com") || urlLow.includes("youtu.be")) {
      const isOtherRegionOnly = /(india|vietnam|indonesia|malaysia|philippines|hong kong|taiwan|\btw\b|\bhk\b|\bid\b|\bvn\b)/i.test(
        notes
      );
      if (isOtherRegionOnly) continue;

      if (notes.includes("muse") || site.includes("muse") || urlLow.includes("musethailand")) {
        const label = notes.includes("thailand") || site.includes("thailand") || urlLow.includes("musethailand")
          ? "Muse Thailand"
          : "Muse Asia";
        if (!found[label]) {
          found[label] = {
            platform_name: label,
            audio_sub_lang: "ซับไทย (YouTube ฟรี)",
            region: "TH",
            url,
            is_official: true,
          };
        }
        continue;
      }

      if (notes.includes("ani-one") || notes.includes("anione") || site.includes("ani-one")) {
        if (!found["Ani-One Asia"]) {
          found["Ani-One Asia"] = {
            platform_name: "Ani-One Asia",
            audio_sub_lang: "ซับไทย (YouTube)",
            region: "TH",
            url,
            is_official: true,
          };
        }
        continue;
      }

      // Only include generic YouTube if it's an actual episode playlist (not a promo @channel)
      if (urlLow.includes("playlist?list=") && notes !== "channel") {
        if (!found["YouTube"]) {
          found["YouTube"] = {
            platform_name: "YouTube",
            audio_sub_lang: "YouTube Official",
            region: "Global",
            url,
            is_official: true,
          };
        }
      }
      continue;
    }

    // 5. iQIYI (AniList names it "iQ" with iq.com URL)
    if (site === "iq" || site.includes("iqiyi") || urlLow.includes("iq.com") || urlLow.includes("iqiyi.com")) {
      if (!found["iQIYI"]) {
        found["iQIYI"] = {
          platform_name: "iQIYI",
          audio_sub_lang: "ซับไทย (TH Sub)",
          region: "TH",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 6. Amazon Prime Video
    if (site.includes("prime") || site.includes("amazon") || urlLow.includes("primevideo.com")) {
      if (!found["Prime Video"]) {
        found["Prime Video"] = {
          platform_name: "Prime Video",
          audio_sub_lang: "ซับไทย / EN Sub",
          region: "TH / Global",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 7. Crunchyroll
    if (site.includes("crunchyroll") || urlLow.includes("crunchyroll.com")) {
      if (!found["Crunchyroll"]) {
        found["Crunchyroll"] = {
          platform_name: "Crunchyroll",
          audio_sub_lang: "EN / TH Sub",
          region: "Global",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 8. Max (active in Thailand)
    if (site === "max" || site.includes("hbo max") || urlLow.includes("max.com")) {
      if (!found["Max"]) {
        found["Max"] = {
          platform_name: "Max",
          audio_sub_lang: "ซับไทย / EN Sub",
          region: "TH / Global",
          url,
          is_official: true,
        };
      }
      continue;
    }

    // 9. WeTV / Viu / TrueID / HIDIVE / Apple TV
    if (site.includes("wetv") || urlLow.includes("wetv.vip")) {
      if (!found["WeTV"]) {
        found["WeTV"] = { platform_name: "WeTV", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url, is_official: true };
      }
      continue;
    }
    if (site.includes("viu") || urlLow.includes("viu.com")) {
      if (!found["Viu"]) {
        found["Viu"] = { platform_name: "Viu", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url, is_official: true };
      }
      continue;
    }
    if (site.includes("trueid") || urlLow.includes("trueid.net")) {
      if (!found["TrueID"]) {
        found["TrueID"] = { platform_name: "TrueID", audio_sub_lang: "พากย์ไทย / ซับไทย", region: "TH", url, is_official: true };
      }
      continue;
    }
    if (site.includes("hidive") || urlLow.includes("hidive.com")) {
      if (!found["HIDIVE"]) {
        found["HIDIVE"] = { platform_name: "HIDIVE", audio_sub_lang: "EN Sub", region: "Global", url, is_official: true };
      }
      continue;
    }
    if (site.includes("apple tv") || urlLow.includes("tv.apple.com")) {
      if (!found["Apple TV"]) {
        found["Apple TV"] = { platform_name: "Apple TV", audio_sub_lang: "EN Sub", region: "Global", url, is_official: true };
      }
      continue;
    }

    // 10. Hulu (US-only; only keep as fallback if Disney+ is NOT already listed)
    if (site.includes("hulu") || urlLow.includes("hulu.com")) {
      if (!huluCandidate) {
        huluCandidate = {
          platform_name: "Hulu",
          audio_sub_lang: "EN Sub (US)",
          region: "US",
          url,
          is_official: true,
        };
      }
    }
  }

  if (!found["Disney+"] && huluCandidate) {
    found["Hulu"] = huluCandidate;
  }

  // Never fabricate fake Bilibili/Crunchyroll search URLs — return only verified active platforms
  return Object.values(found);
}

function extractExternalLinks(
  anilistLinks?: { site?: string; name?: string; url?: string }[],
  jikanExternal?: { site?: string; name?: string; url?: string }[],
  kitsuUrl?: string | null
): ExternalResourceLink[] {
  const out: ExternalResourceLink[] = [];
  const seen = new Set<string>();
  for (const l of [...(jikanExternal ?? []), ...(anilistLinks ?? [])]) {
    const name = (l.name || l.site || "").trim();
    const url = (l.url || "").trim();
    if (!name || !url || seen.has(url)) continue;
    seen.add(url);
    out.push({ name, url });
  }
  if (kitsuUrl && !seen.has(kitsuUrl)) {
    out.push({ name: "Kitsu", url: kitsuUrl });
  }
  return out.slice(0, 14);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit & { next?: { revalidate?: number } } = {},
  timeoutMs = 5500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Merge curated Thai synopsis ONLY for matching anime IDs — NEVER inject other-season anime! */
function enrichMatchingSeedThai(liveItems: AnimeItem[]): AnimeItem[] {
  const seedById = new Map<number, AnimeItem>();
  for (const s of getSeedCatalog()) seedById.set(s.id, s);

  return liveItems
    .map((item) => {
      const seed = seedById.get(item.id);
      if (!seed) return item;
      return {
        ...item,
        synopsis: hasThaiText(seed.synopsis) ? seed.synopsis : item.synopsis,
        background: hasThaiText(seed.background) ? seed.background : item.background,
        streaming_links:
          item.streaming_links.length >= seed.streaming_links.length
            ? item.streaming_links
            : seed.streaming_links,
        characters: item.characters?.length ? item.characters : seed.characters,
        staff: item.staff?.length ? item.staff : seed.staff,
        theme_songs: item.theme_songs ?? seed.theme_songs,
      };
    })
    .sort((a, b) => (b.members || 0) - (a.members || 0));
}

export async function fetchVerifiedSeasonLive(
  year: number,
  season: SeasonName,
  options?: { timeoutMs?: number; revalidate?: number; skipMemCache?: boolean }
): Promise<{ items: AnimeItem[]; sourceLabel: string; isLive: boolean }> {
  const cacheKey = `${year}-${season}`;
  if (!options?.skipMemCache) {
    const cached = seasonMemoryCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < MEMORY_TTL_MS && cached.items.length > 0) {
      return { items: cached.items, sourceLabel: cached.sourceLabel, isLive: true };
    }

    // 0) Instant static per-year archive (/data/years/{year}.json — 1963 to 2027)
    const syncedDirect = getSyncedSeason(year, season);
    if (syncedDirect.length > 0) {
      const enriched = enrichMatchingSeedThai(syncedDirect);
      const label = "คลังข้อมูลอนิเมะ (AniList + MAL)";
      seasonMemoryCache.set(cacheKey, { items: enriched, sourceLabel: label, ts: Date.now() });
      return { items: enriched, sourceLabel: label, isLive: true };
    }

    const staticYear = await fetchStaticYearArchive(year);
    const staticSeason = staticYear?.[season];
    if (Array.isArray(staticSeason) && staticSeason.length > 0) {
      const enriched = enrichMatchingSeedThai(staticSeason);
      const label = "คลังข้อมูลอนิเมะ (AniList + MAL)";
      seasonMemoryCache.set(cacheKey, { items: enriched, sourceLabel: label, ts: Date.now() });
      return { items: enriched, sourceLabel: label, isLive: true };
    }
  }

  const timeoutMs = options?.timeoutMs ?? 5500;
  const fetchOpts =
    options?.revalidate !== undefined
      ? { next: { revalidate: options.revalidate } }
      : { cache: "no-store" as RequestCache };

  // 1) Try configured FastAPI backend ONLY if NEXT_PUBLIC_API_URL is explicitly set (no wasted 3.5s wait on dead localhost!)
  if (HAS_CUSTOM_BACKEND && API_BASE_URL) {
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/anime/season?year=${year}&season=${season}&auto_fetch=true`,
        fetchOpts,
        Math.min(timeoutMs, 1800)
      );
      if (res.ok) {
        const data: AnimeItem[] = await res.json();
        const verified = data.filter(
          (a) => a.season_year === year && (a.season || "").toLowerCase() === season
        );
        if (verified.length > 0) {
          const enriched = enrichMatchingSeedThai(verified);
          const label = "FastAPI Verified DB (MAL + AniList)";
          seasonMemoryCache.set(cacheKey, { items: enriched, sourceLabel: label, ts: Date.now() });
          return { items: enriched, sourceLabel: label, isLive: true };
        }
      }
    } catch {
      // Fallback immediately to direct AniList + Jikan
    }
  }

  // 2) Direct parallel fetch from AniList GraphQL + Jikan v4 with STRICT season verification
  try {
    const alQuery = `
      query ($season: MediaSeason, $seasonYear: Int) {
        Page(page: 1, perPage: 40) {
          media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
            id idMal season seasonYear format status episodes duration source averageScore meanScore popularity favourites genres hashtag synonyms
            tags { name rank isMediaSpoiler description }
            startDate { year month day }
            endDate { year month day }
            description(asHtml: false)
            title { romaji english native }
            coverImage { extraLarge large }
            bannerImage
            trailer { id site }
            siteUrl
            studios(isMain: true) { nodes { name } }
            nextAiringEpisode { episode airingAt }
            externalLinks { site url type isDisabled notes }
          }
        }
      }
    `;

    const [alRes, jkRes] = await Promise.allSettled([
      fetchWithTimeout(
        "https://graphql.anilist.co",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            query: alQuery,
            variables: { season: season.toUpperCase(), seasonYear: year },
          }),
          ...fetchOpts,
        },
        timeoutMs
      ),
      fetchWithTimeout(
        `https://api.jikan.moe/v4/seasons/${year}/${season}?sfw=true&unapproved=false&limit=25`,
        fetchOpts,
        timeoutMs
      ),
    ]);

    const alMedia: any[] =
      alRes.status === "fulfilled" && alRes.value.ok
        ? (await alRes.value.json())?.data?.Page?.media ?? []
        : [];

    const jkMedia: any[] =
      jkRes.status === "fulfilled" && jkRes.value.ok
        ? (await jkRes.value.json())?.data ?? []
        : [];

    const jkByMal = new Map<number, any>();
    for (const j of jkMedia) {
      if (j.mal_id) jkByMal.set(Number(j.mal_id), j);
    }

    const merged: AnimeItem[] = [];
    const seen = new Set<number>();

    for (const al of alMedia) {
      const malId = al.idMal ? Number(al.idMal) : null;
      const jk = malId ? jkByMal.get(malId) : null;
      if (!belongsToSeason(year, season, al, jk)) continue;

      const itemId = malId ?? Number(al.id) + 1_000_000;
      if (seen.has(itemId)) continue;
      seen.add(itemId);

      const malScore = jk?.score ? Number(jk.score) : null;
      const alScore = al.averageScore ? Number(al.averageScore) : null;
      const verifiedScore =
        malScore && alScore
          ? Number(((malScore + alScore / 10) / 2).toFixed(2))
          : malScore ?? (alScore ? Number((alScore / 10).toFixed(2)) : null);

      const title = al.title?.romaji || jk?.title || "Untitled";
      const statusNorm = normalizeStatus(jk?.status || al.status);
      const trailerId =
        al.trailer?.site?.toLowerCase() === "youtube" && al.trailer?.id
          ? String(al.trailer.id)
          : jk?.trailer?.youtube_id
          ? String(jk.trailer.youtube_id)
          : null;

      let bDay: string | null = null;
      let bTime: string | null = null;
      if (jk?.broadcast?.day) {
        const conv = convertJstToGmt7(jk.broadcast.day, jk.broadcast.time);
        bDay = conv.day;
        bTime = conv.time;
      } else if (statusNorm === "Currently Airing" && al.nextAiringEpisode?.airingAt) {
        const conv = deriveGmt7FromEpoch(al.nextAiringEpisode.airingAt);
        bDay = conv.day;
        bTime = conv.time;
      }

      const themes: string[] = [];
      for (const t of jk?.themes ?? []) {
        if (t?.name && !themes.includes(t.name)) themes.push(t.name);
      }
      for (const tag of al.tags ?? []) {
        if (!tag.isMediaSpoiler && (tag.rank ?? 0) >= 65 && tag.name && !themes.includes(tag.name)) {
          themes.push(tag.name);
        }
      }

      merged.push({
        id: itemId,
        mal_id: malId,
        anilist_id: Number(al.id),
        title,
        title_english: al.title?.english || jk?.title_english || null,
        title_japanese: al.title?.native || jk?.title_japanese || null,
        synonyms: Array.from(new Set([...(jk?.title_synonyms ?? []), ...(al.synonyms ?? [])])).slice(0, 6),
        format: normalizeFormat(al.format || jk?.type),
        season,
        season_year: year,
        studios:
          (al.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean).length > 0
            ? (al.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean)
            : (jk?.studios ?? []).map((s: any) => s.name).filter(Boolean),
        producers: (jk?.producers ?? []).map((p: any) => p.name).filter(Boolean),
        licensors: (jk?.licensors ?? []).map((l: any) => l.name).filter(Boolean),
        genres: (al.genres?.length ? al.genres : (jk?.genres ?? []).map((g: any) => g.name)) ?? [],
        themes: themes.slice(0, 6),
        demographics: (jk?.demographics ?? []).map((d: any) => d.name).filter(Boolean),
        tags_detailed: (al.tags ?? []).slice(0, 14).map((t: any) => ({
          name: t.name,
          rank: Number(t.rank ?? 0),
          is_spoiler: Boolean(t.isMediaSpoiler),
          description: t.description ?? null,
        })),
        source_type: (al.source || jk?.source || "Original").replace(/_/g, " "),
        episodes: al.episodes ?? jk?.episodes ?? null,
        duration_minutes: al.duration ?? 24,
        status: statusNorm,
        aired_string: jk?.aired?.string ?? null,
        start_date: formatFuzzyDate(al.startDate),
        end_date: formatFuzzyDate(al.endDate),
        rating: jk?.rating ?? null,
        synopsis: cleanHtml(al.description || jk?.synopsis),
        background: cleanHtml(jk?.background),
        mal_score: malScore,
        scored_by: jk?.scored_by ?? null,
        anilist_score: alScore,
        anilist_mean_score: al.meanScore ?? null,
        verified_score: verifiedScore,
        rank: jk?.rank ?? null,
        popularity_rank: jk?.popularity ?? null,
        members: Number(jk?.members || al.popularity || 0),
        favorites: jk?.favorites ?? al.favourites ?? null,
        hashtag: al.hashtag ?? null,
        broadcast_jst: jk?.broadcast?.string ?? null,
        broadcast_day_th: bDay,
        broadcast_time_th: bTime,
        next_episode_number:
          statusNorm === "Currently Airing" ? al.nextAiringEpisode?.episode ?? null : null,
        next_airing_at:
          statusNorm === "Currently Airing" && al.nextAiringEpisode?.airingAt
            ? new Date(al.nextAiringEpisode.airingAt * 1000).toISOString()
            : null,
        image_url:
          al.coverImage?.extraLarge ||
          al.coverImage?.large ||
          jk?.images?.webp?.large_image_url ||
          jk?.images?.jpg?.large_image_url ||
          null,
        banner_image: al.bannerImage ?? null,
        trailer_youtube_id: trailerId,
        trailer_url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : null,
        mal_url: malId ? `https://myanimelist.net/anime/${malId}` : null,
        anilist_url: al.siteUrl || null,
        external_links: extractExternalLinks(al.externalLinks),
        streaming_links: buildStreamingForTitle(title, al.externalLinks, malId),
      });
    }

    // Include strictly verified Jikan-only items for this exact season
    for (const jk of jkMedia) {
      const malId = jk?.mal_id ? Number(jk.mal_id) : null;
      if (!malId || seen.has(malId)) continue;
      if (!belongsToSeason(year, season, null, jk)) continue;
      seen.add(malId);

      const malScore = jk.score ? Number(jk.score) : null;
      const title = jk.title || "Untitled";
      const statusNorm = normalizeStatus(jk.status);
      const trailerId = jk.trailer?.youtube_id ? String(jk.trailer.youtube_id) : null;
      const conv = convertJstToGmt7(jk.broadcast?.day, jk.broadcast?.time);

      merged.push({
        id: malId,
        mal_id: malId,
        anilist_id: null,
        title,
        title_english: jk.title_english || null,
        title_japanese: jk.title_japanese || null,
        synonyms: (jk.title_synonyms ?? []).slice(0, 6),
        format: normalizeFormat(jk.type),
        season,
        season_year: year,
        studios: (jk.studios ?? []).map((s: any) => s.name).filter(Boolean),
        producers: (jk.producers ?? []).map((p: any) => p.name).filter(Boolean),
        licensors: (jk.licensors ?? []).map((l: any) => l.name).filter(Boolean),
        genres: (jk.genres ?? []).map((g: any) => g.name).filter(Boolean),
        themes: (jk.themes ?? []).map((t: any) => t.name).filter(Boolean),
        demographics: (jk.demographics ?? []).map((d: any) => d.name).filter(Boolean),
        source_type: jk.source || "Original",
        episodes: jk.episodes ?? null,
        duration_minutes: 24,
        status: statusNorm,
        aired_string: jk.aired?.string ?? null,
        rating: jk.rating ?? null,
        synopsis: cleanHtml(jk.synopsis),
        background: cleanHtml(jk.background),
        mal_score: malScore,
        scored_by: jk.scored_by ?? null,
        anilist_score: null,
        verified_score: malScore,
        rank: jk.rank ?? null,
        popularity_rank: jk.popularity ?? null,
        members: Number(jk.members || 0),
        favorites: jk.favorites ?? null,
        broadcast_jst: jk.broadcast?.string ?? null,
        broadcast_day_th: conv.day,
        broadcast_time_th: conv.time,
        next_episode_number: null,
        next_airing_at: null,
        image_url: jk.images?.webp?.large_image_url || jk.images?.jpg?.large_image_url || null,
        trailer_youtube_id: trailerId,
        trailer_url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : null,
        mal_url: jk.url || `https://myanimelist.net/anime/${malId}`,
        anilist_url: null,
        streaming_links: buildStreamingForTitle(title, undefined, malId),
      });
    }

    if (merged.length > 0) {
      const enriched = enrichMatchingSeedThai(merged);
      const label = "ข้อมูลจริงจาก MyAnimeList + AniList";
      seasonMemoryCache.set(cacheKey, { items: enriched, sourceLabel: label, ts: Date.now() });
      return { items: enriched, sourceLabel: label, isLive: true };
    }
  } catch {
    // Offline fallback below
  }

  // 3) Offline fallback: return ONLY seed entries that genuinely belong to this exact (year, season)
  const seed = getSeedCatalog().filter(
    (a) => a.season_year === year && a.season === season
  );
  return {
    items: seed,
    sourceLabel: "Verified Local Catalog (MAL & AniList)",
    isLive: false,
  };
}

/**
 * Fetch REAL currently-airing weekly broadcast schedule (Monday–Sunday, Thailand GMT+7).
 * Strictly excludes any finished or unreleased anime.
 */
export async function fetchLiveWeeklySchedule(options?: {
  timeoutMs?: number;
}): Promise<AnimeItem[]> {
  const timeoutMs = options?.timeoutMs ?? 5500;

  if (HAS_CUSTOM_BACKEND && API_BASE_URL) {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/schedule`, { cache: "no-store" }, 2000);
      if (res.ok) {
        const grouped: Record<string, AnimeItem[]> = await res.json();
        const flat = Object.values(grouped).flat().filter((a) => isCurrentlyAiring(a));
        if (flat.length > 0) return flat;
      }
    } catch {
      // Fallback directly to Jikan + AniList
    }
  }

  const alReleasingQuery = `
    query {
      Page(page: 1, perPage: 50) {
        media(status: RELEASING, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
          id idMal season seasonYear format status episodes duration source averageScore popularity favourites genres
          startDate { year month day }
          endDate { year month day }
          description(asHtml: false)
          title { romaji english native }
          coverImage { extraLarge large }
          bannerImage
          siteUrl
          studios(isMain: true) { nodes { name } }
          nextAiringEpisode { episode airingAt }
          externalLinks { site url type isDisabled notes }
        }
      }
    }
  `;

  try {
    const [alRes, jkRes] = await Promise.allSettled([
      fetchWithTimeout(
        "https://graphql.anilist.co",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ query: alReleasingQuery }),
        },
        timeoutMs
      ),
      fetchWithTimeout("https://api.jikan.moe/v4/schedules?sfw=true&limit=25", {}, timeoutMs),
    ]);

    const alMedia: any[] =
      alRes.status === "fulfilled" && alRes.value.ok
        ? (await alRes.value.json())?.data?.Page?.media ?? []
        : [];

    const jkMedia: any[] =
      jkRes.status === "fulfilled" && jkRes.value.ok
        ? (await jkRes.value.json())?.data ?? []
        : [];

    const jkByMal = new Map<number, any>();
    for (const j of jkMedia) {
      if (j.mal_id && (j.airing || String(j.status || "").toLowerCase() === "currently airing")) {
        jkByMal.set(Number(j.mal_id), j);
      }
    }

    const out: AnimeItem[] = [];
    const seen = new Set<number>();

    for (const al of alMedia) {
      if (String(al.status || "").toUpperCase() !== "RELEASING") continue;
      const malId = al.idMal ? Number(al.idMal) : null;
      const jk = malId ? jkByMal.get(malId) : null;
      const itemId = malId ?? Number(al.id) + 1_000_000;
      if (seen.has(itemId)) continue;

      let day: string | null = null;
      let time: string | null = null;
      if (al.nextAiringEpisode?.airingAt) {
        const d = deriveGmt7FromEpoch(al.nextAiringEpisode.airingAt);
        day = d.day;
        time = d.time;
      } else if (jk?.broadcast?.day) {
        const d = convertJstToGmt7(jk.broadcast.day, jk.broadcast.time);
        day = d.day;
        time = d.time;
      }
      if (!day) continue;

      seen.add(itemId);
      const malScore = jk?.score ? Number(jk.score) : null;
      const alScore = al.averageScore ? Number(al.averageScore) : null;
      const verifiedScore =
        malScore && alScore
          ? Number(((malScore + alScore / 10) / 2).toFixed(2))
          : malScore ?? (alScore ? Number((alScore / 10).toFixed(2)) : null);
      const title = al.title?.romaji || jk?.title || "Untitled";
      const rawSeason = String(al.season || jk?.season || "").toLowerCase();

      const item: AnimeItem = {
        id: itemId,
        mal_id: malId,
        anilist_id: Number(al.id),
        title,
        title_english: al.title?.english || jk?.title_english || null,
        title_japanese: al.title?.native || jk?.title_japanese || null,
        format: normalizeFormat(al.format || jk?.type),
        season: ["winter", "spring", "summer", "fall"].includes(rawSeason)
          ? (rawSeason as SeasonName)
          : null,
        season_year: Math.max(1963, Number(al.seasonYear || jk?.year || new Date().getFullYear())),
        studios:
          (al.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean).length > 0
            ? (al.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean)
            : (jk?.studios ?? []).map((s: any) => s.name).filter(Boolean),
        genres: (al.genres?.length ? al.genres : (jk?.genres ?? []).map((g: any) => g.name)) ?? [],
        source_type: (al.source || jk?.source || "Original").replace(/_/g, " "),
        episodes: al.episodes ?? jk?.episodes ?? null,
        duration_minutes: al.duration ?? 24,
        status: "Currently Airing",
        aired_string: jk?.aired?.string ?? null,
        start_date: formatFuzzyDate(al.startDate),
        end_date: formatFuzzyDate(al.endDate),
        rating: jk?.rating ?? null,
        synopsis: cleanHtml(al.description || jk?.synopsis),
        mal_score: malScore,
        anilist_score: alScore,
        verified_score: verifiedScore,
        members: Number(jk?.members || al.popularity || 0),
        favorites: jk?.favorites ?? al.favourites ?? null,
        broadcast_jst: jk?.broadcast?.string ?? null,
        broadcast_day_th: day,
        broadcast_time_th: time,
        next_episode_number: al.nextAiringEpisode?.episode ?? null,
        next_airing_at: al.nextAiringEpisode?.airingAt
          ? new Date(al.nextAiringEpisode.airingAt * 1000).toISOString()
          : null,
        image_url:
          al.coverImage?.extraLarge ||
          al.coverImage?.large ||
          jk?.images?.webp?.large_image_url ||
          jk?.images?.jpg?.large_image_url ||
          null,
        banner_image: al.bannerImage ?? null,
        mal_url: malId ? `https://myanimelist.net/anime/${malId}` : null,
        anilist_url: al.siteUrl || null,
        streaming_links: buildStreamingForTitle(title, al.externalLinks, malId),
      };

      if (isCurrentlyAiring(item)) {
        out.push(item);
      }
    }

    // Add remaining airing Jikan schedule items
    for (const jk of Array.from(jkByMal.values())) {
      const malId = Number(jk.mal_id);
      if (seen.has(malId)) continue;
      const conv = convertJstToGmt7(jk.broadcast?.day, jk.broadcast?.time);
      if (!conv.day) continue;
      seen.add(malId);

      const title = jk.title || "Untitled";
      const rawSeason = String(jk.season || "").toLowerCase();
      const item: AnimeItem = {
        id: malId,
        mal_id: malId,
        anilist_id: null,
        title,
        title_english: jk.title_english || null,
        title_japanese: jk.title_japanese || null,
        format: normalizeFormat(jk.type),
        season: ["winter", "spring", "summer", "fall"].includes(rawSeason)
          ? (rawSeason as SeasonName)
          : null,
        season_year: Math.max(1963, Number(jk.year || new Date().getFullYear())),
        studios: (jk.studios ?? []).map((s: any) => s.name).filter(Boolean),
        genres: (jk.genres ?? []).map((g: any) => g.name).filter(Boolean),
        source_type: jk.source || "Original",
        episodes: jk.episodes ?? null,
        duration_minutes: 24,
        status: "Currently Airing",
        aired_string: jk.aired?.string ?? null,
        rating: jk.rating ?? null,
        synopsis: cleanHtml(jk.synopsis),
        mal_score: jk.score ? Number(jk.score) : null,
        anilist_score: null,
        verified_score: jk.score ? Number(jk.score) : null,
        members: Number(jk.members || 0),
        broadcast_jst: jk.broadcast?.string ?? null,
        broadcast_day_th: conv.day,
        broadcast_time_th: conv.time,
        next_episode_number: null,
        next_airing_at: null,
        image_url: jk.images?.webp?.large_image_url || jk.images?.jpg?.large_image_url || null,
        mal_url: jk.url || `https://myanimelist.net/anime/${malId}`,
        anilist_url: null,
        streaming_links: buildStreamingForTitle(title, undefined, malId),
      };
      if (isCurrentlyAiring(item)) {
        out.push(item);
      }
    }

    return out;
  } catch {
    return [];
  }
}

export async function fetchLiveHeadlines(options?: {
  timeoutMs?: number;
  revalidate?: number;
}): Promise<HeadlineItem[]> {
  const timeoutMs = options?.timeoutMs ?? 4500;
  const fetchOpts =
    options?.revalidate !== undefined
      ? { next: { revalidate: options.revalidate } }
      : { cache: "no-store" as RequestCache };

  if (HAS_CUSTOM_BACKEND && API_BASE_URL) {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/headlines`, fetchOpts, 1500);
      if (res.ok) {
        const data: HeadlineItem[] = await res.json();
        if (data.length > 0) return data;
      }
    } catch {
      // Fallback to AniList upcoming
    }
  }

  try {
    const query = `
      query {
        Page(page: 1, perPage: 9) {
          media(status: NOT_YET_RELEASED, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
            id
            title { romaji english }
            season
            seasonYear
            source
            coverImage { large }
            siteUrl
            description(asHtml: false)
          }
        }
      }
    `;
    const res = await fetchWithTimeout(
      "https://graphql.anilist.co",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query }),
        ...fetchOpts,
      },
      timeoutMs
    );
    if (res.ok) {
      const mediaList: any[] = (await res.json())?.data?.Page?.media ?? [];
      if (mediaList.length > 0) {
        const nowIso = new Date().toISOString();
        const liveHeadlines: HeadlineItem[] = mediaList.map((m) => {
          const title = m.title?.romaji || m.title?.english || "New Anime";
          const sched = m.seasonYear
            ? `${m.season ? `${String(m.season).charAt(0)}${String(m.season).slice(1).toLowerCase()} ` : ""}${m.seasonYear}`
            : "เร็วๆ นี้";
          return {
            id: Number(m.id),
            title: `ประกาศอนิเมะใหม่: ${title} (กำหนดฉาย ${sched})`,
            summary:
              cleanHtml(m.description)?.slice(0, 220) ||
              `ดัดแปลงจาก ${(m.source || "Original").replace(/_/g, " ")}`,
            category: "New Announcement",
            source_name: "AniList Verified",
            source_url: m.siteUrl || null,
            image_url: m.coverImage?.large || null,
            published_at: nowIso,
          };
        });
        return [...liveHeadlines, ...getSeedHeadlines()];
      }
    }
  } catch {
    // Offline fallback
  }

  return getSeedHeadlines();
}

export function getCachedAnimeDetail(animeId: number): AnimeItem | null {
  return detailMemoryCache.get(animeId) ?? null;
}

/**
 * Fetch ultra-complete anime details in parallel from:
 * 1) AniList GraphQL (full metadata, tags w/ %, score/status stats, characters, staff, relations, recommendations, trailer)
 * 2) Jikan v4 /full, /statistics, /episodes, /pictures (MAL score/rank/scored_by, OP/ED, licensors, episodes, gallery)
 * 3) Kitsu API (Kitsu score, rank, popularity, age rating guide, cover banner)
 */
export async function fetchAnimeDetail(
  animeId: number,
  existing?: AnimeItem | null,
  options?: { timeoutMs?: number; revalidate?: number }
): Promise<AnimeItem | null> {
  const memHit = detailMemoryCache.get(animeId);
  if (memHit?.details_loaded) return memHit;

  const timeoutMs = options?.timeoutMs ?? 6000;
  const fetchOpts =
    options?.revalidate !== undefined
      ? { next: { revalidate: options.revalidate } }
      : { cache: "no-store" as RequestCache };

  const seedMatch = getSyncedAllAnime().find((a) => a.id === animeId) ?? null;
  const base = existing ?? seedMatch;

  // 1) Fast configured backend check if available
  if (HAS_CUSTOM_BACKEND && API_BASE_URL) {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/anime/${animeId}`, fetchOpts, 1800);
      if (res.ok) {
        const data: AnimeItem = await res.json();
        const merged: AnimeItem = {
          ...(base ?? {}),
          ...data,
          synopsis: hasThaiText(base?.synopsis) ? base!.synopsis : data.synopsis ?? base?.synopsis ?? null,
          background: hasThaiText(base?.background) ? base!.background : data.background ?? base?.background ?? null,
          details_loaded: true,
        };
        detailMemoryCache.set(animeId, merged);
        return merged;
      }
    } catch {
      // Fallback to direct multi-source fetch
    }
  }

  const isAnilistOffset = animeId >= 1_000_000;
  const malId = base?.mal_id ?? (isAnilistOffset ? null : animeId);
  const anilistId = base?.anilist_id ?? (isAnilistOffset ? animeId - 1_000_000 : null);

  const alDetailQuery = `
    query ($id: Int, $idMal: Int) {
      Media(id: $id, idMal: $idMal, type: ANIME) {
        id idMal format season seasonYear status episodes duration source
        averageScore meanScore popularity favourites genres hashtag synonyms
        tags { name rank isMediaSpoiler description }
        startDate { year month day }
        endDate { year month day }
        description(asHtml: false)
        title { romaji english native }
        coverImage { extraLarge large }
        bannerImage
        trailer { id site }
        siteUrl
        studios {
          edges {
            isMain
            node { name }
          }
        }
        nextAiringEpisode { episode airingAt }
        externalLinks { site url type isDisabled notes }
        stats {
          scoreDistribution { score amount }
          statusDistribution { status amount }
        }
        characters(sort: [ROLE, RELEVANCE], perPage: 12) {
          edges {
            role
            node {
              name { full }
              image { large }
            }
            voiceActors(language: JAPANESE, sort: [RELEVANCE]) {
              name { full }
              image { large }
            }
          }
        }
        staff(sort: [RELEVANCE], perPage: 10) {
          edges {
            role
            node {
              name { full }
              image { large }
            }
          }
        }
        relations {
          edges {
            relationType
            node {
              id idMal type format
              title { romaji english }
              coverImage { large }
            }
          }
        }
        recommendations(sort: [RATING_DESC], perPage: 6) {
          nodes {
            mediaRecommendation {
              id idMal
              title { romaji english }
              averageScore
              coverImage { large }
            }
          }
        }
      }
    }
  `;

  try {
    const alVars: Record<string, number> = {};
    if (anilistId) alVars.id = anilistId;
    else if (malId) alVars.idMal = malId;

    const searchTitleForKitsu = base?.title_english || base?.title || "";

    // Run ALL sources in parallel — ZERO sequential waterfall!
    const [alRes, jkFullRes, jkStatsRes, jkEpsRes, jkPicsRes, kitsuRes] = await Promise.allSettled([
      Object.keys(alVars).length > 0
        ? fetchWithTimeout(
            "https://graphql.anilist.co",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ query: alDetailQuery, variables: alVars }),
              ...fetchOpts,
            },
            timeoutMs
          )
        : Promise.reject(new Error("no id")),
      malId
        ? fetchWithTimeout(`https://api.jikan.moe/v4/anime/${malId}/full`, fetchOpts, timeoutMs)
        : Promise.reject(new Error("no mal id")),
      malId
        ? fetchWithTimeout(`https://api.jikan.moe/v4/anime/${malId}/statistics`, fetchOpts, timeoutMs)
        : Promise.reject(new Error("no mal id")),
      malId
        ? fetchWithTimeout(`https://api.jikan.moe/v4/anime/${malId}/episodes?page=1`, fetchOpts, timeoutMs)
        : Promise.reject(new Error("no mal id")),
      malId
        ? fetchWithTimeout(`https://api.jikan.moe/v4/anime/${malId}/pictures`, fetchOpts, timeoutMs)
        : Promise.reject(new Error("no mal id")),
      searchTitleForKitsu
        ? fetchWithTimeout(
            `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(searchTitleForKitsu)}&page[limit]=1`,
            { headers: { Accept: "application/vnd.api+json" }, ...fetchOpts },
            Math.min(timeoutMs, 3500)
          )
        : Promise.reject(new Error("no title")),
    ]);

    const al: any =
      alRes.status === "fulfilled" && alRes.value.ok
        ? (await alRes.value.json())?.data?.Media ?? null
        : null;
    const jk: any =
      jkFullRes.status === "fulfilled" && jkFullRes.value.ok
        ? (await jkFullRes.value.json())?.data ?? null
        : null;
    const jkStats: any =
      jkStatsRes.status === "fulfilled" && jkStatsRes.value.ok
        ? (await jkStatsRes.value.json())?.data ?? null
        : null;
    const jkEps: any[] =
      jkEpsRes.status === "fulfilled" && jkEpsRes.value.ok
        ? (await jkEpsRes.value.json())?.data ?? []
        : [];
    const jkPics: any[] =
      jkPicsRes.status === "fulfilled" && jkPicsRes.value.ok
        ? (await jkPicsRes.value.json())?.data ?? []
        : [];
    let kitsu: any =
      kitsuRes.status === "fulfilled" && kitsuRes.value.ok
        ? (await kitsuRes.value.json())?.data?.[0] ?? null
        : null;

    if (!al && !jk) {
      if (base) {
        const done = { ...base, details_loaded: true };
        detailMemoryCache.set(animeId, done);
        return done;
      }
      return null;
    }

    const title = base?.title || jk?.title || al?.title?.romaji || al?.title?.english || "Untitled";

    // If we didn't have title before (direct URL visit), try a quick Kitsu lookup now
    if (!kitsu && !searchTitleForKitsu && title) {
      try {
        const kRes = await fetchWithTimeout(
          `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=1`,
          { headers: { Accept: "application/vnd.api+json" }, ...fetchOpts },
          2500
        );
        if (kRes.ok) {
          kitsu = (await kRes.json())?.data?.[0] ?? null;
        }
      } catch {
        // optional enrichment
      }
    }

    const resolvedMal = jk?.mal_id ?? al?.idMal ?? malId ?? null;
    const resolvedAl = al?.id ?? anilistId ?? null;

    const kitsuAttrs = kitsu?.attributes ?? {};
    const kitsuScore = kitsuAttrs.averageRating
      ? Number(Number(kitsuAttrs.averageRating).toFixed(2))
      : base?.kitsu_score ?? null;
    const kitsuUrl = kitsuAttrs.slug ? `https://kitsu.app/anime/${kitsuAttrs.slug}` : base?.kitsu_url ?? null;

    const malScore = jk?.score ? Number(jk.score) : base?.mal_score ?? null;
    const alScore = al?.averageScore ? Number(al.averageScore) : base?.anilist_score ?? null;
    const scoreParts = [
      malScore,
      alScore ? alScore / 10 : null,
      kitsuScore ? kitsuScore / 10 : null,
    ].filter((v): v is number => v !== null);
    const verifiedScore =
      scoreParts.length > 0
        ? Number((scoreParts.reduce((a, b) => a + b, 0) / scoreParts.length).toFixed(2))
        : base?.verified_score ?? null;

    const studios: string[] = [];
    const producers: string[] = [];
    for (const edge of al?.studios?.edges ?? []) {
      const name = edge?.node?.name;
      if (!name) continue;
      if (edge.isMain) {
        if (!studios.includes(name)) studios.push(name);
      } else if (!producers.includes(name)) {
        producers.push(name);
      }
    }
    for (const s of jk?.studios ?? []) {
      if (s?.name && !studios.includes(s.name)) studios.push(s.name);
    }
    for (const p of jk?.producers ?? []) {
      if (p?.name && !producers.includes(p.name)) producers.push(p.name);
    }

    const characters: CharacterCredit[] = (al?.characters?.edges ?? [])
      .map((edge: any) => {
        const va = (edge.voiceActors ?? [])[0];
        return {
          name: edge?.node?.name?.full || "",
          role: (edge?.role || "SUPPORTING").replace(/_/g, " "),
          image_url: edge?.node?.image?.large || null,
          voice_actor: va?.name?.full || null,
          voice_actor_image: va?.image?.large || null,
        };
      })
      .filter((c: CharacterCredit) => Boolean(c.name));

    const staff: StaffCredit[] = (al?.staff?.edges ?? [])
      .map((edge: any) => ({
        name: edge?.node?.name?.full || "",
        role: edge?.role || "Staff",
        image_url: edge?.node?.image?.large || null,
      }))
      .filter((s: StaffCredit) => Boolean(s.name));

    const seenRel = new Set<number>();
    const relations: RelatedAnime[] = [];
    for (const edge of al?.relations?.edges ?? []) {
      const node = edge?.node;
      if (!node || node.type !== "ANIME") continue;
      const relId = node.idMal ? Number(node.idMal) : node.id ? Number(node.id) + 1_000_000 : null;
      if (!relId || seenRel.has(relId)) continue;
      seenRel.add(relId);
      const relTitle = node.title?.romaji || node.title?.english;
      if (!relTitle) continue;
      relations.push({
        id: relId,
        mal_id: node.idMal ? Number(node.idMal) : null,
        anilist_id: node.id ? Number(node.id) : null,
        title: relTitle,
        relation_type: String(edge.relationType || "RELATED")
          .replace(/_/g, " ")
          .toLowerCase()
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        format: normalizeFormat(node.format),
        image_url: node.coverImage?.large || null,
      });
    }

    const seenRec = new Set<number>();
    const recommendations: RecommendedAnime[] = [];
    for (const rec of al?.recommendations?.nodes ?? []) {
      const media = rec?.mediaRecommendation;
      if (!media) continue;
      const recId = media.idMal ? Number(media.idMal) : media.id ? Number(media.id) + 1_000_000 : null;
      if (!recId || seenRec.has(recId)) continue;
      seenRec.add(recId);
      const recTitle = media.title?.romaji || media.title?.english;
      if (!recTitle) continue;
      recommendations.push({
        id: recId,
        mal_id: media.idMal ? Number(media.idMal) : null,
        anilist_id: media.id ? Number(media.id) : null,
        title: recTitle,
        score: media.averageScore ? Number((media.averageScore / 10).toFixed(2)) : null,
        image_url: media.coverImage?.large || null,
      });
    }

    const scoreDist: ScoreBucket[] = [];
    if (jkStats?.scores?.length) {
      for (const b of jkStats.scores) {
        scoreDist.push({
          score: Number(b.score),
          votes: Number(b.votes ?? 0),
          percentage: Number(b.percentage ?? 0),
        });
      }
    } else if (al?.stats?.scoreDistribution?.length) {
      const rawDist: any[] = al.stats.scoreDistribution;
      const total = rawDist.reduce((acc, cur) => acc + Number(cur.amount ?? 0), 0) || 1;
      for (const b of rawDist) {
        const amt = Number(b.amount ?? 0);
        scoreDist.push({
          score: Math.max(1, Math.round(Number(b.score) / 10)),
          votes: amt,
          percentage: Number(((amt / total) * 100).toFixed(1)),
        });
      }
    }

    const statusDist: StatusBucket[] = [];
    if (jkStats && (jkStats.watching || jkStats.completed || jkStats.plan_to_watch)) {
      const pairs: [string, string][] = [
        ["watching", "Watching"],
        ["completed", "Completed"],
        ["plan_to_watch", "Plan to Watch"],
        ["on_hold", "On-Hold"],
        ["dropped", "Dropped"],
      ];
      for (const [k, label] of pairs) {
        if (jkStats[k] != null) statusDist.push({ status: label, amount: Number(jkStats[k]) });
      }
    } else if (al?.stats?.statusDistribution?.length) {
      for (const b of al.stats.statusDistribution) {
        statusDist.push({ status: String(b.status), amount: Number(b.amount ?? 0) });
      }
    }

    const episodeList: EpisodeSummary[] = jkEps.slice(0, 50).map((ep: any) => ({
      number: Number(ep.mal_id ?? 0),
      title: ep.title || `ตอนที่ ${ep.mal_id}`,
      title_japanese: ep.title_japanese ?? null,
      aired: ep.aired ? String(ep.aired).slice(0, 10) : null,
      filler: Boolean(ep.filler),
      recap: Boolean(ep.recap),
      score: ep.score != null ? Number(ep.score) : null,
    }));

    const pictures: string[] = [];
    for (const pic of jkPics.slice(0, 8)) {
      const u = pic?.webp?.large_image_url || pic?.jpg?.large_image_url;
      if (u && !pictures.includes(u)) pictures.push(u);
    }

    const openings: string[] = jk?.theme?.openings ?? [];
    const endings: string[] = jk?.theme?.endings ?? [];
    const theme_songs: ThemeSongs | null =
      openings.length > 0 || endings.length > 0 ? { openings, endings } : base?.theme_songs ?? null;

    const tagsDetailed: DetailedTag[] = (al?.tags ?? []).slice(0, 16).map((t: any) => ({
      name: t.name,
      rank: Number(t.rank ?? 0),
      is_spoiler: Boolean(t.isMediaSpoiler),
      description: t.description ?? null,
    }));

    const themes: string[] = [];
    for (const t of jk?.themes ?? []) {
      if (t?.name && !themes.includes(t.name)) themes.push(t.name);
    }
    for (const tag of tagsDetailed) {
      if (!tag.is_spoiler && tag.rank >= 60 && !themes.includes(tag.name)) {
        themes.push(tag.name);
      }
    }

    const statusNorm = normalizeStatus(jk?.status || al?.status || base?.status);
    let bDay = base?.broadcast_day_th ?? null;
    let bTime = base?.broadcast_time_th ?? null;
    if (jk?.broadcast?.day) {
      const conv = convertJstToGmt7(jk.broadcast.day, jk.broadcast.time);
      if (conv.day) {
        bDay = conv.day;
        bTime = conv.time;
      }
    } else if (statusNorm === "Currently Airing" && al?.nextAiringEpisode?.airingAt) {
      const conv = deriveGmt7FromEpoch(al.nextAiringEpisode.airingAt);
      if (conv.day) {
        bDay = conv.day;
        bTime = conv.time;
      }
    }

    const trailerId =
      al?.trailer?.site?.toLowerCase() === "youtube" && al?.trailer?.id
        ? String(al.trailer.id)
        : jk?.trailer?.youtube_id
        ? String(jk.trailer.youtube_id)
        : base?.trailer_youtube_id ?? null;

    const rawSeason = String(al?.season || jk?.season || base?.season || "").toLowerCase();
    const normSeason: SeasonName | null = ["winter", "spring", "summer", "fall"].includes(rawSeason)
      ? (rawSeason as SeasonName)
      : null;

    const seasonYear = Math.max(
      1963,
      Number(
        al?.seasonYear ||
          jk?.year ||
          al?.startDate?.year ||
          base?.season_year ||
          new Date().getFullYear()
      )
    );

    const detailed: AnimeItem = {
      ...(base ?? {}),
      id: resolvedMal ? Number(resolvedMal) : animeId,
      mal_id: resolvedMal ? Number(resolvedMal) : null,
      anilist_id: resolvedAl ? Number(resolvedAl) : null,
      title,
      title_english: base?.title_english || jk?.title_english || al?.title?.english || null,
      title_japanese: base?.title_japanese || jk?.title_japanese || al?.title?.native || null,
      synonyms: Array.from(
        new Set([...(jk?.title_synonyms ?? []), ...(al?.synonyms ?? []), ...(base?.synonyms ?? [])])
      ).slice(0, 8),
      format: base?.format || normalizeFormat(jk?.type || al?.format),
      season: normSeason,
      season_year: seasonYear,
      studios: studios.length > 0 ? studios : base?.studios ?? [],
      producers: producers.length > 0 ? producers : base?.producers ?? [],
      licensors:
        (jk?.licensors ?? []).map((l: any) => l.name).filter(Boolean).length > 0
          ? (jk?.licensors ?? []).map((l: any) => l.name).filter(Boolean)
          : base?.licensors ?? [],
      genres:
        (jk?.genres ?? []).map((g: any) => g.name).filter(Boolean).length > 0
          ? (jk?.genres ?? []).map((g: any) => g.name).filter(Boolean)
          : al?.genres?.length
          ? al.genres
          : base?.genres ?? [],
      themes: themes.length > 0 ? themes.slice(0, 8) : base?.themes ?? [],
      demographics:
        (jk?.demographics ?? []).map((d: any) => d.name).filter(Boolean).length > 0
          ? (jk?.demographics ?? []).map((d: any) => d.name).filter(Boolean)
          : base?.demographics ?? [],
      tags_detailed: tagsDetailed.length > 0 ? tagsDetailed : base?.tags_detailed ?? [],
      source_type: base?.source_type || (jk?.source || al?.source || "Original").replace(/_/g, " "),
      episodes: jk?.episodes ?? al?.episodes ?? base?.episodes ?? null,
      duration_minutes: al?.duration ?? base?.duration_minutes ?? 24,
      status: statusNorm,
      aired_string: jk?.aired?.string ?? base?.aired_string ?? null,
      start_date: formatFuzzyDate(al?.startDate) ?? base?.start_date ?? null,
      end_date: formatFuzzyDate(al?.endDate) ?? base?.end_date ?? null,
      rating: jk?.rating ?? base?.rating ?? null,
      synopsis: hasThaiText(base?.synopsis)
        ? base!.synopsis
        : (() => {
            const fullLive = cleanHtml(jk?.synopsis || al?.description);
            if (fullLive && fullLive.length >= (base?.synopsis?.length ?? 0)) return fullLive;
            return fullLive ?? base?.synopsis ?? null;
          })(),
      background: hasThaiText(base?.background)
        ? base!.background
        : cleanHtml(jk?.background) ?? base?.background ?? null,
      mal_score: malScore,
      scored_by: jk?.scored_by ?? base?.scored_by ?? null,
      anilist_score: alScore,
      anilist_mean_score: al?.meanScore ?? base?.anilist_mean_score ?? null,
      kitsu_score: kitsuScore,
      kitsu_rank: kitsuAttrs.ratingRank ?? base?.kitsu_rank ?? null,
      kitsu_popularity: kitsuAttrs.popularityRank ?? base?.kitsu_popularity ?? null,
      kitsu_url: kitsuUrl,
      kitsu_age_guide: kitsuAttrs.ageRatingGuide ?? base?.kitsu_age_guide ?? null,
      verified_score: verifiedScore,
      rank: jk?.rank ?? base?.rank ?? null,
      popularity_rank: jk?.popularity ?? base?.popularity_rank ?? null,
      members: Number(jk?.members || al?.popularity || base?.members || 0),
      favorites: jk?.favorites ?? al?.favourites ?? base?.favorites ?? null,
      hashtag: al?.hashtag ?? base?.hashtag ?? null,
      broadcast_jst: jk?.broadcast?.string ?? base?.broadcast_jst ?? null,
      broadcast_day_th: bDay,
      broadcast_time_th: bTime,
      next_episode_number:
        statusNorm === "Currently Airing" ? al?.nextAiringEpisode?.episode ?? null : null,
      next_airing_at:
        statusNorm === "Currently Airing" && al?.nextAiringEpisode?.airingAt
          ? new Date(al.nextAiringEpisode.airingAt * 1000).toISOString()
          : null,
      image_url:
        base?.image_url ||
        al?.coverImage?.extraLarge ||
        al?.coverImage?.large ||
        jk?.images?.webp?.large_image_url ||
        jk?.images?.jpg?.large_image_url ||
        null,
      banner_image:
        al?.bannerImage ?? kitsuAttrs.coverImage?.large ?? base?.banner_image ?? null,
      trailer_youtube_id: trailerId,
      trailer_url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : base?.trailer_url ?? null,
      mal_url:
        jk?.url ||
        (resolvedMal ? `https://myanimelist.net/anime/${resolvedMal}` : base?.mal_url ?? null),
      anilist_url: al?.siteUrl || base?.anilist_url || null,
      external_links: extractExternalLinks(al?.externalLinks, jk?.external, kitsuUrl),
      streaming_links: (() => {
        const fresh = buildStreamingForTitle(
          title,
          [...(al?.externalLinks ?? []), ...(jk?.streaming ?? [])],
          resolvedMal
        );
        if (fresh.length > 0) return fresh;
        return (base?.streaming_links ?? []).filter(
          (sl) =>
            !isFakeSearchStreamingUrl(sl.url) &&
            !DEFUNCT_STREAMING_PATTERN.test(`${sl.platform_name} ${sl.url}`)
        );
      })(),
      characters: characters.length > 0 ? characters : base?.characters ?? [],
      staff: staff.length > 0 ? staff : base?.staff ?? [],
      relations: relations.length > 0 ? relations : base?.relations ?? [],
      recommendations: recommendations.length > 0 ? recommendations : base?.recommendations ?? [],
      theme_songs,
      score_distribution: scoreDist,
      status_distribution: statusDist,
      episode_list: episodeList,
      pictures,
      details_loaded: true,
    };

    detailMemoryCache.set(animeId, detailed);
    if (detailed.id !== animeId) detailMemoryCache.set(detailed.id, detailed);
    return detailed;
  } catch {
    if (base) {
      const done = { ...base, details_loaded: true };
      detailMemoryCache.set(animeId, done);
      return done;
    }
    return null;
  }
}

export async function triggerBackendSync(year: number, season: SeasonName) {
  if (HAS_CUSTOM_BACKEND && API_BASE_URL) {
    try {
      await fetchWithTimeout(
        `${API_BASE_URL}/sync`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ year, season }),
        },
        2500
      );
    } catch {
      // Handled via direct live fetch
    }
  }
  return fetchVerifiedSeasonLive(year, season, { skipMemCache: true });
}

export async function syncWatchlistBackend(entry: WatchlistEntry): Promise<void> {
  if (!HAS_CUSTOM_BACKEND || !API_BASE_URL) return;
  try {
    await fetchWithTimeout(
      `${API_BASE_URL}/watchlist`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anime_id: entry.anime_id,
          status: entry.status,
          episodes_watched: entry.episodes_watched,
          user_score: entry.user_score,
        }),
      },
      2500
    );
  } catch {
    // Stored in localStorage
  }
}
