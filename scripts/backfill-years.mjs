#!/usr/bin/env node
/**
 * DoAnime Historical Backfill Script (1963 – 2027)
 * ------------------------------------------------
 * Fetches all 4 seasons (winter, spring, summer, fall) for every year from 1963 to 2027
 * using AniList GraphQL API (1 batched multi-season query per year, includes `idMal` links)
 * + optional MyAnimeList (Jikan API v4) enrichment when reachable.
 *
 * Writes static CDN-ready per-year JSON files to:
 *   - frontend/public/data/years/{year}.json
 *   - frontend/public/data/years/index.json
 *
 * Usage:
 *   node scripts/backfill-years.mjs                 # Fill missing years 1963..2027
 *   node scripts/backfill-years.mjs --force         # Re-fetch all years 1963..2027
 *   node scripts/backfill-years.mjs --from=2020 --to=2027
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const YEARS_DIR = path.join(ROOT_DIR, "frontend", "public", "data", "years");
const INDEX_FILE = path.join(YEARS_DIR, "index.json");
const SYNCED_FILE = path.join(ROOT_DIR, "frontend", "src", "data", "synced-anime.json");

const ANILIST_URL = "https://graphql.anilist.co";
const JIKAN_BASE = "https://api.jikan.moe/v4";

const SEASONS = ["winter", "spring", "summer", "fall"];
const SEASON_MONTHS = {
  winter: [1, 2, 3],
  spring: [4, 5, 6],
  summer: [7, 8, 9],
  fall: [10, 11, 12],
};
const DAYS_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const WEEKDAY_TO_INDEX = {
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

// Parse CLI args
const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const fromArg = args.find((a) => a.startsWith("--from="));
const toArg = args.find((a) => a.startsWith("--to="));
const START_YEAR = fromArg ? Math.max(1963, Number(fromArg.split("=")[1])) : 1963;
const END_YEAR = toArg ? Math.min(2030, Number(toArg.split("=")[1])) : Math.max(2027, new Date().getFullYear() + 1);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function cleanHtml(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\[Written by MAL Rewrite\]/gi, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned || null;
}

function normalizeFormat(raw) {
  const u = String(raw || "TV").toUpperCase();
  if (u === "MOVIE") return "Movie";
  if (u === "OVA") return "OVA";
  if (u === "ONA") return "ONA";
  if (u === "SPECIAL") return "Special";
  return "TV";
}

function normalizeStatus(raw) {
  if (!raw) return "Finished Airing";
  const u = String(raw).trim().toUpperCase();
  if (u === "RELEASING") return "Currently Airing";
  if (u === "FINISHED") return "Finished Airing";
  if (u === "NOT_YET_RELEASED") return "Not yet aired";
  if (u === "CANCELLED") return "Cancelled";
  if (u === "HIATUS") return "Hiatus";
  return String(raw).trim();
}

function formatFuzzyDate(d) {
  if (!d?.year) return null;
  const y = String(d.year).padStart(4, "0");
  if (d.month && d.day) {
    return `${y}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
  }
  if (d.month) return `${y}-${String(d.month).padStart(2, "0")}`;
  return y;
}

function convertJstToGmt7(dayStr, timeStr) {
  if (!dayStr) return { day: null, time: null };
  const idx = WEEKDAY_TO_INDEX[String(dayStr).trim().toLowerCase()];
  if (idx === undefined) return { day: null, time: null };
  if (!timeStr) return { day: DAYS_ORDER[idx], time: null };
  const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { day: DAYS_ORDER[idx], time: null };
  let h = Number(m[1]) - 2;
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

function deriveGmt7FromEpoch(airingAtSec) {
  if (!airingAtSec) return { day: null, time: null };
  const ict = new Date((Number(airingAtSec) + 7 * 3600) * 1000);
  const jsDay = ict.getUTCDay();
  const dayIdx = jsDay === 0 ? 6 : jsDay - 1;
  return {
    day: DAYS_ORDER[dayIdx],
    time: `${String(ict.getUTCHours()).padStart(2, "0")}:${String(ict.getUTCMinutes()).padStart(2, "0")}`,
  };
}

function buildStreamingLinks(title, externalLinks = []) {
  const map = {
    netflix: { name: "Netflix", lang: "พากย์ไทย & ซับไทย", region: "TH" },
    bilibili: { name: "Bilibili", lang: "ซับไทย (TH Sub)", region: "TH" },
    muse: { name: "Muse Thailand", lang: "ซับไทย (YouTube)", region: "TH" },
    "ani-one": { name: "Ani-One Asia", lang: "ซับไทย (TH Sub)", region: "TH" },
    crunchyroll: { name: "Crunchyroll", lang: "EN / TH Sub", region: "Global" },
    iqiyi: { name: "iQIYI", lang: "ซับไทย (TH Sub)", region: "TH" },
  };
  const found = {};
  for (const l of externalLinks || []) {
    const s = String(l.site || l.name || "").toLowerCase();
    for (const [k, meta] of Object.entries(map)) {
      if (s.includes(k) && l.url && !found[meta.name]) {
        found[meta.name] = {
          platform_name: meta.name,
          audio_sub_lang: meta.lang,
          region: meta.region,
          url: l.url,
          is_official: true,
        };
      }
    }
  }
  const list = Object.values(found);
  if (list.length > 0) return list;
  const q = encodeURIComponent(title);
  return [
    {
      platform_name: "Bilibili",
      audio_sub_lang: "ซับไทย (TH Sub)",
      region: "TH",
      url: `https://www.bilibili.tv/th/search-result?q=${q}`,
      is_official: true,
    },
    {
      platform_name: "Crunchyroll",
      audio_sub_lang: "EN / TH Sub",
      region: "Global",
      url: `https://www.crunchyroll.com/search?q=${q}`,
      is_official: true,
    },
  ];
}

// One GraphQL query retrieves ALL 4 seasons of a full year in a single request!
const YEAR_ANILIST_QUERY = `
fragment MediaFields on Media {
  id
  idMal
  season
  seasonYear
  format
  status
  episodes
  duration
  source
  averageScore
  meanScore
  popularity
  favourites
  genres
  startDate { year month day }
  endDate { year month day }
  description(asHtml: false)
  title { romaji english native }
  coverImage { large }
  bannerImage
  trailer { id site }
  siteUrl
  studios(isMain: true) { nodes { name } }
  nextAiringEpisode { episode airingAt }
  externalLinks { site url }
}

query ($year: Int) {
  winter: Page(page: 1, perPage: 40) {
    media(season: WINTER, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      ...MediaFields
    }
  }
  spring: Page(page: 1, perPage: 40) {
    media(season: SPRING, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      ...MediaFields
    }
  }
  summer: Page(page: 1, perPage: 40) {
    media(season: SUMMER, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      ...MediaFields
    }
  }
  fall: Page(page: 1, perPage: 40) {
    media(season: FALL, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      ...MediaFields
    }
  }
}
`;

async function fetchAnilistYear(year, attempt = 1) {
  try {
    const res = await fetchWithTimeout(
      ANILIST_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: YEAR_ANILIST_QUERY, variables: { year } }),
      },
      20000
    );

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("retry-after") || 0);
      const waitMs = Math.max(retryAfter * 1000, 15000);
      console.log(`  [AniList 429] Year ${year} rate-limited — waiting ${(waitMs / 1000).toFixed(0)}s...`);
      await sleep(waitMs);
      if (attempt <= 4) return fetchAnilistYear(year, attempt + 1);
      return null;
    }

    if (!res.ok) {
      console.warn(`  [AniList HTTP ${res.status}] Year ${year}`);
      if (attempt <= 2) {
        await sleep(3000);
        return fetchAnilistYear(year, attempt + 1);
      }
      return null;
    }

    const json = await res.json();
    const d = json?.data;
    if (!d) return null;
    return {
      winter: d.winter?.media ?? [],
      spring: d.spring?.media ?? [],
      summer: d.summer?.media ?? [],
      fall: d.fall?.media ?? [],
    };
  } catch (err) {
    const code = err?.cause?.code || "";
    console.warn(`  [AniList Error] Year ${year} (try ${attempt}): ${err.message}${code ? ` (${code})` : ""}`);
    if (code === "ENOTFOUND") {
      throw new Error("OFFLINE_ENOTFOUND");
    }
    if (attempt <= 3) {
      await sleep(3000 * attempt);
      return fetchAnilistYear(year, attempt + 1);
    }
    return null;
  }
}

async function checkJikanReachable() {
  try {
    const res = await fetchWithTimeout(
      `${JIKAN_BASE}/seasons/2024/fall?limit=1`,
      { headers: { "User-Agent": "DoAnime-Backfill/1.0" } },
      4000
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchJikanSeason(year, season) {
  try {
    let res = await fetchWithTimeout(
      `${JIKAN_BASE}/seasons/${year}/${season}?sfw=true&unapproved=false&limit=25`,
      { headers: { "User-Agent": "DoAnime-Backfill/1.0" } },
      10000
    );
    if (res.status === 429) {
      await sleep(1500);
      res = await fetchWithTimeout(
        `${JIKAN_BASE}/seasons/${year}/${season}?sfw=true&unapproved=false&limit=25`,
        { headers: { "User-Agent": "DoAnime-Backfill/1.0" } },
        10000
      );
    }
    if (!res.ok) return [];
    const json = await res.json();
    return json?.data ?? [];
  } catch {
    return [];
  }
}

function belongsToSeason(year, season, al, jk) {
  const months = SEASON_MONTHS[season];
  if (al?.season && al?.seasonYear) {
    return String(al.season).toLowerCase() === season && Number(al.seasonYear) === year;
  }
  if (jk?.season && jk?.year) {
    return String(jk.season).toLowerCase() === season && Number(jk.year) === year;
  }
  if (al?.startDate?.year && al?.startDate?.month) {
    return Number(al.startDate.year) === year && months.includes(Number(al.startDate.month));
  }
  if (jk?.aired?.from) {
    const dt = new Date(jk.aired.from);
    if (!Number.isNaN(dt.getTime())) {
      return dt.getUTCFullYear() === year && months.includes(dt.getUTCMonth() + 1);
    }
  }
  return false;
}

function normalizeMergedSeason(year, season, alList, jkList = []) {
  const jkByMal = new Map();
  for (const j of jkList) {
    if (j?.mal_id) jkByMal.set(Number(j.mal_id), j);
  }

  const merged = [];
  const seen = new Set();

  for (const al of alList) {
    const malId = al.idMal ? Number(al.idMal) : null;
    const jk = malId ? jkByMal.get(malId) : null;
    if (!belongsToSeason(year, season, al, jk)) continue;

    const id = malId ?? Number(al.id) + 1_000_000;
    if (seen.has(id)) continue;
    seen.add(id);

    const malScore = jk?.score ? Number(jk.score) : null;
    const alScore = al.averageScore ? Number(al.averageScore) : null;
    const verifiedScore =
      malScore && alScore
        ? Number(((malScore + alScore / 10) / 2).toFixed(2))
        : malScore ?? (alScore ? Number((alScore / 10).toFixed(2)) : null);

    const title = al.title?.romaji || jk?.title || "Untitled";
    const statusNorm = normalizeStatus(jk?.status || al.status);

    let bDay = null;
    let bTime = null;
    if (jk?.broadcast?.day) {
      const conv = convertJstToGmt7(jk.broadcast.day, jk.broadcast.time);
      bDay = conv.day;
      bTime = conv.time;
    } else if (statusNorm === "Currently Airing" && al.nextAiringEpisode?.airingAt) {
      const conv = deriveGmt7FromEpoch(al.nextAiringEpisode.airingAt);
      bDay = conv.day;
      bTime = conv.time;
    }

    const trailerId =
      al.trailer?.site?.toLowerCase() === "youtube" && al.trailer?.id
        ? String(al.trailer.id)
        : jk?.trailer?.youtube_id
        ? String(jk.trailer.youtube_id)
        : null;

    // Trim long synopsis slightly to keep static per-year JSON lightweight & fast on CDN
    const rawSynopsis = cleanHtml(al.description || jk?.synopsis);
    const synopsis = rawSynopsis && rawSynopsis.length > 520 ? `${rawSynopsis.slice(0, 517)}...` : rawSynopsis;

    merged.push({
      id,
      mal_id: malId,
      anilist_id: Number(al.id),
      title,
      title_english: al.title?.english || jk?.title_english || null,
      title_japanese: al.title?.native || jk?.title_japanese || null,
      format: normalizeFormat(al.format || jk?.type),
      season,
      season_year: year,
      studios:
        (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean).length > 0
          ? (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean)
          : (jk?.studios ?? []).map((s) => s.name).filter(Boolean),
      genres: (al.genres?.length ? al.genres : (jk?.genres ?? []).map((g) => g.name)) ?? [],
      source_type: String(al.source || jk?.source || "Original").replace(/_/g, " "),
      episodes: al.episodes ?? jk?.episodes ?? null,
      duration_minutes: al.duration ?? 24,
      status: statusNorm,
      aired_string: jk?.aired?.string ?? null,
      start_date: formatFuzzyDate(al.startDate),
      end_date: formatFuzzyDate(al.endDate),
      rating: jk?.rating ?? null,
      synopsis,
      mal_score: malScore,
      anilist_score: alScore,
      verified_score: verifiedScore,
      rank: jk?.rank ?? null,
      members: Number(jk?.members || al.popularity || 0),
      favorites: jk?.favorites ?? al.favourites ?? null,
      broadcast_day_th: bDay,
      broadcast_time_th: bTime,
      next_episode_number:
        statusNorm === "Currently Airing" ? al.nextAiringEpisode?.episode ?? null : null,
      next_airing_at:
        statusNorm === "Currently Airing" && al.nextAiringEpisode?.airingAt
          ? new Date(al.nextAiringEpisode.airingAt * 1000).toISOString()
          : null,
      image_url:
        al.coverImage?.large ||
        jk?.images?.webp?.large_image_url ||
        jk?.images?.jpg?.large_image_url ||
        null,
      banner_image: al.bannerImage ?? null,
      trailer_youtube_id: trailerId,
      trailer_url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : null,
      mal_url: malId ? `https://myanimelist.net/anime/${malId}` : null,
      anilist_url: al.siteUrl || null,
      streaming_links: buildStreamingLinks(title, al.externalLinks),
    });
  }

  for (const jk of jkList) {
    const malId = jk?.mal_id ? Number(jk.mal_id) : null;
    if (!malId || seen.has(malId)) continue;
    if (!belongsToSeason(year, season, null, jk)) continue;
    seen.add(malId);

    const malScore = jk.score ? Number(jk.score) : null;
    const title = jk.title || "Untitled";
    const statusNorm = normalizeStatus(jk.status);
    const conv = convertJstToGmt7(jk.broadcast?.day, jk.broadcast?.time);
    const trailerId = jk.trailer?.youtube_id ? String(jk.trailer.youtube_id) : null;
    const rawSynopsis = cleanHtml(jk.synopsis);
    const synopsis = rawSynopsis && rawSynopsis.length > 520 ? `${rawSynopsis.slice(0, 517)}...` : rawSynopsis;

    merged.push({
      id: malId,
      mal_id: malId,
      anilist_id: null,
      title,
      title_english: jk.title_english || null,
      title_japanese: jk.title_japanese || null,
      format: normalizeFormat(jk.type),
      season,
      season_year: year,
      studios: (jk.studios ?? []).map((s) => s.name).filter(Boolean),
      genres: (jk.genres ?? []).map((g) => g.name).filter(Boolean),
      source_type: jk.source || "Original",
      episodes: jk.episodes ?? null,
      duration_minutes: 24,
      status: statusNorm,
      aired_string: jk.aired?.string ?? null,
      start_date: null,
      end_date: null,
      rating: jk.rating ?? null,
      synopsis,
      mal_score: malScore,
      anilist_score: null,
      verified_score: malScore,
      rank: jk.rank ?? null,
      members: Number(jk.members || 0),
      favorites: jk.favorites ?? null,
      broadcast_day_th: conv.day,
      broadcast_time_th: conv.time,
      next_episode_number: null,
      next_airing_at: null,
      image_url: jk.images?.webp?.large_image_url || jk.images?.jpg?.large_image_url || null,
      banner_image: null,
      trailer_youtube_id: trailerId,
      trailer_url: trailerId ? `https://www.youtube.com/watch?v=${trailerId}` : null,
      mal_url: jk.url || `https://myanimelist.net/anime/${malId}`,
      anilist_url: null,
      streaming_links: buildStreamingLinks(title),
    });
  }

  merged.sort((a, b) => (b.members || 0) - (a.members || 0));
  return merged;
}

function rebuildIndexManifest() {
  const files = fs
    .readdirSync(YEARS_DIR)
    .filter((f) => /^\d{4}\.json$/.test(f))
    .sort();

  const yearsSummary = {};
  let totalAnime = 0;

  for (const file of files) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(YEARS_DIR, file), "utf8"));
      const y = String(data.year);
      const counts = {
        winter: (data.seasons?.winter ?? []).length,
        spring: (data.seasons?.spring ?? []).length,
        summer: (data.seasons?.summer ?? []).length,
        fall: (data.seasons?.fall ?? []).length,
      };
      const yearTotal = counts.winter + counts.spring + counts.summer + counts.fall;
      totalAnime += yearTotal;
      yearsSummary[y] = { ...counts, total: yearTotal };
    } catch {
      // skip invalid file
    }
  }

  const manifest = {
    updated_at: new Date().toISOString(),
    min_year: files.length ? Number(files[0].replace(".json", "")) : 1963,
    max_year: files.length ? Number(files[files.length - 1].replace(".json", "")) : 2027,
    years_count: Object.keys(yearsSummary).length,
    total_anime: totalAnime,
    years: yearsSummary,
  };

  fs.writeFileSync(INDEX_FILE, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return manifest;
}

async function main() {
  fs.mkdirSync(YEARS_DIR, { recursive: true });

  const jikanOnline = await checkJikanReachable();
  console.log(
    `[DoAnime Backfill] Years ${START_YEAR}..${END_YEAR} | Force=${FORCE} | AniList=ON | Jikan(MAL)=${jikanOnline ? "ON" : "SKIP (unreachable)"}`
  );

  // Load synced-anime.json if present to seed 2026-fall / 2027-winter seamlessly
  let syncedSeasons = {};
  if (fs.existsSync(SYNCED_FILE)) {
    try {
      syncedSeasons = JSON.parse(fs.readFileSync(SYNCED_FILE, "utf8")).seasons || {};
    } catch {
      syncedSeasons = {};
    }
  }

  let fetchedYears = 0;
  let skippedYears = 0;

  for (let year = START_YEAR; year <= END_YEAR; year++) {
    const outFile = path.join(YEARS_DIR, `${year}.json`);
    if (!FORCE && fs.existsSync(outFile)) {
      skippedYears++;
      continue;
    }

    const alYear = await fetchAnilistYear(year);
    if (!alYear) {
      console.warn(`  [SKIP] Failed to fetch year ${year} from AniList.`);
      continue;
    }

    const seasonsObj = {};
    for (const s of SEASONS) {
      let jkList = [];
      if (jikanOnline) {
        jkList = await fetchJikanSeason(year, s);
        await sleep(450);
      }
      const normalized = normalizeMergedSeason(year, s, alYear[s] || [], jkList);
      const syncedFallback = syncedSeasons[`${year}-${s}`];
      seasonsObj[s] = normalized.length > 0 ? normalized : syncedFallback || [];
    }

    const totalForYear = SEASONS.reduce((acc, s) => acc + seasonsObj[s].length, 0);
    const payload = {
      year,
      updated_at: new Date().toISOString(),
      sources: jikanOnline ? ["AniList GraphQL", "Jikan API v4 (MyAnimeList)"] : ["AniList GraphQL (with MAL IDs)"],
      seasons: seasonsObj,
    };

    fs.writeFileSync(outFile, JSON.stringify(payload), "utf8");
    fetchedYears++;
    console.log(
      `  [${year}] Saved ${totalForYear} anime (W:${seasonsObj.winter.length} Sp:${seasonsObj.spring.length} Su:${seasonsObj.summer.length} F:${seasonsObj.fall.length})`
    );

    // Polite throttle for AniList (~35-45 req/min to avoid 429s)
    await sleep(1450);
  }

  const manifest = rebuildIndexManifest();
  console.log(
    `\n[DoAnime Backfill Complete] Fetched=${fetchedYears}, Skipped=${skippedYears}, TotalYears=${manifest.years_count}, TotalAnime=${manifest.total_anime}`
  );
  console.log(`[DoAnime Backfill] Manifest -> ${INDEX_FILE}`);
}

main().catch((err) => {
  console.error("[DoAnime Backfill] Fatal error:", err);
  process.exit(1);
});
