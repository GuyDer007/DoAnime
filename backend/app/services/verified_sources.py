"""Verified international anime API clients: Jikan API v4 (MyAnimeList) & AniList GraphQL API."""

from __future__ import annotations

import asyncio
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote_plus

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

JST = timezone(timedelta(hours=9))
ICT = timezone(timedelta(hours=7))

WEEKDAY_TO_INDEX = {
    "monday": 0, "mondays": 0,
    "tuesday": 1, "tuesdays": 1,
    "wednesday": 2, "wednesdays": 2,
    "thursday": 3, "thursdays": 3,
    "friday": 4, "fridays": 4,
    "saturday": 5, "saturdays": 5,
    "sunday": 6, "sundays": 6,
}
INDEX_TO_WEEKDAY = {0: "Monday", 1: "Tuesday", 2: "Wednesday", 3: "Thursday", 4: "Friday", 5: "Saturday", 6: "Sunday"}

ANILIST_SEASON_QUERY = """
query ($season: MediaSeason, $seasonYear: Int, $page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      id
      idMal
      title {
        romaji
        english
        native
      }
      format
      status
      episodes
      duration
      source
      averageScore
      popularity
      genres
      description(asHtml: false)
      coverImage {
        large
      }
      siteUrl
      studios(isMain: true) {
        nodes {
          name
        }
      }
      nextAiringEpisode {
        episode
        airingAt
      }
      externalLinks {
        site
        url
        type
      }
    }
  }
}
"""

ANILIST_UPCOMING_QUERY = """
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    media(status: NOT_YET_RELEASED, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
      id
      idMal
      title {
        romaji
        english
      }
      season
      seasonYear
      format
      source
      coverImage {
        large
      }
      siteUrl
      description(asHtml: false)
    }
  }
}
"""


def convert_jst_to_gmt7(day_str: str | None, time_str: str | None) -> tuple[str | None, str | None]:
    if not day_str or not time_str:
        return None, None
    idx = WEEKDAY_TO_INDEX.get(day_str.strip().lower())
    if idx is None:
        return None, None
    m = re.match(r"^(\d{1,2}):(\d{2})$", time_str.strip())
    if not m:
        return INDEX_TO_WEEKDAY[idx], None
    h, mn = int(m.group(1)), int(m.group(2))
    dt_jst = datetime(2024, 1, 1 + idx, h, mn, tzinfo=JST)
    dt_ict = dt_jst.astimezone(ICT)
    return INDEX_TO_WEEKDAY[dt_ict.weekday()], dt_ict.strftime("%H:%M")


def _clean_html(text: str | None) -> str | None:
    if not text:
        return None
    cleaned = re.sub(r"<[^>]+>", "", text)
    cleaned = re.sub(r"\[Written by MAL Rewrite\]", "", cleaned, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", cleaned).strip() or None


def _normalize_format(fmt: str | None) -> str:
    raw = (fmt or "TV").strip().upper()
    if raw in {"TV", "TV_SHORT"}:
        return "TV"
    if raw == "MOVIE":
        return "Movie"
    if raw == "OVA":
        return "OVA"
    if raw == "ONA":
        return "ONA"
    return "Special"


def _normalize_source(src: str | None) -> str:
    if not src:
        return "Original"
    mapping = {
        "MANGA": "Manga",
        "LIGHT_NOVEL": "Light Novel",
        "ORIGINAL": "Original",
        "VISUAL_NOVEL": "Visual Novel",
        "VIDEO_GAME": "Game",
        "WEB_NOVEL": "Web Novel",
        "NOVEL": "Novel",
    }
    key = src.strip().upper().replace(" ", "_")
    return mapping.get(key, src.strip().title())


def _extract_streaming_links(
    title: str,
    anilist_links: list[dict[str, Any]] | None = None,
    jikan_links: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Map official external streaming links + verified Thai platform search URLs."""
    supported = {
        "netflix": ("Netflix", "พากย์ไทย & ซับไทย", "TH"),
        "bilibili": ("Bilibili", "ซับไทย (TH Sub)", "TH"),
        "muse": ("Muse Thailand", "ซับไทย (YouTube ฟรี)", "TH"),
        "ani-one": ("Ani-One Asia", "ซับไทย (TH Sub)", "TH"),
        "crunchyroll": ("Crunchyroll", "EN / TH Sub", "Global"),
        "iqiyi": ("iQIYI", "ซับไทย (TH Sub)", "TH"),
    }
    links_by_platform: dict[str, dict[str, Any]] = {}

    for src in (anilist_links or []) + (jikan_links or []):
        site = (src.get("site") or src.get("name") or "").strip()
        url = (src.get("url") or "").strip()
        if not site or not url:
            continue
        site_low = site.lower()
        for key, (plat_name, lang, region) in supported.items():
            if key in site_low and plat_name not in links_by_platform:
                links_by_platform[plat_name] = {
                    "platform_name": plat_name,
                    "audio_sub_lang": lang,
                    "region": region,
                    "url": url,
                    "is_official": True,
                }

    # Ensure at least legal Crunchyroll / Bilibili search link if none returned by externalLinks
    if not links_by_platform:
        q = quote_plus(title)
        links_by_platform["Bilibili"] = {
            "platform_name": "Bilibili",
            "audio_sub_lang": "ซับไทย (TH Sub)",
            "region": "TH",
            "url": f"https://www.bilibili.tv/th/search-result?q={q}",
            "is_official": True,
        }
        links_by_platform["Crunchyroll"] = {
            "platform_name": "Crunchyroll",
            "audio_sub_lang": "EN / TH Sub",
            "region": "Global",
            "url": f"https://www.crunchyroll.com/search?q={q}",
            "is_official": True,
        }

    return list(links_by_platform.values())


class VerifiedAnimeFetcher:
    """Fetches and cross-verifies seasonal anime data from Jikan API v4 (MAL) and AniList GraphQL."""

    def __init__(self) -> None:
        settings = get_settings()
        self.jikan_base = settings.jikan_api_base_url.rstrip("/")
        self.anilist_url = settings.anilist_graphql_url

    async def fetch_jikan_season(self, year: int, season: str, max_pages: int = 2) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        async with httpx.AsyncClient(timeout=20.0) as client:
            for page in range(1, max_pages + 1):
                try:
                    resp = await client.get(
                        f"{self.jikan_base}/seasons/{year}/{season.lower()}",
                        params={"page": page, "sfw": "true"},
                    )
                    if resp.status_code == 429:
                        await asyncio.sleep(1.5)
                        resp = await client.get(
                            f"{self.jikan_base}/seasons/{year}/{season.lower()}",
                            params={"page": page, "sfw": "true"},
                        )
                    if resp.status_code != 200:
                        break
                    payload = resp.json()
                    data = payload.get("data") or []
                    if not data:
                        break
                    results.extend(data)
                    if not (payload.get("pagination") or {}).get("has_next_page"):
                        break
                    await asyncio.sleep(0.45)
                except httpx.RequestError as exc:
                    logger.warning("Jikan fetch error (%d %s p.%d): %s", year, season, page, exc)
                    break
        return results

    async def fetch_anilist_season(self, year: int, season: str, per_page: int = 36) -> list[dict[str, Any]]:
        variables = {"season": season.upper(), "seasonYear": year, "page": 1, "perPage": per_page}
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                resp = await client.post(
                    self.anilist_url,
                    json={"query": ANILIST_SEASON_QUERY, "variables": variables},
                    headers={"Content-Type": "application/json", "Accept": "application/json"},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    return ((data.get("data") or {}).get("Page") or {}).get("media") or []
            except httpx.RequestError as exc:
                logger.warning("AniList GraphQL error (%d %s): %s", year, season, exc)
        return []

    async def fetch_upcoming_headlines(self, per_page: int = 12) -> list[dict[str, Any]]:
        """Fetch newly announced upcoming anime from AniList GraphQL to populate `headlines`."""
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                resp = await client.post(
                    self.anilist_url,
                    json={"query": ANILIST_UPCOMING_QUERY, "variables": {"page": 1, "perPage": per_page}},
                )
                if resp.status_code == 200:
                    media_list = ((resp.json().get("data") or {}).get("Page") or {}).get("media") or []
                    now_iso = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
                    headlines: list[dict[str, Any]] = []
                    for idx, m in enumerate(media_list, start=1):
                        title = (m.get("title") or {}).get("romaji") or "New Anime"
                        yr = m.get("seasonYear")
                        ss = (m.get("season") or "").title()
                        schedule_tag = f"{ss} {yr}".strip() if yr else "เร็วๆ นี้"
                        headlines.append(
                            {
                                "id": int(m["id"]),
                                "external_id": f"anilist-upcoming-{m['id']}",
                                "title": f"ประกาศอนิเมะใหม่: {title} (กำหนดฉาย {schedule_tag})",
                                "summary": _clean_html(m.get("description")) or f"ดัดแปลงจาก {_normalize_source(m.get('source'))}",
                                "category": "New Announcement",
                                "source_name": "AniList Verified",
                                "source_url": m.get("siteUrl"),
                                "image_url": (m.get("coverImage") or {}).get("large"),
                                "published_at": now_iso,
                            }
                        )
                    return headlines
            except httpx.RequestError as exc:
                logger.warning("AniList upcoming headlines error: %s", exc)
        return []

    async def fetch_verified_season(self, year: int, season: str) -> list[dict[str, Any]]:
        """Fetch both Jikan v4 & AniList GraphQL in parallel and merge verified records."""
        jikan_items, anilist_items = await asyncio.gather(
            self.fetch_jikan_season(year, season, max_pages=2),
            self.fetch_anilist_season(year, season, per_page=36),
        )

        # Index AniList by idMal for cross-verification
        anilist_by_mal: dict[int, dict[str, Any]] = {}
        anilist_unmatched: list[dict[str, Any]] = []
        for al in anilist_items:
            if al.get("idMal"):
                anilist_by_mal[int(al["idMal"])] = al
            else:
                anilist_unmatched.append(al)

        merged: list[dict[str, Any]] = []
        seen_mal_ids: set[int] = set()

        for jk in jikan_items:
            mal_id = jk.get("mal_id")
            if not mal_id or int(mal_id) in seen_mal_ids:
                continue
            mal_id = int(mal_id)
            seen_mal_ids.add(mal_id)

            al = anilist_by_mal.pop(mal_id, None)
            title = (jk.get("title") or "").strip()
            broadcast = jk.get("broadcast") or {}
            day_th, time_th = convert_jst_to_gmt7(broadcast.get("day"), broadcast.get("time"))

            mal_score = float(jk["score"]) if jk.get("score") is not None else None
            al_score = int(al["averageScore"]) if (al and al.get("averageScore") is not None) else None
            if mal_score is not None and al_score is not None:
                verified_score = round((mal_score + (al_score / 10.0)) / 2.0, 2)
            elif mal_score is not None:
                verified_score = round(mal_score, 2)
            elif al_score is not None:
                verified_score = round(al_score / 10.0, 2)
            else:
                verified_score = None

            next_ep = (al or {}).get("nextAiringEpisode") or {}
            next_airing_iso = (
                datetime.fromtimestamp(int(next_ep["airingAt"]), tz=timezone.utc).isoformat().replace("+00:00", "Z")
                if next_ep.get("airingAt")
                else None
            )

            images = jk.get("images") or {}
            img_url = (
                (images.get("webp") or {}).get("large_image_url")
                or (images.get("jpg") or {}).get("large_image_url")
                or ((al or {}).get("coverImage") or {}).get("large")
            )

            merged.append(
                {
                    "id": mal_id,
                    "mal_id": mal_id,
                    "anilist_id": int(al["id"]) if (al and al.get("id")) else None,
                    "title": title,
                    "title_english": jk.get("title_english") or ((al or {}).get("title") or {}).get("english"),
                    "title_japanese": jk.get("title_japanese") or ((al or {}).get("title") or {}).get("native"),
                    "format": _normalize_format(jk.get("type") or (al or {}).get("format")),
                    "season": season.lower(),
                    "season_year": year,
                    "studios": [s["name"] for s in (jk.get("studios") or []) if s.get("name")]
                    or [s["name"] for s in (((al or {}).get("studios") or {}).get("nodes") or []) if s.get("name")],
                    "genres": [g["name"] for g in (jk.get("genres") or []) if g.get("name")]
                    or list((al or {}).get("genres") or []),
                    "source_type": _normalize_source(jk.get("source") or (al or {}).get("source")),
                    "episodes": jk.get("episodes") or (al or {}).get("episodes"),
                    "duration_minutes": (al or {}).get("duration") or 24,
                    "status": jk.get("status") or "Finished Airing",
                    "synopsis": _clean_html(jk.get("synopsis") or (al or {}).get("description")),
                    "mal_score": mal_score,
                    "anilist_score": al_score,
                    "verified_score": verified_score,
                    "members": int(jk.get("members") or (al or {}).get("popularity") or 0),
                    "broadcast_day_th": day_th,
                    "broadcast_time_th": time_th,
                    "next_episode_number": next_ep.get("episode"),
                    "next_airing_at": next_airing_iso,
                    "image_url": img_url,
                    "mal_url": jk.get("url"),
                    "anilist_url": (al or {}).get("siteUrl"),
                    "streaming_links": _extract_streaming_links(
                        title, anilist_links=(al or {}).get("externalLinks")
                    ),
                }
            )

        # Include remaining AniList-only items (especially useful when Jikan is rate-limited)
        for al in list(anilist_by_mal.values()) + anilist_unmatched:
            al_id = int(al["id"])
            title = ((al.get("title") or {}).get("romaji") or "Unknown").strip()
            al_score = int(al["averageScore"]) if al.get("averageScore") is not None else None
            next_ep = al.get("nextAiringEpisode") or {}
            next_airing_iso = (
                datetime.fromtimestamp(int(next_ep["airingAt"]), tz=timezone.utc).isoformat().replace("+00:00", "Z")
                if next_ep.get("airingAt")
                else None
            )
            merged.append(
                {
                    "id": int(al["idMal"]) if al.get("idMal") else al_id + 1_000_000,
                    "mal_id": int(al["idMal"]) if al.get("idMal") else None,
                    "anilist_id": al_id,
                    "title": title,
                    "title_english": (al.get("title") or {}).get("english"),
                    "title_japanese": (al.get("title") or {}).get("native"),
                    "format": _normalize_format(al.get("format")),
                    "season": season.lower(),
                    "season_year": year,
                    "studios": [s["name"] for s in ((al.get("studios") or {}).get("nodes") or []) if s.get("name")],
                    "genres": list(al.get("genres") or []),
                    "source_type": _normalize_source(al.get("source")),
                    "episodes": al.get("episodes"),
                    "duration_minutes": al.get("duration") or 24,
                    "status": (al.get("status") or "FINISHED").title(),
                    "synopsis": _clean_html(al.get("description")),
                    "mal_score": None,
                    "anilist_score": al_score,
                    "verified_score": round(al_score / 10.0, 2) if al_score is not None else None,
                    "members": int(al.get("popularity") or 0),
                    "broadcast_day_th": None,
                    "broadcast_time_th": None,
                    "next_episode_number": next_ep.get("episode"),
                    "next_airing_at": next_airing_iso,
                    "image_url": (al.get("coverImage") or {}).get("large"),
                    "mal_url": f"https://myanimelist.net/anime/{al['idMal']}" if al.get("idMal") else None,
                    "anilist_url": al.get("siteUrl"),
                    "streaming_links": _extract_streaming_links(title, anilist_links=al.get("externalLinks")),
                }
            )

        merged.sort(key=lambda x: -(x.get("members") or 0))
        return merged
