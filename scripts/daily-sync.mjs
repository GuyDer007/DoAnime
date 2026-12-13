#!/usr/bin/env node
/**
 * DoAnime Daily Automated Sync Script
 * -----------------------------------
 * Fetches verified data for:
 *   1. Current Season & Next Season (AniList GraphQL + Jikan/MyAnimeList v4)
 *   2. Currently Airing Weekly Broadcast Schedule (Jikan /schedules + AniList RELEASING)
 *   3. Latest Anime News & Announcements (Anime News Network RSS + AniList Upcoming)
 *
 * Compares new data against existing `frontend/src/data/synced-anime.json` to detect:
 *   - Newly added anime
 *   - Updated broadcast day/time, next episode airing schedule, or airing status
 *   - Newly added news / announcements
 *
 * Preserves existing curated Thai synopses, backgrounds, and official streaming links.
 * Generates:
 *   - `frontend/src/data/synced-anime.json`
 *   - `reports/latest-summary.md`
 *   - `reports/history/YYYY-MM-DD.md`
 * Optional: Sends daily summary to Discord if `DISCORD_WEBHOOK_URL` is set.
 *
 * Usage:
 *   node scripts/daily-sync.mjs
 *   node scripts/daily-sync.mjs --dry-run
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildVerifiedStreamingLinks,
  CURATED_EXCLUSIVE_STREAMING,
  DEFUNCT_STREAMING_PATTERN,
  isFakeSearchStreamingUrl,
} from "./streaming-helper.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const DATA_FILE = path.join(ROOT_DIR, "frontend", "src", "data", "synced-anime.json");
const YEARS_DIR = path.join(ROOT_DIR, "frontend", "public", "data", "years");
const YEARS_INDEX_FILE = path.join(YEARS_DIR, "index.json");
const REPORTS_DIR = path.join(ROOT_DIR, "reports");
const HISTORY_DIR = path.join(REPORTS_DIR, "history");
const LATEST_REPORT_FILE = path.join(REPORTS_DIR, "latest-summary.md");

const ANILIST_URL = "https://graphql.anilist.co";
const JIKAN_BASE = "https://api.jikan.moe/v4";
const ANN_RSS_URL = "https://www.animenewsnetwork.com/all/rss.xml?ann-edition=us";

const DRY_RUN = process.argv.includes("--dry-run");
const REFRESH_NEWS = process.argv.includes("--refresh-news");
let JIKAN_AVAILABLE = true;

const SEASONS_ORDER = ["winter", "spring", "summer", "fall"];
const SEASON_MONTHS = {
  winter: [1, 2, 3],
  spring: [4, 5, 6],
  summer: [7, 8, 9],
  fall: [10, 11, 12],
};
const SEASON_TH = {
  winter: "ฤดูหนาว (Winter)",
  spring: "ฤดูใบไม้ผลิ (Spring)",
  summer: "ฤดูร้อน (Summer)",
  fall: "ฤดูใบไม้ร่วง (Fall)",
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
const DAY_TH = {
  Monday: "จันทร์",
  Tuesday: "อังคาร",
  Wednesday: "พุธ",
  Thursday: "พฤหัสบดี",
  Friday: "ศุกร์",
  Saturday: "เสาร์",
  Sunday: "อาทิตย์",
};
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

function getThailandNow() {
  const now = new Date();
  const ictMs = now.getTime() + 7 * 3600 * 1000;
  const ict = new Date(ictMs);
  const yyyy = ict.getUTCFullYear();
  const mm = String(ict.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(ict.getUTCDate()).padStart(2, "0");
  const hh = String(ict.getUTCHours()).padStart(2, "0");
  const mn = String(ict.getUTCMinutes()).padStart(2, "0");
  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    displayStr: `${dd}/${mm}/${yyyy} เวลา ${hh}:${mn} น. (GMT+7)`,
    year: yyyy,
    month: ict.getUTCMonth() + 1,
    isoUtc: now.toISOString(),
  };
}

function getCurrentAndNextSeason(year, month) {
  const season =
    month <= 3 ? "winter" : month <= 6 ? "spring" : month <= 9 ? "summer" : "fall";
  const idx = SEASONS_ORDER.indexOf(season);
  const nextIdx = (idx + 1) % 4;
  const nextYear = nextIdx === 0 ? year + 1 : year;
  return {
    current: { year, season, key: `${year}-${season}` },
    next: { year: nextYear, season: SEASONS_ORDER[nextIdx], key: `${nextYear}-${SEASONS_ORDER[nextIdx]}` },
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function hasThaiText(str) {
  return Boolean(str && /[\u0e00-\u0e7f]/.test(str));
}

function cleanHtml(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\(Source:\s*[^)]+\)/gi, "")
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

function translateStatusTh(status) {
  const s = String(status || "").toLowerCase();
  if (s === "currently airing" || s === "releasing") return "กำลังออกอากาศ";
  if (s === "finished airing" || s === "finished") return "ฉายจบแล้ว";
  if (s === "not yet aired" || s === "not_yet_released") return "ยังไม่เริ่มฉาย";
  return status || "ไม่ระบุ";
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

function belongsToSeason(targetYear, targetSeason, al, jk) {
  const validMonths = SEASON_MONTHS[targetSeason] || [];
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

function buildStreamingLinks(title, externalLinks = [], malId = null) {
  return buildVerifiedStreamingLinks(title, externalLinks, malId);
}

function mergeStreamingPreservingExisting(existingLinks = [], freshLinks = [], malId = null) {
  if (malId && CURATED_EXCLUSIVE_STREAMING[Number(malId)]) {
    return CURATED_EXCLUSIVE_STREAMING[Number(malId)];
  }
  const byPlatform = new Map();
  // Prefer fresh verified active streaming links
  for (const link of freshLinks || []) {
    if (!link?.platform_name || !link?.url) continue;
    if (isFakeSearchStreamingUrl(link.url) || DEFUNCT_STREAMING_PATTERN.test(`${link.platform_name} ${link.url}`)) continue;
    byPlatform.set(link.platform_name.toLowerCase(), link);
  }
  // Keep valid non-fake, non-defunct existing links that aren't already present
  for (const link of existingLinks || []) {
    if (!link?.platform_name || !link?.url) continue;
    if (isFakeSearchStreamingUrl(link.url) || DEFUNCT_STREAMING_PATTERN.test(`${link.platform_name} ${link.url}`)) continue;
    const key = link.platform_name.toLowerCase();
    if (!byPlatform.has(key)) {
      byPlatform.set(key, link);
    }
  }
  return Array.from(byPlatform.values());
}

// ---------------------------------------------------------------------------
// External Source Fetchers (AniList GraphQL + Jikan v4 + ANN RSS)
// ---------------------------------------------------------------------------
async function fetchAnilistSeason(year, season) {
  const query = `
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
  try {
    const res = await fetchWithTimeout(ANILIST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query,
        variables: { season: season.toUpperCase(), seasonYear: year },
      }),
    });
    if (!res.ok) {
      console.warn(`[AniList] ${year} ${season} HTTP ${res.status}`);
      return [];
    }
    const json = await res.json();
    return json?.data?.Page?.media ?? [];
  } catch (err) {
    console.warn(`[AniList] ${year} ${season} error:`, err.message);
    return [];
  }
}

async function fetchJikanSeason(year, season) {
  if (!JIKAN_AVAILABLE) return [];
  try {
    const url = `${JIKAN_BASE}/seasons/${year}/${season}?sfw=true&unapproved=false&limit=25`;
    let res = await fetchWithTimeout(url, {}, 7000);
    if (res.status === 429) {
      await sleep(1500);
      res = await fetchWithTimeout(url, {}, 7000);
    }
    if (!res.ok) {
      console.warn(`[Jikan] ${year} ${season} HTTP ${res.status}`);
      return [];
    }
    const json = await res.json();
    return json?.data ?? [];
  } catch (err) {
    console.warn(`[Jikan] ${year} ${season} error:`, err.message);
    return [];
  }
}

async function fetchVerifiedSeason(year, season) {
  const [alMedia, jkMedia] = await Promise.all([
    fetchAnilistSeason(year, season),
    fetchJikanSeason(year, season),
  ]);

  const jkByMal = new Map();
  for (const j of jkMedia) {
    if (j?.mal_id) jkByMal.set(Number(j.mal_id), j);
  }

  const merged = [];
  const seen = new Set();

  for (const al of alMedia) {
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

    merged.push({
      id,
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
        (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean).length > 0
          ? (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean)
          : (jk?.studios ?? []).map((s) => s.name).filter(Boolean),
      producers: (jk?.producers ?? []).map((p) => p.name).filter(Boolean),
      licensors: (jk?.licensors ?? []).map((l) => l.name).filter(Boolean),
      genres: (al.genres?.length ? al.genres : (jk?.genres ?? []).map((g) => g.name)) ?? [],
      themes: (jk?.themes ?? []).map((t) => t.name).filter(Boolean),
      demographics: (jk?.demographics ?? []).map((d) => d.name).filter(Boolean),
      tags_detailed: (al.tags ?? []).slice(0, 12).map((t) => ({
        name: t.name,
        rank: Number(t.rank ?? 0),
        is_spoiler: Boolean(t.isMediaSpoiler),
        description: t.description ?? null,
      })),
      source_type: String(al.source || jk?.source || "Original").replace(/_/g, " "),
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
      streaming_links: buildStreamingLinks(title, al.externalLinks, malId),
    });
  }

  for (const jk of jkMedia) {
    const malId = jk?.mal_id ? Number(jk.mal_id) : null;
    if (!malId || seen.has(malId)) continue;
    if (!belongsToSeason(year, season, null, jk)) continue;
    seen.add(malId);

    const malScore = jk.score ? Number(jk.score) : null;
    const title = jk.title || "Untitled";
    const statusNorm = normalizeStatus(jk.status);
    const conv = convertJstToGmt7(jk.broadcast?.day, jk.broadcast?.time);
    const trailerId = jk.trailer?.youtube_id ? String(jk.trailer.youtube_id) : null;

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
      studios: (jk.studios ?? []).map((s) => s.name).filter(Boolean),
      producers: (jk.producers ?? []).map((p) => p.name).filter(Boolean),
      licensors: (jk.licensors ?? []).map((l) => l.name).filter(Boolean),
      genres: (jk.genres ?? []).map((g) => g.name).filter(Boolean),
      themes: (jk.themes ?? []).map((t) => t.name).filter(Boolean),
      demographics: (jk.demographics ?? []).map((d) => d.name).filter(Boolean),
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
      streaming_links: buildStreamingLinks(title, [], malId),
    });
  }

  merged.sort((a, b) => (b.members || 0) - (a.members || 0));
  return merged;
}

async function fetchLiveAiringSchedule() {
  const alQuery = `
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

  const [alRes, jkRes] = await Promise.allSettled([
    fetchWithTimeout(ANILIST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: alQuery }),
    }),
    JIKAN_AVAILABLE
      ? fetchWithTimeout(`${JIKAN_BASE}/schedules?sfw=true&limit=25`, {}, 7000)
      : Promise.resolve({ ok: false }),
  ]);

  const alMedia =
    alRes.status === "fulfilled" && alRes.value.ok
      ? (await alRes.value.json())?.data?.Page?.media ?? []
      : [];
  const jkMedia =
    jkRes.status === "fulfilled" && jkRes.value.ok
      ? (await jkRes.value.json())?.data ?? []
      : [];

  const jkByMal = new Map();
  for (const j of jkMedia) {
    if (j?.mal_id && (j.airing || String(j.status || "").toLowerCase() === "currently airing")) {
      jkByMal.set(Number(j.mal_id), j);
    }
  }

  const out = [];
  const seen = new Set();

  for (const al of alMedia) {
    if (String(al.status || "").toUpperCase() !== "RELEASING") continue;
    const malId = al.idMal ? Number(al.idMal) : null;
    const jk = malId ? jkByMal.get(malId) : null;
    const id = malId ?? Number(al.id) + 1_000_000;
    if (seen.has(id)) continue;

    let day = null;
    let time = null;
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
    seen.add(id);

    const malScore = jk?.score ? Number(jk.score) : null;
    const alScore = al.averageScore ? Number(al.averageScore) : null;
    const verifiedScore =
      malScore && alScore
        ? Number(((malScore + alScore / 10) / 2).toFixed(2))
        : malScore ?? (alScore ? Number((alScore / 10).toFixed(2)) : null);
    const title = al.title?.romaji || jk?.title || "Untitled";
    const rawSeason = String(al.season || jk?.season || "").toLowerCase();

    out.push({
      id,
      mal_id: malId,
      anilist_id: Number(al.id),
      title,
      title_english: al.title?.english || jk?.title_english || null,
      title_japanese: al.title?.native || jk?.title_japanese || null,
      format: normalizeFormat(al.format || jk?.type),
      season: SEASONS_ORDER.includes(rawSeason) ? rawSeason : null,
      season_year: Math.max(1963, Number(al.seasonYear || jk?.year || new Date().getFullYear())),
      studios:
        (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean).length > 0
          ? (al.studios?.nodes ?? []).map((s) => s.name).filter(Boolean)
          : (jk?.studios ?? []).map((s) => s.name).filter(Boolean),
      genres: (al.genres?.length ? al.genres : (jk?.genres ?? []).map((g) => g.name)) ?? [],
      source_type: String(al.source || jk?.source || "Original").replace(/_/g, " "),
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
      streaming_links: buildStreamingLinks(title, al.externalLinks, malId),
    });
  }

  return out;
}

function parseRssTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? cleanHtml(m[1]) : null;
}

function polishThaiAnimeText(text) {
  let out = String(text || "");
  const replacements = [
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
  return out.replace(/「\s+/g, "「").replace(/\s+」/g, "」").trim();
}

function protectHeadlineTitle(text) {
  const tokens = new Map();
  let masked = text;
  let idx = 0;

  const titlePrefixRe =
    /^([A-Z0-9][^,:]{2,60}?)(?=\s+(?:TV Anime|Anime Film|Anime|Manga|Light Novel|Novel|Game)(?:'s|\b))/i;
  const firstMatch = masked.match(titlePrefixRe);
  if (firstMatch && firstMatch[1]) {
    const candidate = firstMatch[1].trim();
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

  for (const qp of [/'([^']{3,50})'/g, /"([^"]{3,50})"/g]) {
    masked = masked.replace(qp, (full, inner) => {
      const trimmedInner = String(inner).trim();
      if (trimmedInner.length < 3 || trimmedInner.includes("ZXQ")) return full;
      const placeholder = `ZXQ${idx++}QXZ`;
      tokens.set(placeholder, trimmedInner);
      return full.replace(inner, placeholder);
    });
  }

  return { masked, tokens };
}

function restoreTokens(text, tokens) {
  let out = text;
  for (const [placeholder, orig] of tokens.entries()) {
    out = out.replace(new RegExp(placeholder, "gi"), orig);
  }
  return out;
}

function splitParagraphIntoChunks(paragraph, maxLen = 1100) {
  const chunks = [];
  let remaining = String(paragraph || "").trim();
  while (remaining.length > maxLen) {
    let splitAt = -1;
    for (const sep of [". ", "? ", "! ", "; "]) {
      const pos = remaining.lastIndexOf(sep, maxLen);
      if (pos > splitAt && pos >= 300) {
        splitAt = pos + sep.length - 1;
      }
    }
    if (splitAt < 250) splitAt = remaining.lastIndexOf(" ", maxLen);
    if (splitAt < 100) splitAt = maxLen;
    chunks.push(remaining.slice(0, splitAt + 1).trim());
    remaining = remaining.slice(splitAt + 1).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function translateTextToThai(text, options = {}) {
  const trimmed = cleanHtml(text) || "";
  if (!trimmed || hasThaiText(trimmed)) return trimmed;

  let toTranslate = trimmed;
  let tokens = new Map();
  if (options.isHeadline) {
    const res = protectHeadlineTitle(trimmed);
    toTranslate = res.masked;
    tokens = res.tokens;
  }

  const paragraphs = toTranslate.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const translatedParas = [];

  for (const para of paragraphs) {
    const chunks = splitParagraphIntoChunks(para, 1100);
    const outChunks = [];
    for (const chunk of chunks) {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=th&dt=t&q=${encodeURIComponent(chunk)}`;
        const res = await fetchWithTimeout(url, { headers: { "User-Agent": "Mozilla/5.0" } }, 6000);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.[0])) {
            const joined = data[0]
              .map((seg) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
              .join("")
              .trim();
            if (joined) {
              outChunks.push(joined);
              continue;
            }
          }
        }
      } catch {
        // fallback to original chunk
      }
      outChunks.push(chunk);
    }
    translatedParas.push(outChunks.join(" "));
  }

  let finalTh = translatedParas.join("\n\n");
  if (tokens.size > 0) {
    finalTh = restoreTokens(finalTh, tokens);
  }
  return polishThaiAnimeText(finalTh);
}

function extractMeta(html, prop) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i");
  const m = html.match(re1) || html.match(re2);
  return m ? cleanHtml(m[1]) : null;
}

function extractLeadImage(html) {
  const candidates = [
    extractMeta(html, "og:image"),
    extractMeta(html, "twitter:image"),
  ];
  const linkImg = html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i);
  if (linkImg?.[1]) candidates.push(linkImg[1]);

  for (const c of candidates) {
    if (c && /^https?:\/\//i.test(c)) return c;
    if (c && c.startsWith("//")) return `https:${c}`;
    if (c && c.startsWith("/")) return `https://www.animenewsnetwork.com${c}`;
  }

  // Fallback to article thumbnail / CMS image tags (both absolute & relative ANN paths)
  const absImg = html.match(
    /<img[^>]+(?:data-src|src)=["']((?:https?:)?\/\/[^"']*animenewsnetwork\.com\/(?:thumbnails|images\/cms)\/[^"']+)["']/i
  );
  if (absImg?.[1]) {
    return absImg[1].startsWith("//") ? `https:${absImg[1]}` : absImg[1];
  }
  const relImg = html.match(
    /<img[^>]+(?:data-src|src)=["'](\/(?:thumbnails|images\/cms)\/[^"']+)["']/i
  );
  if (relImg?.[1]) {
    return `https://www.animenewsnetwork.com${relImg[1]}`;
  }
  return null;
}

async function enrichNewsArticleThai(item, existingMatch) {
  // Reuse already-fetched full Thai article ONLY if it actually contains Thai characters & image
  const missingAnnImage =
    !item.image_url &&
    !existingMatch?.image_url &&
    Boolean(item.source_url?.includes("animenewsnetwork.com"));
  const existingHasRealThai =
    hasThaiText(existingMatch?.title_th) && hasThaiText(existingMatch?.content_th);
  if (!REFRESH_NEWS && !missingAnnImage && existingHasRealThai) {
    return {
      ...item,
      title_th: existingMatch.title_th,
      summary_th: hasThaiText(existingMatch.summary_th) ? existingMatch.summary_th : item.summary,
      content: existingMatch.content,
      content_th: existingMatch.content_th,
      image_url: item.image_url || existingMatch.image_url || null,
    };
  }

  let imageUrl = item.image_url || existingMatch?.image_url || null;
  let fullParagraphs = [];

  if (item.source_url && item.source_url.includes("animenewsnetwork.com")) {
    try {
      const res = await fetchWithTimeout(
        item.source_url,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            Accept: "text/html",
          },
        },
        8000
      );
      if (res.ok) {
        const html = await res.text();
        const leadImg = extractLeadImage(html);
        if (!imageUrl && leadImg) imageUrl = leadImg;

        const meatMatch =
          html.match(/<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<div[^>]+class="[^"]*(?:article-footer|comments|related|social|news-footer)[^"]*"/i) ||
          html.match(/<div[^>]+class="[^"]*KonaBody[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
          html.match(/<div[^>]+class="[^"]*meat[^"]*"[^>]*>([\s\S]*?)<\/div>/i) ||
          html.match(/<article[\s\S]*?<\/article>/i);
        const scope = meatMatch ? meatMatch[1] || meatMatch[0] : html;
        const pMatches = scope.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
        const seen = new Set();
        for (const pHtml of pMatches) {
          const text = cleanHtml(pHtml);
          if (!text || text.length < 35) continue;
          if (/^(cookie|subscribe|sign in|login|copyright|all rights reserved|advertisement)/i.test(text)) continue;
          if (seen.has(text)) continue;
          seen.add(text);
          fullParagraphs.push(text);
          if (fullParagraphs.length >= 10) break;
        }
      }
    } catch {
      // Fallback to RSS summary
    }
  }

  if (fullParagraphs.length === 0 && item.content) {
    fullParagraphs = String(item.content)
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }
  if (fullParagraphs.length === 0 && existingMatch?.content) {
    fullParagraphs = String(existingMatch.content)
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }
  if (fullParagraphs.length === 0 && item.summary) {
    fullParagraphs = [item.summary];
  }

  const contentEn = fullParagraphs.join("\n\n");
  const [titleTh, summaryTh, ...translatedParas] = await Promise.all([
    translateTextToThai(item.title, { isHeadline: true }),
    item.summary ? translateTextToThai(item.summary) : Promise.resolve(null),
    ...fullParagraphs.slice(0, 10).map((p) => translateTextToThai(p)),
  ]);
  const contentTh = translatedParas.filter(Boolean).join("\n\n") || summaryTh || contentEn;

  return {
    ...item,
    image_url: imageUrl,
    title_th: titleTh || item.title,
    summary_th: summaryTh || item.summary,
    content: contentEn || item.summary || null,
    content_th: contentTh || null,
  };
}

async function fetchAnimeNewsRss() {
  try {
    const res = await fetchWithTimeout(ANN_RSS_URL, {
      headers: { "User-Agent": "DoAnime-DailySync/1.0" },
    });
    if (!res.ok) {
      console.warn(`[ANN RSS] HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();
    const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
    const items = [];
    for (let i = 0; i < Math.min(itemMatches.length, 15); i++) {
      const block = itemMatches[i];
      const title = parseRssTag(block, "title");
      const link = parseRssTag(block, "link");
      const description = parseRssTag(block, "description");
      const pubDate = parseRssTag(block, "pubDate");
      const category = parseRssTag(block, "category") || "Anime News";
      if (!title || !link) continue;

      let numericId = 900000 + i;
      const annIdMatch = link.match(/\/\.(\d+)/);
      if (annIdMatch) {
        numericId = 8_000_000 + Number(annIdMatch[1]);
      } else {
        let h = 0;
        for (let c = 0; c < link.length; c++) {
          h = (h * 31 + link.charCodeAt(c)) >>> 0;
        }
        numericId = 8_000_000 + (h % 1_000_000);
      }

      const catLow = String(category || "").trim().toLowerCase();
      const categoryTh =
        catLow === "anime" || catLow === "anime news"
          ? "ข่าวอนิเมะ"
          : catLow === "manga"
          ? "มังงะ"
          : catLow === "games" || catLow === "game"
          ? "เกม"
          : catLow === "live-action" || catLow === "live action"
          ? "ไลฟ์แอ็กชัน"
          : catLow === "novels" || catLow === "novel"
          ? "ไลท์โนเวล"
          : catLow === "industry"
          ? "วงการอนิเมะ"
          : catLow === "music"
          ? "เพลงอนิเมะ"
          : catLow === "events" || catLow === "event"
          ? "อีเวนต์"
          : category;

      items.push({
        id: numericId,
        external_id: `ann:${link}`,
        title,
        summary: description ? description.slice(0, 260) : null,
        category: categoryTh,
        source_name: "Anime News Network (RSS)",
        source_url: link,
        image_url: null,
        published_at: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      });
    }
    return items;
  } catch (err) {
    console.warn("[ANN RSS] fetch error:", err.message);
    return [];
  }
}

async function fetchAnilistUpcomingNews() {
  const query = `
    query {
      Page(page: 1, perPage: 10) {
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
  try {
    const res = await fetchWithTimeout(ANILIST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) return [];
    const list = (await res.json())?.data?.Page?.media ?? [];
    const nowIso = new Date().toISOString();
    return list.map((m) => {
      const title = m.title?.romaji || m.title?.english || "New Anime";
      const sched = m.seasonYear
        ? `${m.season ? `${String(m.season).charAt(0)}${String(m.season).slice(1).toLowerCase()} ` : ""}${m.seasonYear}`
        : "เร็วๆ นี้";
      const fullDesc = cleanHtml(m.description);
      return {
        id: Number(m.id),
        external_id: `anilist-upcoming:${m.id}`,
        title: `ประกาศอนิเมะใหม่: ${title} (${sched})`,
        summary:
          fullDesc?.slice(0, 260) ||
          `ดัดแปลงจาก ${String(m.source || "Original").replace(/_/g, " ")}`,
        content: fullDesc || null,
        category: "ประกาศเรื่องใหม่",
        source_name: "AniList",
        source_url: m.siteUrl || null,
        image_url: m.coverImage?.large || null,
        published_at: nowIso,
      };
    });
  } catch (err) {
    console.warn("[AniList Upcoming] error:", err.message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Load Existing Store, Merge Safely, Compute Diff
// ---------------------------------------------------------------------------
function loadExistingStore() {
  if (!fs.existsSync(DATA_FILE)) {
    return {
      meta: { updated_at: null, current_season_key: null, next_season_key: null },
      seasons: {},
      schedule: [],
      headlines: [],
    };
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (err) {
    console.warn("Could not parse existing synced-anime.json, starting fresh:", err.message);
    return {
      meta: { updated_at: null, current_season_key: null, next_season_key: null },
      seasons: {},
      schedule: [],
      headlines: [],
    };
  }
}

function mergeAnimePreservingCurated(existing, fresh) {
  if (!existing) return fresh;
  return {
    ...existing,
    ...fresh,
    synopsis: hasThaiText(existing.synopsis)
      ? existing.synopsis
      : fresh.synopsis ?? existing.synopsis,
    background: hasThaiText(existing.background)
      ? existing.background
      : fresh.background ?? existing.background,
    streaming_links: mergeStreamingPreservingExisting(
      existing.streaming_links,
      fresh.streaming_links,
      fresh.mal_id || existing.mal_id || fresh.id
    ),
    characters: fresh.characters?.length ? fresh.characters : existing.characters,
    staff: fresh.staff?.length ? fresh.staff : existing.staff,
    theme_songs: fresh.theme_songs ?? existing.theme_songs,
  };
}

function computeDiff(prevStore, nextStore) {
  const prevAnimeById = new Map();
  for (const list of Object.values(prevStore.seasons || {})) {
    for (const a of list || []) prevAnimeById.set(a.id, a);
  }
  for (const a of prevStore.schedule || []) {
    if (!prevAnimeById.has(a.id)) prevAnimeById.set(a.id, a);
  }

  const nextAnimeById = new Map();
  for (const list of Object.values(nextStore.seasons || {})) {
    for (const a of list || []) nextAnimeById.set(a.id, a);
  }
  for (const a of nextStore.schedule || []) {
    const cur = nextAnimeById.get(a.id);
    nextAnimeById.set(a.id, cur ? { ...cur, ...a } : a);
  }

  const addedAnime = [];
  const updatedScheduleOrStatus = [];

  for (const [id, nextItem] of nextAnimeById.entries()) {
    const prevItem = prevAnimeById.get(id);
    if (!prevItem) {
      addedAnime.push(nextItem);
      continue;
    }

    const changes = [];
    if (prevItem.status !== nextItem.status) {
      changes.push(
        `สถานะเปลี่ยน: ${translateStatusTh(prevItem.status)} → ${translateStatusTh(nextItem.status)}`
      );
    }

    const prevSched = `${prevItem.broadcast_day_th || ""}|${prevItem.broadcast_time_th || ""}`;
    const nextSched = `${nextItem.broadcast_day_th || ""}|${nextItem.broadcast_time_th || ""}`;
    if (prevSched !== nextSched && nextItem.broadcast_day_th) {
      const pLabel = prevItem.broadcast_day_th
        ? `วัน${DAY_TH[prevItem.broadcast_day_th] || prevItem.broadcast_day_th} ${prevItem.broadcast_time_th || ""}`.trim()
        : "ยังไม่ระบุ";
      const nLabel = `วัน${DAY_TH[nextItem.broadcast_day_th] || nextItem.broadcast_day_th} ${nextItem.broadcast_time_th || ""}`.trim();
      changes.push(`เวลาออกอากาศ: ${pLabel} → ${nLabel} น. (GMT+7)`);
    }

    if (
      nextItem.next_episode_number &&
      prevItem.next_episode_number &&
      nextItem.next_episode_number !== prevItem.next_episode_number
    ) {
      changes.push(
        `ตอนถัดไปอัปเดต: EP ${prevItem.next_episode_number} → EP ${nextItem.next_episode_number}`
      );
    } else if (
      nextItem.next_airing_at &&
      prevItem.next_airing_at &&
      nextItem.next_airing_at !== prevItem.next_airing_at &&
      nextItem.next_episode_number === prevItem.next_episode_number
    ) {
      changes.push(`ปรับเวลาฉายตอนที่ ${nextItem.next_episode_number || "?"}`);
    }

    if (changes.length > 0) {
      updatedScheduleOrStatus.push({ anime: nextItem, changes });
    }
  }

  const prevNewsKeys = new Set(
    (prevStore.headlines || []).map((h) => h.external_id || h.source_url || h.title)
  );
  const newHeadlines = (nextStore.headlines || []).filter(
    (h) => !prevNewsKeys.has(h.external_id || h.source_url || h.title)
  );

  return {
    addedAnime,
    updatedScheduleOrStatus,
    newHeadlines,
    hasAnyChanges:
      addedAnime.length > 0 ||
      updatedScheduleOrStatus.length > 0 ||
      newHeadlines.length > 0,
  };
}

// ---------------------------------------------------------------------------
// Daily Summary Markdown Generator & Optional Discord Webhook
// ---------------------------------------------------------------------------
function buildSummaryMarkdown({ nowInfo, seasonsInfo, nextStore, diff }) {
  const currentCount = (nextStore.seasons[seasonsInfo.current.key] || []).length;
  const nextCount = (nextStore.seasons[seasonsInfo.next.key] || []).length;
  const scheduleCount = (nextStore.schedule || []).length;
  const newsCount = (nextStore.headlines || []).length;

  const lines = [
    `# สรุปการอัปเดตข้อมูลอนิเมะประจำวัน (${nowInfo.dateStr})`,
    "",
    `- **อัปเดตเมื่อ:** ${nowInfo.displayStr}`,
    `- **แหล่งข้อมูล:** AniList GraphQL API, Jikan API v4 (MyAnimeList), Anime News Network RSS`,
    `- **ซีซันปัจจุบัน:** ${SEASON_TH[seasonsInfo.current.season]} ${seasonsInfo.current.year} (${currentCount} เรื่อง)`,
    `- **ซีซันถัดไป:** ${SEASON_TH[seasonsInfo.next.season]} ${seasonsInfo.next.year} (${nextCount} เรื่อง)`,
    `- **กำลังออกอากาศในตารางรายวัน:** ${scheduleCount} เรื่อง | **ข่าวทั้งหมด:** ${newsCount} รายการ`,
    "",
    "---",
    "",
    "## วันนี้มีอะไรอัปเดตบ้าง",
    "",
  ];

  if (!diff.hasAnyChanges) {
    lines.push("ไม่มีรายการอัปเดตใหม่ในรอบ 24 ชั่วโมงที่ผ่านมา");
    lines.push("");
    return lines.join("\n");
  }

  // 1. Newly added anime
  lines.push(`### 1. เรื่องใหม่ที่เพิ่งถูกเพิ่มเข้ามา (${diff.addedAnime.length} เรื่อง)`);
  lines.push("");
  if (diff.addedAnime.length === 0) {
    lines.push("- ไม่มีอนิเมะเรื่องใหม่เพิ่มเติม");
  } else {
    for (const a of diff.addedAnime.slice(0, 25)) {
      const seasonLabel = a.season ? `${SEASON_TH[a.season]} ${a.season_year}` : `${a.season_year}`;
      const score = a.verified_score ? ` | คะแนน ${a.verified_score.toFixed(2)}` : "";
      lines.push(`- **${a.title}** (${a.format} • ${seasonLabel} • ${translateStatusTh(a.status)}${score})`);
    }
    if (diff.addedAnime.length > 25) {
      lines.push(`- ...และอีก ${diff.addedAnime.length - 25} เรื่อง`);
    }
  }
  lines.push("");

  // 2. Updated schedule / airing status
  lines.push(
    `### 2. เรื่องที่มีการอัปเดตตารางฉายหรือเปลี่ยนสถานะ (${diff.updatedScheduleOrStatus.length} เรื่อง)`
  );
  lines.push("");
  if (diff.updatedScheduleOrStatus.length === 0) {
    lines.push("- ไม่มีการเปลี่ยนแปลงวัน/เวลาฉายหรือสถานะการออกอากาศ");
  } else {
    for (const entry of diff.updatedScheduleOrStatus.slice(0, 25)) {
      lines.push(`- **${entry.anime.title}** — ${entry.changes.join(" | ")}`);
    }
    if (diff.updatedScheduleOrStatus.length > 25) {
      lines.push(`- ...และอีก ${diff.updatedScheduleOrStatus.length - 25} เรื่อง`);
    }
  }
  lines.push("");

  // 3. New headlines
  lines.push(`### 3. ข่าวประกาศและอัปเดตใหม่ (${diff.newHeadlines.length} ข่าว)`);
  lines.push("");
  if (diff.newHeadlines.length === 0) {
    lines.push("- ไม่มีข่าวประกาศใหม่เพิ่มเติม");
  } else {
    for (const h of diff.newHeadlines.slice(0, 20)) {
      const linkPart = h.source_url ? ` ([อ่านต่อ](${h.source_url}))` : "";
      lines.push(`- **[${h.source_name}]** ${h.title}${linkPart}`);
    }
    if (diff.newHeadlines.length > 20) {
      lines.push(`- ...และอีก ${diff.newHeadlines.length - 20} ข่าว`);
    }
  }
  lines.push("");

  return lines.join("\n");
}

async function sendDiscordWebhookIfConfigured(markdownSummary, nowInfo, diff) {
  const webhookUrl = (process.env.DISCORD_WEBHOOK_URL || "").trim();
  if (!webhookUrl) return;

  const description = !diff.hasAnyChanges
    ? "ไม่มีรายการอัปเดตใหม่ในรอบ 24 ชั่วโมงที่ผ่านมา"
    : [
        `• เรื่องใหม่: **${diff.addedAnime.length}** เรื่อง`,
        `• อัปเดตตารางฉาย/สถานะ: **${diff.updatedScheduleOrStatus.length}** เรื่อง`,
        `• ข่าวประกาศใหม่: **${diff.newHeadlines.length}** ข่าว`,
        "",
        ...diff.addedAnime.slice(0, 5).map((a) => `🆕 ${a.title} (${a.format})`),
        ...diff.updatedScheduleOrStatus
          .slice(0, 5)
          .map((u) => `🕒 ${u.anime.title}: ${u.changes[0]}`),
        ...diff.newHeadlines.slice(0, 5).map((h) => `📰 ${h.title}`),
      ]
        .join("\n")
        .slice(0, 3800);

  try {
    const res = await fetchWithTimeout(
      webhookUrl,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "DoAnime Daily Sync",
          embeds: [
            {
              title: `สรุปอัปเดตอนิเมะประจำวัน (${nowInfo.dateStr})`,
              description,
              color: 0x3db4f2,
              footer: { text: nowInfo.displayStr },
            },
          ],
        }),
      },
      10000
    );
    if (!res.ok) {
      console.warn(`[Discord Webhook] HTTP ${res.status}`);
    } else {
      console.log("[Discord Webhook] Sent daily summary successfully.");
    }
  } catch (err) {
    console.warn("[Discord Webhook] Failed:", err.message);
  }
}

// ---------------------------------------------------------------------------
// Main Execution
// ---------------------------------------------------------------------------
async function main() {
  const nowInfo = getThailandNow();
  const seasonsInfo = getCurrentAndNextSeason(nowInfo.year, nowInfo.month);
  console.log(
    `[DoAnime Daily Sync] Starting (${nowInfo.displayStr}) — Current: ${seasonsInfo.current.key}, Next: ${seasonsInfo.next.key}${REFRESH_NEWS ? " [refresh-news]" : ""}`
  );

  // Quick 3s reachability probe for Jikan so unreachable networks don't stall sync
  try {
    const probe = await fetchWithTimeout(`${JIKAN_BASE}/seasons/now?limit=1`, {}, 3000);
    JIKAN_AVAILABLE = probe.ok;
  } catch {
    JIKAN_AVAILABLE = false;
    console.warn("[DoAnime Daily Sync] Jikan API unreachable from this network — using AniList + ANN RSS.");
  }

  const prevStore = loadExistingStore();

  // Fetch current season, next season (small stagger to respect Jikan rate limits), live schedule & news
  const currentSeasonRaw = await fetchVerifiedSeason(
    seasonsInfo.current.year,
    seasonsInfo.current.season
  );
  await sleep(600);
  const nextSeasonRaw = await fetchVerifiedSeason(
    seasonsInfo.next.year,
    seasonsInfo.next.season
  );
  await sleep(600);
  const [liveScheduleRaw, annNews, anilistUpcoming] = await Promise.all([
    fetchLiveAiringSchedule(),
    fetchAnimeNewsRss(),
    fetchAnilistUpcomingNews(),
  ]);

  // Index previous anime by id to preserve curated Thai synopses & official streaming links
  const prevById = new Map();
  for (const list of Object.values(prevStore.seasons || {})) {
    for (const item of list || []) prevById.set(item.id, item);
  }
  for (const item of prevStore.schedule || []) {
    if (!prevById.has(item.id)) prevById.set(item.id, item);
  }

  const mergeList = (rawList, fallbackList) => {
    if (!rawList || rawList.length === 0) return fallbackList || [];
    return rawList.map((item) => mergeAnimePreservingCurated(prevById.get(item.id), item));
  };

  const mergedSeasons = { ...(prevStore.seasons || {}) };
  mergedSeasons[seasonsInfo.current.key] = mergeList(
    currentSeasonRaw,
    prevStore.seasons?.[seasonsInfo.current.key]
  );
  mergedSeasons[seasonsInfo.next.key] = mergeList(
    nextSeasonRaw,
    prevStore.seasons?.[seasonsInfo.next.key]
  );

  // Keep only the 6 most recent synced season snapshots so JSON file stays fast and compact
  const seasonKeys = Object.keys(mergedSeasons).sort().reverse().slice(0, 6);
  const prunedSeasons = {};
  for (const k of seasonKeys) prunedSeasons[k] = mergedSeasons[k];

  const mergedSchedule = mergeList(liveScheduleRaw, prevStore.schedule);

  // Merge headlines cleanly (deduplicated by external_id / source_url / title) and enrich with full Thai articles
  const prevHeadlineByKey = new Map();
  for (const h of prevStore.headlines || []) {
    const k = h.external_id || h.source_url || h.title;
    prevHeadlineByKey.set(k, h);
  }

  const freshHeadlines = [...annNews, ...anilistUpcoming];
  const headlineMap = new Map();
  for (const h of freshHeadlines) {
    const k = h.external_id || h.source_url || h.title;
    if (!headlineMap.has(k)) headlineMap.set(k, h);
  }
  for (const h of prevStore.headlines || []) {
    const k = h.external_id || h.source_url || h.title;
    if (!headlineMap.has(k)) headlineMap.set(k, h);
  }

  const rawTopHeadlines = Array.from(headlineMap.values()).slice(0, 25);
  const mergedHeadlines = [];
  for (let i = 0; i < rawTopHeadlines.length; i += 5) {
    const batch = rawTopHeadlines.slice(i, i + 5);
    const enrichedBatch = await Promise.all(
      batch.map((h) => {
        const k = h.external_id || h.source_url || h.title;
        return enrichNewsArticleThai(h, prevHeadlineByKey.get(k));
      })
    );
    mergedHeadlines.push(...enrichedBatch);
    await sleep(150);
  }

  const nextStore = {
    meta: {
      updated_at: nowInfo.isoUtc,
      updated_at_th: nowInfo.displayStr,
      current_season_key: seasonsInfo.current.key,
      next_season_key: seasonsInfo.next.key,
      sources: ["AniList GraphQL API", "Jikan API v4 (MyAnimeList)", "Anime News Network RSS"],
    },
    seasons: prunedSeasons,
    schedule: mergedSchedule,
    headlines: mergedHeadlines,
  };

  const diff = computeDiff(prevStore, nextStore);
  const markdown = buildSummaryMarkdown({ nowInfo, seasonsInfo, nextStore, diff });

  if (DRY_RUN) {
    console.log("[DoAnime Daily Sync] --dry-run enabled (no files written).");
    console.log(markdown);
    return;
  }

  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.mkdirSync(HISTORY_DIR, { recursive: true });

  fs.writeFileSync(DATA_FILE, JSON.stringify(nextStore, null, 2) + "\n", "utf8");
  fs.writeFileSync(LATEST_REPORT_FILE, markdown, "utf8");
  fs.writeFileSync(path.join(HISTORY_DIR, `${nowInfo.dateStr}.md`), markdown, "utf8");

  // Also update per-year static archive files for current & next season
  fs.mkdirSync(YEARS_DIR, { recursive: true });
  for (const target of [seasonsInfo.current, seasonsInfo.next]) {
    const yFile = path.join(YEARS_DIR, `${target.year}.json`);
    let yearDoc = {
      year: target.year,
      updated_at: nowInfo.isoUtc,
      sources: ["AniList GraphQL", "Jikan API v4 (MyAnimeList)"],
      seasons: { winter: [], spring: [], summer: [], fall: [] },
    };
    if (fs.existsSync(yFile)) {
      try {
        yearDoc = JSON.parse(fs.readFileSync(yFile, "utf8"));
      } catch {
        // start clean
      }
    }
    yearDoc.updated_at = nowInfo.isoUtc;
    yearDoc.seasons = yearDoc.seasons || { winter: [], spring: [], summer: [], fall: [] };
    if ((nextStore.seasons[target.key] || []).length > 0) {
      yearDoc.seasons[target.season] = nextStore.seasons[target.key];
      fs.writeFileSync(yFile, JSON.stringify(yearDoc), "utf8");
    }
  }

  // Keep years/index.json manifest up to date if per-year files exist
  const yearFiles = fs.readdirSync(YEARS_DIR).filter((f) => /^\d{4}\.json$/.test(f)).sort();
  if (yearFiles.length > 0) {
    const yearsSummary = {};
    let totalAnime = 0;
    for (const yf of yearFiles) {
      try {
        const yd = JSON.parse(fs.readFileSync(path.join(YEARS_DIR, yf), "utf8"));
        const c = {
          winter: (yd.seasons?.winter || []).length,
          spring: (yd.seasons?.spring || []).length,
          summer: (yd.seasons?.summer || []).length,
          fall: (yd.seasons?.fall || []).length,
        };
        const t = c.winter + c.spring + c.summer + c.fall;
        totalAnime += t;
        yearsSummary[String(yd.year)] = { ...c, total: t };
      } catch {
        // skip
      }
    }
    fs.writeFileSync(
      YEARS_INDEX_FILE,
      JSON.stringify(
        {
          updated_at: nowInfo.isoUtc,
          min_year: Number(yearFiles[0].replace(".json", "")),
          max_year: Number(yearFiles[yearFiles.length - 1].replace(".json", "")),
          years_count: Object.keys(yearsSummary).length,
          total_anime: totalAnime,
          years: yearsSummary,
        },
        null,
        2
      ) + "\n",
      "utf8"
    );
  }

  await sendDiscordWebhookIfConfigured(markdown, nowInfo, diff);

  console.log(
    `[DoAnime Daily Sync] Done! Added=${diff.addedAnime.length}, Updated=${diff.updatedScheduleOrStatus.length}, News=${diff.newHeadlines.length}`
  );
  console.log(`[DoAnime Daily Sync] Saved data -> ${DATA_FILE}`);
  console.log(`[DoAnime Daily Sync] Saved report -> ${LATEST_REPORT_FILE}`);
}

main().catch((err) => {
  console.error("[DoAnime Daily Sync] Fatal error:", err);
  process.exit(1);
});
