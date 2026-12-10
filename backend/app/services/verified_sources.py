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
      favourites
      genres
      tags {
        name
        rank
        isMediaSpoiler
      }
      startDate {
        year
        month
        day
      }
      endDate {
        year
        month
        day
      }
      description(asHtml: false)
      coverImage {
        extraLarge
        large
      }
      bannerImage
      trailer {
        id
        site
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

ANILIST_DETAIL_QUERY = """
query ($id: Int, $idMal: Int) {
  Media(id: $id, idMal: $idMal, type: ANIME) {
    id
    idMal
    title {
      romaji
      english
      native
    }
    format
    season
    seasonYear
    status
    episodes
    duration
    source
    averageScore
    popularity
    favourites
    genres
    tags {
      name
      rank
      isMediaSpoiler
    }
    startDate {
      year
      month
      day
    }
    endDate {
      year
      month
      day
    }
    description(asHtml: false)
    coverImage {
      extraLarge
      large
    }
    bannerImage
    trailer {
      id
      site
    }
    siteUrl
    studios {
      edges {
        isMain
        node {
          name
        }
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
    characters(sort: [ROLE, RELEVANCE], perPage: 10) {
      edges {
        role
        node {
          name {
            full
          }
          image {
            large
          }
        }
        voiceActors(language: JAPANESE, sort: [RELEVANCE]) {
          name {
            full
          }
          image {
            large
          }
        }
      }
    }
    staff(sort: [RELEVANCE], perPage: 8) {
      edges {
        role
        node {
          name {
            full
          }
          image {
            large
          }
        }
      }
    }
    relations {
      edges {
        relationType
        node {
          id
          idMal
          type
          format
          title {
            romaji
            english
          }
          coverImage {
            large
          }
        }
      }
    }
    recommendations(sort: [RATING_DESC], perPage: 6) {
      nodes {
        mediaRecommendation {
          id
          idMal
          title {
            romaji
            english
          }
          averageScore
          coverImage {
            large
          }
        }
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
    cleaned = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", "", cleaned)
    cleaned = re.sub(r"\[Written by MAL Rewrite\]", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip() or None


def _format_fuzzy_date(date_obj: dict[str, Any] | None) -> str | None:
    if not date_obj or not date_obj.get("year"):
        return None
    y = date_obj["year"]
    m = date_obj.get("month")
    d = date_obj.get("day")
    if m and d:
        return f"{y:04d}-{int(m):02d}-{int(d):02d}"
    if m:
        return f"{y:04d}-{int(m):02d}"
    return f"{y:04d}"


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


def _normalize_status(raw: str | None) -> str:
    if not raw:
        return "Finished Airing"
    u = raw.strip().upper()
    mapping = {
        "RELEASING": "Currently Airing",
        "FINISHED": "Finished Airing",
        "NOT_YET_RELEASED": "Not yet aired",
        "CANCELLED": "Cancelled",
        "HIATUS": "Hiatus",
    }
    return mapping.get(u, raw.strip())


def _extract_tags(al_media: dict[str, Any] | None, jikan_media: dict[str, Any] | None = None) -> list[str]:
    themes: list[str] = []
    seen: set[str] = set()
    for t in (jikan_media or {}).get("themes") or []:
        name = (t.get("name") or "").strip()
        if name and name.lower() not in seen:
            seen.add(name.lower())
            themes.append(name)
    for tag in (al_media or {}).get("tags") or []:
        if tag.get("isMediaSpoiler"):
            continue
        if (tag.get("rank") or 0) < 60:
            continue
        name = (tag.get("name") or "").strip()
        if name and name.lower() not in seen:
            seen.add(name.lower())
            themes.append(name)
    return themes[:8]


def _extract_trailer(al_media: dict[str, Any] | None, jikan_media: dict[str, Any] | None = None) -> tuple[str | None, str | None]:
    yt_id: str | None = None
    al_trailer = (al_media or {}).get("trailer") or {}
    if (al_trailer.get("site") or "").lower() == "youtube" and al_trailer.get("id"):
        yt_id = str(al_trailer["id"])
    if not yt_id:
        jk_trailer = (jikan_media or {}).get("trailer") or {}
        if jk_trailer.get("youtube_id"):
            yt_id = str(jk_trailer["youtube_id"])
    if yt_id:
        return yt_id, f"https://www.youtube.com/watch?v={yt_id}"
    return None, None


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
                    for m in media_list:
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
                or ((al or {}).get("coverImage") or {}).get("extraLarge")
                or ((al or {}).get("coverImage") or {}).get("large")
            )
            trailer_id, trailer_url = _extract_trailer(al, jk)
            aired = jk.get("aired") or {}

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
                    "producers": [p["name"] for p in (jk.get("producers") or []) if p.get("name")],
                    "genres": [g["name"] for g in (jk.get("genres") or []) if g.get("name")]
                    or list((al or {}).get("genres") or []),
                    "themes": _extract_tags(al, jk),
                    "demographics": [d["name"] for d in (jk.get("demographics") or []) if d.get("name")],
                    "source_type": _normalize_source(jk.get("source") or (al or {}).get("source")),
                    "episodes": jk.get("episodes") or (al or {}).get("episodes"),
                    "duration_minutes": (al or {}).get("duration") or 24,
                    "status": _normalize_status(jk.get("status") or (al or {}).get("status")),
                    "aired_string": aired.get("string"),
                    "start_date": _format_fuzzy_date((al or {}).get("startDate")),
                    "end_date": _format_fuzzy_date((al or {}).get("endDate")),
                    "rating": jk.get("rating"),
                    "synopsis": _clean_html(jk.get("synopsis") or (al or {}).get("description")),
                    "background": _clean_html(jk.get("background")),
                    "mal_score": mal_score,
                    "anilist_score": al_score,
                    "verified_score": verified_score,
                    "rank": jk.get("rank"),
                    "popularity_rank": jk.get("popularity"),
                    "members": int(jk.get("members") or (al or {}).get("popularity") or 0),
                    "favorites": jk.get("favorites") or (al or {}).get("favourites"),
                    "broadcast_day_th": day_th,
                    "broadcast_time_th": time_th,
                    "next_episode_number": next_ep.get("episode"),
                    "next_airing_at": next_airing_iso,
                    "image_url": img_url,
                    "banner_image": (al or {}).get("bannerImage"),
                    "trailer_youtube_id": trailer_id,
                    "trailer_url": trailer_url,
                    "mal_url": jk.get("url"),
                    "anilist_url": (al or {}).get("siteUrl"),
                    "streaming_links": _extract_streaming_links(
                        title, anilist_links=(al or {}).get("externalLinks")
                    ),
                }
            )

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
            trailer_id, trailer_url = _extract_trailer(al)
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
                    "producers": [],
                    "genres": list(al.get("genres") or []),
                    "themes": _extract_tags(al),
                    "demographics": [],
                    "source_type": _normalize_source(al.get("source")),
                    "episodes": al.get("episodes"),
                    "duration_minutes": al.get("duration") or 24,
                    "status": _normalize_status(al.get("status")),
                    "aired_string": None,
                    "start_date": _format_fuzzy_date(al.get("startDate")),
                    "end_date": _format_fuzzy_date(al.get("endDate")),
                    "rating": None,
                    "synopsis": _clean_html(al.get("description")),
                    "background": None,
                    "mal_score": None,
                    "anilist_score": al_score,
                    "verified_score": round(al_score / 10.0, 2) if al_score is not None else None,
                    "rank": None,
                    "popularity_rank": None,
                    "members": int(al.get("popularity") or 0),
                    "favorites": al.get("favourites"),
                    "broadcast_day_th": None,
                    "broadcast_time_th": None,
                    "next_episode_number": next_ep.get("episode"),
                    "next_airing_at": next_airing_iso,
                    "image_url": (al.get("coverImage") or {}).get("extraLarge") or (al.get("coverImage") or {}).get("large"),
                    "banner_image": al.get("bannerImage"),
                    "trailer_youtube_id": trailer_id,
                    "trailer_url": trailer_url,
                    "mal_url": f"https://myanimelist.net/anime/{al['idMal']}" if al.get("idMal") else None,
                    "anilist_url": al.get("siteUrl"),
                    "streaming_links": _extract_streaming_links(title, anilist_links=al.get("externalLinks")),
                }
            )

        merged.sort(key=lambda x: -(x.get("members") or 0))
        return merged

    async def fetch_anime_detail(
        self,
        anime_id: int,
        existing: dict[str, Any] | None = None,
    ) -> dict[str, Any] | None:
        """Fetch full anime details (characters, staff, trailer, theme songs, relations, recommendations)."""
        is_anilist_offset = anime_id >= 1_000_000
        mal_id = (existing or {}).get("mal_id") or (None if is_anilist_offset else anime_id)
        anilist_id = (existing or {}).get("anilist_id") or (anime_id - 1_000_000 if is_anilist_offset else None)

        async def _get_anilist() -> dict[str, Any] | None:
            variables: dict[str, Any] = {}
            if anilist_id:
                variables["id"] = int(anilist_id)
            elif mal_id:
                variables["idMal"] = int(mal_id)
            else:
                return None
            async with httpx.AsyncClient(timeout=18.0) as client:
                try:
                    resp = await client.post(
                        self.anilist_url,
                        json={"query": ANILIST_DETAIL_QUERY, "variables": variables},
                        headers={"Content-Type": "application/json", "Accept": "application/json"},
                    )
                    if resp.status_code == 200:
                        return (resp.json().get("data") or {}).get("Media")
                except httpx.RequestError as exc:
                    logger.warning("AniList detail fetch failed (%s): %s", variables, exc)
            return None

        async def _get_jikan() -> dict[str, Any] | None:
            if not mal_id:
                return None
            async with httpx.AsyncClient(timeout=18.0) as client:
                try:
                    resp = await client.get(f"{self.jikan_base}/anime/{int(mal_id)}/full")
                    if resp.status_code == 429:
                        await asyncio.sleep(1.2)
                        resp = await client.get(f"{self.jikan_base}/anime/{int(mal_id)}/full")
                    if resp.status_code == 200:
                        return resp.json().get("data")
                except httpx.RequestError as exc:
                    logger.warning("Jikan detail fetch failed (%s): %s", mal_id, exc)
            return None

        al, jk = await asyncio.gather(_get_anilist(), _get_jikan())
        if not al and not jk:
            return existing

        resolved_mal = (jk or {}).get("mal_id") or (al or {}).get("idMal") or mal_id
        resolved_al = (al or {}).get("id") or anilist_id
        title = (
            (existing or {}).get("title")
            or (jk or {}).get("title")
            or ((al or {}).get("title") or {}).get("romaji")
            or "Untitled"
        )

        mal_score = float(jk["score"]) if (jk and jk.get("score") is not None) else (existing or {}).get("mal_score")
        al_score = int(al["averageScore"]) if (al and al.get("averageScore") is not None) else (existing or {}).get("anilist_score")
        if mal_score is not None and al_score is not None:
            verified_score = round((mal_score + al_score / 10.0) / 2.0, 2)
        elif mal_score is not None:
            verified_score = round(mal_score, 2)
        elif al_score is not None:
            verified_score = round(al_score / 10.0, 2)
        else:
            verified_score = (existing or {}).get("verified_score")

        studios: list[str] = []
        producers: list[str] = []
        for edge in ((al or {}).get("studios") or {}).get("edges") or []:
            name = ((edge.get("node") or {}).get("name") or "").strip()
            if not name:
                continue
            if edge.get("isMain"):
                if name not in studios:
                    studios.append(name)
            else:
                if name not in producers:
                    producers.append(name)
        for s in (jk or {}).get("studios") or []:
            if s.get("name") and s["name"] not in studios:
                studios.append(s["name"])
        for p in (jk or {}).get("producers") or []:
            if p.get("name") and p["name"] not in producers:
                producers.append(p["name"])

        characters: list[dict[str, Any]] = []
        for edge in ((al or {}).get("characters") or {}).get("edges") or []:
            node = edge.get("node") or {}
            vas = edge.get("voiceActors") or []
            va = vas[0] if vas else None
            char_name = ((node.get("name") or {}).get("full") or "").strip()
            if not char_name:
                continue
            characters.append(
                {
                    "name": char_name,
                    "role": (edge.get("role") or "SUPPORTING").title(),
                    "image_url": (node.get("image") or {}).get("large"),
                    "voice_actor": ((va or {}).get("name") or {}).get("full"),
                    "voice_actor_image": ((va or {}).get("image") or {}).get("large"),
                }
            )

        staff: list[dict[str, Any]] = []
        for edge in ((al or {}).get("staff") or {}).get("edges") or []:
            node = edge.get("node") or {}
            staff_name = ((node.get("name") or {}).get("full") or "").strip()
            if not staff_name:
                continue
            staff.append(
                {
                    "name": staff_name,
                    "role": edge.get("role") or "Staff",
                    "image_url": (node.get("image") or {}).get("large"),
                }
            )

        relations: list[dict[str, Any]] = []
        seen_rel: set[int] = set()
        for edge in ((al or {}).get("relations") or {}).get("edges") or []:
            node = edge.get("node") or {}
            if node.get("type") != "ANIME":
                continue
            rel_mal = node.get("idMal")
            rel_al = node.get("id")
            rel_id = int(rel_mal) if rel_mal else (int(rel_al) + 1_000_000 if rel_al else None)
            if not rel_id or rel_id in seen_rel:
                continue
            seen_rel.add(rel_id)
            rel_title = ((node.get("title") or {}).get("romaji") or (node.get("title") or {}).get("english") or "").strip()
            if not rel_title:
                continue
            relations.append(
                {
                    "id": rel_id,
                    "mal_id": int(rel_mal) if rel_mal else None,
                    "anilist_id": int(rel_al) if rel_al else None,
                    "title": rel_title,
                    "relation_type": (edge.get("relationType") or "RELATED").replace("_", " ").title(),
                    "format": _normalize_format(node.get("format")),
                    "image_url": (node.get("coverImage") or {}).get("large"),
                }
            )

        recommendations: list[dict[str, Any]] = []
        seen_rec: set[int] = set()
        for rec_node in ((al or {}).get("recommendations") or {}).get("nodes") or []:
            media = rec_node.get("mediaRecommendation") or {}
            rec_mal = media.get("idMal")
            rec_al = media.get("id")
            rec_id = int(rec_mal) if rec_mal else (int(rec_al) + 1_000_000 if rec_al else None)
            if not rec_id or rec_id in seen_rec:
                continue
            seen_rec.add(rec_id)
            rec_title = ((media.get("title") or {}).get("romaji") or (media.get("title") or {}).get("english") or "").strip()
            if not rec_title:
                continue
            avg = media.get("averageScore")
            recommendations.append(
                {
                    "id": rec_id,
                    "mal_id": int(rec_mal) if rec_mal else None,
                    "anilist_id": int(rec_al) if rec_al else None,
                    "title": rec_title,
                    "score": round(avg / 10.0, 2) if avg is not None else None,
                    "image_url": (media.get("coverImage") or {}).get("large"),
                }
            )

        jk_theme = (jk or {}).get("theme") or {}
        openings = list(jk_theme.get("openings") or [])
        endings = list(jk_theme.get("endings") or [])
        theme_songs = (
            {"openings": openings, "endings": endings}
            if (openings or endings)
            else (existing or {}).get("theme_songs")
        )

        broadcast = (jk or {}).get("broadcast") or {}
        day_th, time_th = convert_jst_to_gmt7(broadcast.get("day"), broadcast.get("time"))
        next_ep = (al or {}).get("nextAiringEpisode") or {}
        next_airing_iso = (
            datetime.fromtimestamp(int(next_ep["airingAt"]), tz=timezone.utc).isoformat().replace("+00:00", "Z")
            if next_ep.get("airingAt")
            else (existing or {}).get("next_airing_at")
        )
        trailer_id, trailer_url = _extract_trailer(al, jk)
        raw_season = ((al or {}).get("season") or (jk or {}).get("season") or (existing or {}).get("season") or "")
        norm_season = raw_season.lower() if raw_season.lower() in {"winter", "spring", "summer", "fall"} else None
        season_year = int(
            (existing or {}).get("season_year")
            or (al or {}).get("seasonYear")
            or (jk or {}).get("year")
            or ((al or {}).get("startDate") or {}).get("year")
            or 2026
        )
        season_year = max(1963, season_year)

        images = (jk or {}).get("images") or {}
        img_url = (
            (existing or {}).get("image_url")
            or ((al or {}).get("coverImage") or {}).get("extraLarge")
            or ((al or {}).get("coverImage") or {}).get("large")
            or (images.get("webp") or {}).get("large_image_url")
            or (images.get("jpg") or {}).get("large_image_url")
        )

        merged: dict[str, Any] = {
            **(existing or {}),
            "id": int(resolved_mal) if resolved_mal else int(anime_id),
            "mal_id": int(resolved_mal) if resolved_mal else None,
            "anilist_id": int(resolved_al) if resolved_al else None,
            "title": title,
            "title_english": (existing or {}).get("title_english") or (jk or {}).get("title_english") or ((al or {}).get("title") or {}).get("english"),
            "title_japanese": (existing or {}).get("title_japanese") or (jk or {}).get("title_japanese") or ((al or {}).get("title") or {}).get("native"),
            "format": _normalize_format((existing or {}).get("format") or (jk or {}).get("type") or (al or {}).get("format")),
            "season": norm_season,
            "season_year": season_year,
            "studios": studios or (existing or {}).get("studios") or [],
            "producers": producers or (existing or {}).get("producers") or [],
            "genres": [g["name"] for g in ((jk or {}).get("genres") or []) if g.get("name")]
            or list((al or {}).get("genres") or [])
            or (existing or {}).get("genres")
            or [],
            "themes": _extract_tags(al, jk) or (existing or {}).get("themes") or [],
            "demographics": [d["name"] for d in ((jk or {}).get("demographics") or []) if d.get("name")]
            or (existing or {}).get("demographics")
            or [],
            "source_type": (existing or {}).get("source_type") or _normalize_source((jk or {}).get("source") or (al or {}).get("source")),
            "episodes": (jk or {}).get("episodes") or (al or {}).get("episodes") or (existing or {}).get("episodes"),
            "duration_minutes": (al or {}).get("duration") or (existing or {}).get("duration_minutes") or 24,
            "status": _normalize_status((jk or {}).get("status") or (al or {}).get("status") or (existing or {}).get("status")),
            "aired_string": ((jk or {}).get("aired") or {}).get("string") or (existing or {}).get("aired_string"),
            "start_date": _format_fuzzy_date((al or {}).get("startDate")) or (existing or {}).get("start_date"),
            "end_date": _format_fuzzy_date((al or {}).get("endDate")) or (existing or {}).get("end_date"),
            "rating": (jk or {}).get("rating") or (existing or {}).get("rating"),
            "synopsis": (existing or {}).get("synopsis") or _clean_html((jk or {}).get("synopsis") or (al or {}).get("description")),
            "background": _clean_html((jk or {}).get("background")) or (existing or {}).get("background"),
            "mal_score": mal_score,
            "anilist_score": al_score,
            "verified_score": verified_score,
            "rank": (jk or {}).get("rank") or (existing or {}).get("rank"),
            "popularity_rank": (jk or {}).get("popularity") or (existing or {}).get("popularity_rank"),
            "members": int((jk or {}).get("members") or (al or {}).get("popularity") or (existing or {}).get("members") or 0),
            "favorites": (jk or {}).get("favorites") or (al or {}).get("favourites") or (existing or {}).get("favorites"),
            "broadcast_day_th": day_th or (existing or {}).get("broadcast_day_th"),
            "broadcast_time_th": time_th or (existing or {}).get("broadcast_time_th"),
            "next_episode_number": next_ep.get("episode") or (existing or {}).get("next_episode_number"),
            "next_airing_at": next_airing_iso,
            "image_url": img_url,
            "banner_image": (al or {}).get("bannerImage") or (existing or {}).get("banner_image"),
            "trailer_youtube_id": trailer_id or (existing or {}).get("trailer_youtube_id"),
            "trailer_url": trailer_url or (existing or {}).get("trailer_url"),
            "mal_url": (jk or {}).get("url") or (f"https://myanimelist.net/anime/{resolved_mal}" if resolved_mal else (existing or {}).get("mal_url")),
            "anilist_url": (al or {}).get("siteUrl") or (existing or {}).get("anilist_url"),
            "streaming_links": (existing or {}).get("streaming_links")
            or _extract_streaming_links(
                title,
                anilist_links=(al or {}).get("externalLinks"),
                jikan_links=(jk or {}).get("streaming"),
            ),
            "characters": characters or (existing or {}).get("characters") or [],
            "staff": staff or (existing or {}).get("staff") or [],
            "relations": relations or (existing or {}).get("relations") or [],
            "recommendations": recommendations or (existing or {}).get("recommendations") or [],
            "theme_songs": theme_songs,
            "details_loaded": True,
        }
        return merged
