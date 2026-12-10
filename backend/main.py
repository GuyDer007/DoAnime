"""DoAnime FastAPI Backend — Verified Seasonal Anime Schedule (1963 - Present),
Jikan API v4 + AniList GraphQL Integration & Hourly APScheduler Auto-Sync.

Run from `/backend`:
    uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.schemas.doanime import (
    AnimeItem,
    HeadlineItem,
    SyncRequest,
    SyncResponse,
    WatchlistEntry,
    WatchlistUpsertRequest,
)
from app.services.sync_scheduler import DoAnimeStoreAndScheduler

settings = get_settings()
store = DoAnimeStoreAndScheduler()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    store.start_scheduler()
    warmup_task = asyncio.create_task(store.warmup_initial_data())
    try:
        yield
    finally:
        if not warmup_task.done():
            warmup_task.cancel()
        store.stop_scheduler()


app = FastAPI(
    title=settings.app_name,
    description=(
        "DoAnime Verified Seasonal Anime API — ข้อมูลรับรองจาก MyAnimeList (Jikan v4) "
        "และ AniList GraphQL ตั้งแต่ปี 1963 ถึงปัจจุบัน พร้อมระบบ Cron Job อัปเดตอัตโนมัติทุกชั่วโมง"
    ),
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list or ["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["System"])
async def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "DoAnime Verified DB API",
        "scheduler_running": store.scheduler.running,
        "next_hourly_sync_utc": store.next_sync_iso(),
        "last_sync_at": store.last_sync_at,
        "cached_anime_count": len(store.anime_by_id),
        "synced_seasons_count": len(store.synced_seasons),
    }


@app.get("/api/anime/season", response_model=list[AnimeItem], tags=["Seasonal Chart"])
async def get_seasonal_anime(
    year: int = Query(default=2026, ge=1963, le=2100),
    season: str = Query(default="fall", pattern="^(winter|spring|summer|fall)$"),
    format: str = Query(default="All", description="TV, Movie, OVA, All, Streams, Static"),
    platform: str | None = Query(default=None),
    q: str | None = Query(default=None),
    auto_fetch: bool = Query(default=True, description="ดึงจาก Jikan + AniList อัตโนมัติหากยังไม่ได้ซิงค์"),
) -> list[AnimeItem]:
    season_low = season.lower()

    if auto_fetch and (year, season_low) not in store.synced_seasons:
        await store.sync_season(year=year, season=season_low, include_headlines=False)

    items = [
        a
        for a in store.anime_by_id.values()
        if a.get("season_year") == year and (a.get("season") or "").lower() == season_low
    ]

    fmt_low = format.lower()
    if fmt_low == "tv":
        items = [a for a in items if a.get("format") == "TV"]
    elif fmt_low in {"movie", "movies"}:
        items = [a for a in items if a.get("format") == "Movie"]
    elif fmt_low in {"ova", "ovas"}:
        items = [a for a in items if a.get("format") in {"OVA", "ONA", "Special"}]
    elif fmt_low == "streams":
        items = [a for a in items if len(a.get("streaming_links") or []) > 0]

    if platform and platform.lower() != "all":
        p_low = platform.lower()
        items = [
            a
            for a in items
            if any((sl.get("platform_name") or "").lower() == p_low for sl in (a.get("streaming_links") or []))
        ]

    if q and q.strip():
        ql = q.strip().lower()
        items = [
            a
            for a in items
            if ql in (a.get("title") or "").lower()
            or ql in (a.get("title_english") or "").lower()
            or any(ql in s.lower() for s in (a.get("studios") or []))
        ]

    items.sort(key=lambda x: -(x.get("members") or 0))
    return [AnimeItem(**a) for a in items]


@app.get("/api/anime/browse", response_model=list[AnimeItem], tags=["Historical Browse"])
async def browse_by_era(
    start_year: int = Query(default=1963, ge=1963, le=2100),
    end_year: int = Query(default=2026, ge=1963, le=2100),
    q: str | None = Query(default=None),
) -> list[AnimeItem]:
    items = [
        a
        for a in store.anime_by_id.values()
        if start_year <= int(a.get("season_year", 2026)) <= end_year
    ]
    if q and q.strip():
        ql = q.strip().lower()
        items = [a for a in items if ql in (a.get("title") or "").lower()]
    items.sort(key=lambda x: (-(x.get("season_year") or 0), -(x.get("verified_score") or 0)))
    return [AnimeItem(**a) for a in items]


@app.get("/api/anime/{anime_id}", response_model=AnimeItem, tags=["Anime Detail"])
async def get_anime_detail(anime_id: int) -> AnimeItem:
    """Return full enriched anime details including characters, staff, trailer, theme songs & relations."""
    anime = await store.get_anime_detail(anime_id)
    if not anime:
        raise HTTPException(status_code=404, detail="Anime not found")
    return AnimeItem(**anime)


@app.get("/api/schedule", response_model=dict[str, list[AnimeItem]], tags=["Schedule"])
async def get_weekly_schedule(
    platform: str | None = Query(default=None),
) -> dict[str, list[AnimeItem]]:
    """Return ONLY genuinely currently-airing anime grouped by Thailand GMT+7 broadcast day."""
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    grouped: dict[str, list[AnimeItem]] = {d: [] for d in days}

    airing_items = await store.get_live_schedule()
    for a in airing_items:
        day = a.get("broadcast_day_th")
        if day not in grouped:
            continue
        if platform and platform.lower() != "all":
            if not any((sl.get("platform_name") or "").lower() == platform.lower() for sl in (a.get("streaming_links") or [])):
                continue
        grouped[day].append(AnimeItem(**a))

    for d in days:
        grouped[d].sort(key=lambda x: (x.broadcast_time_th or "99:99", -x.members))
    return grouped


@app.get("/api/headlines", response_model=list[HeadlineItem], tags=["Headlines"])
async def get_headlines() -> list[HeadlineItem]:
    if not store.headlines_synced:
        new_headlines = await store.fetcher.fetch_upcoming_headlines(per_page=10)
        if new_headlines:
            existing_titles = {h["title"] for h in store.headlines}
            for h in new_headlines:
                if h["title"] not in existing_titles:
                    store.headlines.insert(0, h)
            store.headlines = store.headlines[:30]
            store.headlines_synced = True
    return [HeadlineItem(**h) for h in store.headlines]


@app.get("/api/watchlist", response_model=list[WatchlistEntry], tags=["Watchlist"])
async def get_watchlist() -> list[WatchlistEntry]:
    return [WatchlistEntry(**w) for w in store.watchlist.values()]


@app.post("/api/watchlist", response_model=WatchlistEntry, tags=["Watchlist"])
async def upsert_watchlist(payload: WatchlistUpsertRequest) -> WatchlistEntry:
    anime = store.anime_by_id.get(payload.anime_id)
    if not anime:
        raise HTTPException(status_code=404, detail="Anime not found")
    entry = {
        "anime_id": payload.anime_id,
        "title": anime["title"],
        "image_url": anime.get("image_url"),
        "season_year": anime["season_year"],
        "format": anime.get("format", "TV"),
        "status": payload.status,
        "episodes_watched": payload.episodes_watched,
        "total_episodes": anime.get("episodes"),
        "user_score": payload.user_score,
    }
    store.watchlist[payload.anime_id] = entry
    return WatchlistEntry(**entry)


@app.delete("/api/watchlist/{anime_id}", tags=["Watchlist"])
async def delete_watchlist(anime_id: int) -> dict[str, bool]:
    return {"deleted": store.watchlist.pop(anime_id, None) is not None}


@app.post("/api/sync", response_model=SyncResponse, tags=["Live Sync"])
async def trigger_live_sync(payload: SyncRequest | None = None) -> SyncResponse:
    """Manual trigger syncing Jikan v4 + AniList GraphQL immediately."""
    now = datetime.now(timezone.utc)
    month = now.month
    default_season = "winter" if month <= 3 else "spring" if month <= 6 else "summer" if month <= 9 else "fall"

    target_year = payload.year if (payload and payload.year) else now.year
    target_season = payload.season if (payload and payload.season) else default_season

    result = await store.sync_season(year=target_year, season=target_season, include_headlines=True)
    return SyncResponse(**result)
