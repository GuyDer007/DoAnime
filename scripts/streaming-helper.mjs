/**
 * Verified Active Legal Streaming Link Parser (Shared by sync/backfill/repair scripts)
 * - Includes active Thailand & Global platforms: Netflix, Disney+, Bilibili (bilibili.tv only),
 *   Crunchyroll, Prime Video, Muse Thailand/Asia, Ani-One Asia, iQIYI (iQ), Max, YouTube official playlists,
 *   WeTV, Viu, TrueID, HIDIVE, Apple TV, Hulu (US-only fallback when Disney+ is absent).
 * - Excludes permanently shut-down/defunct platforms: Funimation, Star+, VRV, Wakanim, AnimeLab, Rooster Teeth, etc.
 * - Excludes AniList `isDisabled: true` links and fake `/search?q=` / `/search-result?q=` URLs.
 * - Never fabricates fake fallback Bilibili/Crunchyroll links!
 */

export const CURATED_EXCLUSIVE_STREAMING = {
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

export const DEFUNCT_STREAMING_PATTERN =
  /\b(funimation|star\+|starplus|vrv|wakanim|animelab|rooster\s*teeth|daisuki|crackle|popcornflix)\b/i;

export function isFakeSearchStreamingUrl(url) {
  if (!url) return true;
  return (
    /bilibili\.tv\/th\/search-result\?q=/i.test(url) ||
    /crunchyroll\.com\/search\?q=/i.test(url)
  );
}

export function buildVerifiedStreamingLinks(_title, externalLinks = [], malId = null) {
  const numMal = malId ? Number(malId) : null;
  if (numMal && CURATED_EXCLUSIVE_STREAMING[numMal]) {
    return CURATED_EXCLUSIVE_STREAMING[numMal];
  }

  const found = {};
  let huluCandidate = null;

  for (const l of externalLinks || []) {
    if (!l?.url) continue;
    if (l.isDisabled) continue;
    if (l.type && String(l.type).toUpperCase() !== "STREAMING") continue;

    const url = String(l.url).trim();
    const urlLow = url.toLowerCase();
    const site = String(l.site || l.name || "").trim().toLowerCase();
    const notes = String(l.notes || "").trim().toLowerCase();
    const combined = `${site} ${notes} ${urlLow}`;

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

    // 3. Bilibili Global/SEA only (skip Mainland China bilibili.com)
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

    // 4. YouTube (Muse Thailand/Asia, Ani-One Asia, or official episode playlists)
    if (
      site.includes("youtube") ||
      site.includes("muse") ||
      site.includes("ani-one") ||
      urlLow.includes("youtube.com") ||
      urlLow.includes("youtu.be")
    ) {
      const isOtherRegionOnly =
        /(india|vietnam|indonesia|malaysia|philippines|hong kong|taiwan|\btw\b|\bhk\b|\bid\b|\bvn\b)/i.test(
          notes
        );
      if (isOtherRegionOnly) continue;

      if (notes.includes("muse") || site.includes("muse") || urlLow.includes("musethailand")) {
        const label =
          notes.includes("thailand") || site.includes("thailand") || urlLow.includes("musethailand")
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

    // 5. iQIYI (AniList calls it "iQ")
    if (
      site === "iq" ||
      site.includes("iqiyi") ||
      urlLow.includes("iq.com") ||
      urlLow.includes("iqiyi.com")
    ) {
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

    // 8. Max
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

    // 10. Hulu (US-only; hidden when Disney+ is present)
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

  return Object.values(found);
}
