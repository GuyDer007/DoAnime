#!/usr/bin/env node
/**
 * One-time / On-demand Streaming Links Auditor & Repair Script
 * 1. Strips all fake `/search?q=` / `/search-result?q=` fallback links & defunct platforms
 *    (Funimation, Star+, VRV, Wakanim, AnimeLab, etc.) across all 1963-2027 archives + synced-anime.json.
 * 2. Re-fetches live `externalLinks { site url type isDisabled notes }` from AniList in batches of 50
 *    for all anime in 2018-2027 + synced-anime.json so Disney+, Prime Video, iQIYI, Muse Asia,
 *    Ani-One Asia, Max, HIDIVE, Netflix, Bilibili, and Crunchyroll are 100% accurate.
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
const YEARS_DIR = path.join(ROOT_DIR, "frontend", "public", "data", "years");
const SYNCED_FILE = path.join(ROOT_DIR, "frontend", "src", "data", "synced-anime.json");

const ANILIST_URL = "https://graphql.anilist.co";
const REVERIFY_MIN_YEAR = 2018;

const BATCH_QUERY = `
query ($ids: [Int]) {
  Page(page: 1, perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id
      idMal
      externalLinks {
        site
        url
        type
        isDisabled
        notes
      }
    }
  }
}
`;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchAnilistBatch(alIds) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(ANILIST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: BATCH_QUERY, variables: { ids: alIds } }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.status === 429) {
        const waitSec = Number(res.headers.get("retry-after") || "10");
        console.warn(`[AniList] 429 rate limit — waiting ${waitSec}s...`);
        await sleep((waitSec + 1) * 1000);
        continue;
      }
      if (!res.ok) {
        console.warn(`[AniList] HTTP ${res.status} on attempt ${attempt}`);
        await sleep(1500);
        continue;
      }
      const json = await res.json();
      return json?.data?.Page?.media ?? [];
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(1500);
    }
  }
  return [];
}

function cleanExistingLinks(anime) {
  const malId = anime.mal_id || (anime.id < 1_000_000 ? anime.id : null);
  if (malId && CURATED_EXCLUSIVE_STREAMING[Number(malId)]) {
    return CURATED_EXCLUSIVE_STREAMING[Number(malId)];
  }
  return (anime.streaming_links || []).filter(
    (sl) =>
      sl?.url &&
      !isFakeSearchStreamingUrl(sl.url) &&
      !DEFUNCT_STREAMING_PATTERN.test(`${sl.platform_name || ""} ${sl.url}`)
  );
}

async function main() {
  const yearFiles = fs
    .readdirSync(YEARS_DIR)
    .filter((f) => /^\d{4}\.json$/.test(f))
    .sort();

  const syncedDoc = JSON.parse(fs.readFileSync(SYNCED_FILE, "utf8"));

  // Collect all unique AniList IDs from 2018-2027 + synced-anime.json
  const alIdsToFetch = new Set();
  const yearDocs = new Map();

  for (const yf of yearFiles) {
    const year = Number(yf.replace(".json", ""));
    const doc = JSON.parse(fs.readFileSync(path.join(YEARS_DIR, yf), "utf8"));
    yearDocs.set(yf, doc);
    if (year >= REVERIFY_MIN_YEAR) {
      for (const list of Object.values(doc.seasons || {})) {
        for (const a of list || []) {
          if (a.anilist_id) alIdsToFetch.add(Number(a.anilist_id));
        }
      }
    }
  }

  for (const list of Object.values(syncedDoc.seasons || {})) {
    for (const a of list || []) {
      if (a.anilist_id) alIdsToFetch.add(Number(a.anilist_id));
    }
  }
  for (const a of syncedDoc.schedule || []) {
    if (a.anilist_id) alIdsToFetch.add(Number(a.anilist_id));
  }

  const idsArr = Array.from(alIdsToFetch);
  console.log(`[Fix Streaming] Re-verifying ${idsArr.length} anime (2018-2027 + synced) via AniList in ${Math.ceil(idsArr.length / 50)} batches...`);

  const freshByAlId = new Map();
  for (let i = 0; i < idsArr.length; i += 50) {
    const batch = idsArr.slice(i, i + 50);
    const media = await fetchAnilistBatch(batch);
    for (const m of media) {
      freshByAlId.set(Number(m.id), m);
    }
    if ((i / 50 + 1) % 10 === 0 || i + 50 >= idsArr.length) {
      console.log(`  Batch ${Math.floor(i / 50) + 1}/${Math.ceil(idsArr.length / 50)} done (${freshByAlId.size} verified)`);
    }
    // Stay safely under AniList's ~90 req/min limit
    await sleep(750);
  }

  const updateAnime = (a) => {
    const malId = a.mal_id || (a.id < 1_000_000 ? a.id : null);
    if (malId && CURATED_EXCLUSIVE_STREAMING[Number(malId)]) {
      a.streaming_links = CURATED_EXCLUSIVE_STREAMING[Number(malId)];
      return;
    }
    const fresh = a.anilist_id ? freshByAlId.get(Number(a.anilist_id)) : null;
    if (fresh) {
      a.streaming_links = buildVerifiedStreamingLinks(a.title, fresh.externalLinks || [], malId);
    } else {
      a.streaming_links = cleanExistingLinks(a);
    }
  };

  let totalAnime = 0;
  let withLinks = 0;
  const platformCounts = {};

  for (const [yf, doc] of yearDocs.entries()) {
    for (const list of Object.values(doc.seasons || {})) {
      for (const a of list || []) {
        updateAnime(a);
        totalAnime++;
        if (a.streaming_links.length > 0) withLinks++;
        for (const sl of a.streaming_links) {
          platformCounts[sl.platform_name] = (platformCounts[sl.platform_name] || 0) + 1;
        }
      }
    }
    fs.writeFileSync(path.join(YEARS_DIR, yf), JSON.stringify(doc), "utf8");
  }

  for (const list of Object.values(syncedDoc.seasons || {})) {
    for (const a of list || []) updateAnime(a);
  }
  for (const a of syncedDoc.schedule || []) updateAnime(a);
  fs.writeFileSync(SYNCED_FILE, JSON.stringify(syncedDoc, null, 2) + "\n", "utf8");

  console.log("[Fix Streaming] Completed!");
  console.log("  Total archive anime:", totalAnime);
  console.log("  With verified active streaming links:", withLinks);
  console.log("  Platforms distribution:", platformCounts);
}

main().catch((err) => {
  console.error("[Fix Streaming] Error:", err.message);
  process.exit(1);
});
