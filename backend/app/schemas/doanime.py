"""Pydantic v2 schemas for DoAnime API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class StreamingLink(BaseModel):
    platform_name: str
    audio_sub_lang: str = "ซับไทย (TH Sub)"
    region: str = "TH"
    url: str
    is_official: bool = True


class AnimeItem(BaseModel):
    id: int
    mal_id: int | None = None
    anilist_id: int | None = None
    title: str
    title_english: str | None = None
    title_japanese: str | None = None
    format: Literal["TV", "Movie", "OVA", "ONA", "Special"] = "TV"
    season: Literal["winter", "spring", "summer", "fall"] | None = None
    season_year: int = Field(..., ge=1963)
    studios: list[str] = Field(default_factory=list)
    genres: list[str] = Field(default_factory=list)
    source_type: str = "Original"
    episodes: int | None = None
    duration_minutes: int | None = None
    status: str = "Currently Airing"
    synopsis: str | None = None
    mal_score: float | None = None
    anilist_score: int | None = None
    verified_score: float | None = None
    members: int = 0
    broadcast_day_th: str | None = None
    broadcast_time_th: str | None = None
    next_episode_number: int | None = None
    next_airing_at: str | None = None  # ISO-8601 UTC timestamp for live countdown
    image_url: str | None = None
    mal_url: str | None = None
    anilist_url: str | None = None
    streaming_links: list[StreamingLink] = Field(default_factory=list)


class HeadlineItem(BaseModel):
    id: int
    title: str
    summary: str | None = None
    category: str = "New Announcement"
    source_name: str = "AniList / MAL"
    source_url: str | None = None
    image_url: str | None = None
    published_at: str


class WatchlistEntry(BaseModel):
    anime_id: int
    title: str
    image_url: str | None = None
    season_year: int
    format: str = "TV"
    status: Literal["Watching", "Completed", "On-Hold", "Dropped", "Plan to Watch"] = "Watching"
    episodes_watched: int = Field(default=0, ge=0)
    total_episodes: int | None = None
    user_score: int = Field(default=0, ge=0, le=10)


class WatchlistUpsertRequest(BaseModel):
    anime_id: int
    status: Literal["Watching", "Completed", "On-Hold", "Dropped", "Plan to Watch"] = "Watching"
    episodes_watched: int = Field(default=0, ge=0)
    user_score: int = Field(default=0, ge=0, le=10)


class SyncRequest(BaseModel):
    year: int | None = Field(default=None, ge=1963, le=2100)
    season: Literal["winter", "spring", "summer", "fall"] | None = None


class SyncResponse(BaseModel):
    status: str
    synced_anime_count: int
    synced_headlines_count: int
    season: str
    year: int
    sources: list[str]
    synced_at: str
