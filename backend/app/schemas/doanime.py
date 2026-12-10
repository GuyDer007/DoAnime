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


class ExternalResourceLink(BaseModel):
    name: str
    url: str


class DetailedTag(BaseModel):
    name: str
    rank: int = 0
    is_spoiler: bool = False
    description: str | None = None


class ScoreBucket(BaseModel):
    score: int
    votes: int
    percentage: float = 0.0


class StatusBucket(BaseModel):
    status: str
    amount: int


class EpisodeSummary(BaseModel):
    number: int
    title: str
    title_japanese: str | None = None
    aired: str | None = None
    filler: bool = False
    recap: bool = False
    score: float | None = None


class CharacterCredit(BaseModel):
    name: str
    role: str = "MAIN"
    image_url: str | None = None
    voice_actor: str | None = None
    voice_actor_image: str | None = None


class StaffCredit(BaseModel):
    name: str
    role: str
    image_url: str | None = None


class RelatedAnime(BaseModel):
    id: int
    mal_id: int | None = None
    anilist_id: int | None = None
    title: str
    relation_type: str
    format: str = "TV"
    image_url: str | None = None


class RecommendedAnime(BaseModel):
    id: int
    mal_id: int | None = None
    anilist_id: int | None = None
    title: str
    score: float | None = None
    image_url: str | None = None


class ThemeSongs(BaseModel):
    openings: list[str] = Field(default_factory=list)
    endings: list[str] = Field(default_factory=list)


class AnimeItem(BaseModel):
    id: int
    mal_id: int | None = None
    anilist_id: int | None = None
    title: str
    title_english: str | None = None
    title_japanese: str | None = None
    synonyms: list[str] = Field(default_factory=list)
    format: Literal["TV", "Movie", "OVA", "ONA", "Special"] = "TV"
    season: Literal["winter", "spring", "summer", "fall"] | None = None
    season_year: int = Field(..., ge=1963)
    studios: list[str] = Field(default_factory=list)
    producers: list[str] = Field(default_factory=list)
    licensors: list[str] = Field(default_factory=list)
    genres: list[str] = Field(default_factory=list)
    themes: list[str] = Field(default_factory=list)
    demographics: list[str] = Field(default_factory=list)
    tags_detailed: list[DetailedTag] = Field(default_factory=list)
    source_type: str = "Original"
    episodes: int | None = None
    duration_minutes: int | None = None
    status: str = "Currently Airing"
    aired_string: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    rating: str | None = None
    synopsis: str | None = None
    background: str | None = None
    mal_score: float | None = None
    scored_by: int | None = None
    anilist_score: int | None = None
    anilist_mean_score: int | None = None
    kitsu_score: float | None = None
    kitsu_rank: int | None = None
    kitsu_popularity: int | None = None
    kitsu_url: str | None = None
    kitsu_age_guide: str | None = None
    verified_score: float | None = None
    rank: int | None = None
    popularity_rank: int | None = None
    members: int = 0
    favorites: int | None = None
    hashtag: str | None = None
    broadcast_jst: str | None = None
    broadcast_day_th: str | None = None
    broadcast_time_th: str | None = None
    next_episode_number: int | None = None
    next_airing_at: str | None = None
    image_url: str | None = None
    banner_image: str | None = None
    trailer_youtube_id: str | None = None
    trailer_url: str | None = None
    mal_url: str | None = None
    anilist_url: str | None = None
    external_links: list[ExternalResourceLink] = Field(default_factory=list)
    streaming_links: list[StreamingLink] = Field(default_factory=list)
    characters: list[CharacterCredit] = Field(default_factory=list)
    staff: list[StaffCredit] = Field(default_factory=list)
    relations: list[RelatedAnime] = Field(default_factory=list)
    recommendations: list[RecommendedAnime] = Field(default_factory=list)
    theme_songs: ThemeSongs | None = None
    score_distribution: list[ScoreBucket] = Field(default_factory=list)
    status_distribution: list[StatusBucket] = Field(default_factory=list)
    episode_list: list[EpisodeSummary] = Field(default_factory=list)
    pictures: list[str] = Field(default_factory=list)
    details_loaded: bool = False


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
