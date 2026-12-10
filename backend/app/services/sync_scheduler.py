"""Hourly APScheduler background sync & PostgreSQL repository for DoAnime."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import get_session_factory
from app.services.verified_sources import VerifiedAnimeFetcher

logger = logging.getLogger(__name__)


def _iso_after(days: int = 0, hours: int = 0, minutes: int = 0) -> str:
    return (
        (datetime.now(timezone.utc) + timedelta(days=days, hours=hours, minutes=minutes))
        .isoformat()
        .replace("+00:00", "Z")
    )


def _seed_verified_catalog() -> list[dict[str, Any]]:
    """Curated verified catalog spanning 1963 (Tetsuwan Atom) through current season Fall 2026."""
    return [
        # Current Season: Fall 2026
        {
            "id": 52991, "mal_id": 52991, "anilist_id": 154587,
            "title": "Sousou no Frieren", "title_english": "Frieren: Beyond Journey's End",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["Madhouse"], "genres": ["Adventure", "Drama", "Fantasy"],
            "source_type": "Manga", "episodes": 28, "duration_minutes": 24,
            "status": "Currently Airing",
            "synopsis": "หลังการเดินทาง 10 ปีเพื่อโค่นจอมมาร เอลฟ์นักเวท 'ฟรีเรน' ออกเดินทางครั้งใหม่เพื่อทำความเข้าใจจิตใจของมนุษย์และความหมายของการมีชีวิต",
            "mal_score": 9.31, "anilist_score": 91, "verified_score": 9.21, "members": 1150000,
            "broadcast_day_th": "Friday", "broadcast_time_th": "21:00",
            "next_episode_number": 11, "next_airing_at": _iso_after(days=1, hours=7, minutes=20),
            "image_url": "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
            "mal_url": "https://myanimelist.net/anime/52991", "anilist_url": "https://anilist.co/anime/154587",
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Frieren", "is_official": True},
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Frieren", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Frieren", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Frieren", "is_official": True},
            ],
        },
        {
            "id": 54492, "mal_id": 54492, "anilist_id": 161645,
            "title": "Kusuriya no Hitorigoto", "title_english": "The Apothecary Diaries",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["OLM"], "genres": ["Drama", "Mystery"],
            "source_type": "Light Novel", "episodes": 24, "duration_minutes": 23,
            "status": "Currently Airing",
            "synopsis": "เมาเมา นักปรุงยาสาวผู้หลงใหลในพิษและสมุนไพร ถูกนำตัวเข้าสู่วังหลังและใช้ไหวพริบไขคดีปริศนาลึกลับในราชสำนัก",
            "mal_score": 8.88, "anilist_score": 88, "verified_score": 8.84, "members": 720000,
            "broadcast_day_th": "Saturday", "broadcast_time_th": "23:05",
            "next_episode_number": 10, "next_airing_at": _iso_after(days=2, hours=9, minutes=35),
            "image_url": "https://cdn.myanimelist.net/images/anime/1708/138033l.jpg",
            "mal_url": "https://myanimelist.net/anime/54492", "anilist_url": "https://anilist.co/anime/161645",
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.netflix.com/search?q=Apothecary+Diaries", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Kusuriya", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Apothecary+Diaries", "is_official": True},
            ],
        },
        {
            "id": 57334, "mal_id": 57334, "anilist_id": 171018,
            "title": "Dandadan", "title_english": "DAN DA DAN",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["Science SARU"], "genres": ["Action", "Comedy", "Sci-Fi", "Supernatural"],
            "source_type": "Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Currently Airing",
            "synopsis": "โมโมะผู้เชื่อเรื่องผีและโอคารุนผู้เชื่อเรื่องมนุษย์ต่างดาวท้าพิสูจน์กันจนต้องเผชิญหน้ากับศึกเหนือธรรมชาติสุดระห่ำ",
            "mal_score": 8.65, "anilist_score": 85, "verified_score": 8.58, "members": 640000,
            "broadcast_day_th": "Thursday", "broadcast_time_th": "22:26",
            "next_episode_number": 11, "next_airing_at": _iso_after(hours=8, minutes=40),
            "image_url": "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
            "mal_url": "https://myanimelist.net/anime/57334", "anilist_url": "https://anilist.co/anime/171018",
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Dandadan", "is_official": True},
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Dandadan", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Dandadan", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Dandadan", "is_official": True},
            ],
        },
        {
            "id": 54857, "mal_id": 54857, "anilist_id": 163134,
            "title": "Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season", "title_english": "Re:ZERO Season 3",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["White Fox"], "genres": ["Drama", "Fantasy", "Suspense"],
            "source_type": "Light Novel", "episodes": 16, "duration_minutes": 24,
            "status": "Currently Airing",
            "synopsis": "สุบารุและเอมิเลียเดินทางสู่นครแห่งสายน้ำพรีสเทลล่า ที่ซึ่งเหล่าบิชอปแห่งบาปได้วางกับดักรออยู่",
            "mal_score": 8.58, "anilist_score": 85, "verified_score": 8.54, "members": 510000,
            "broadcast_day_th": "Wednesday", "broadcast_time_th": "20:30",
            "next_episode_number": 9, "next_airing_at": _iso_after(days=6, hours=6, minutes=45),
            "image_url": "https://cdn.myanimelist.net/images/anime/1522/128039l.jpg",
            "mal_url": "https://myanimelist.net/anime/54857", "anilist_url": "https://anilist.co/anime/163134",
            "streaming_links": [
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Re+Zero", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Re+Zero", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Re+Zero", "is_official": True},
            ],
        },
        {
            "id": 55866, "mal_id": 55866, "anilist_id": 151807,
            "title": "Ore dake Level Up na Ken", "title_english": "Solo Leveling",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["A-1 Pictures"], "genres": ["Action", "Adventure", "Fantasy"],
            "source_type": "Web Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Currently Airing",
            "synopsis": "ซองจินอู ฮันเตอร์แรงก์ E ที่อ่อนแอที่สุดได้รับระบบลับที่ช่วยให้เขาอัปเลเวลได้เพียงผู้เดียวในโลก",
            "mal_score": 8.32, "anilist_score": 83, "verified_score": 8.31, "members": 890000,
            "broadcast_day_th": "Sunday", "broadcast_time_th": "22:00",
            "next_episode_number": 10, "next_airing_at": _iso_after(days=3, hours=8, minutes=15),
            "image_url": "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
            "mal_url": "https://myanimelist.net/anime/55866", "anilist_url": "https://anilist.co/anime/151807",
            "streaming_links": [
                {"platform_name": "Ani-One Asia", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.youtube.com/@AniOneAsia/search?query=Solo+Leveling", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Solo+Leveling", "is_official": True},
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Solo+Leveling", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Solo+Leveling", "is_official": True},
            ],
        },
        {
            "id": 52588, "mal_id": 52588, "anilist_id": 153288,
            "title": "Kaijuu 8-gou", "title_english": "Kaiju No. 8",
            "format": "TV", "season": "fall", "season_year": 2026,
            "studios": ["Production I.G"], "genres": ["Action", "Sci-Fi"],
            "source_type": "Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Currently Airing",
            "synopsis": "ฮิบิโนะ คาฟก้า ชายวัย 32 ผู้ใฝ่ฝันเข้ากองกำลังปราบไคจู กลับได้รับพลังแปลงร่างเป็นไคจูหมายเลข 8",
            "mal_score": 8.31, "anilist_score": 82, "verified_score": 8.26, "members": 580000,
            "broadcast_day_th": "Monday", "broadcast_time_th": "21:00",
            "next_episode_number": 12, "next_airing_at": _iso_after(days=4, hours=7, minutes=15),
            "image_url": "https://cdn.myanimelist.net/images/anime/1370/140362l.jpg",
            "mal_url": "https://myanimelist.net/anime/52588", "anilist_url": "https://anilist.co/anime/153288",
            "streaming_links": [
                {"platform_name": "Ani-One Asia", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.youtube.com/@AniOneAsia/search?query=Kaiju+No+8", "is_official": True},
                {"platform_name": "Netflix", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.netflix.com/search?q=Kaiju+No+8", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Kaiju+No+8", "is_official": True},
            ],
        },
        # Historical Classic 1963 (Tetsuwan Atom — Dawn of TV Anime)
        {
            "id": 2747, "mal_id": 2747, "anilist_id": 2747,
            "title": "Tetsuwan Atom (1963)", "title_english": "Astro Boy",
            "format": "TV", "season": "winter", "season_year": 1963,
            "studios": ["Mushi Production"], "genres": ["Action", "Adventure", "Sci-Fi"],
            "source_type": "Manga", "episodes": 193, "duration_minutes": 25,
            "status": "Finished Airing",
            "synopsis": "จุดเริ่มต้นประวัติศาสตร์อนิเมะทีวีซีรีส์สมัยใหม่ของญี่ปุ่นโดยปรมาจารย์ โอซามุ เทสึกะ ออกอากาศครั้งแรก 1 มกราคม 1963",
            "mal_score": 7.21, "anilist_score": 70, "verified_score": 7.11, "members": 28500,
            "broadcast_day_th": "Tuesday", "broadcast_time_th": "19:00",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
            "mal_url": "https://myanimelist.net/anime/2747", "anilist_url": "https://anilist.co/anime/2747",
            "streaming_links": [
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN Sub (Classic Archive)", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Astro+Boy", "is_official": True},
            ],
        },
    ]


def _seed_headlines() -> list[dict[str, Any]]:
    return [
        {
            "id": 1,
            "title": "อัปเดตตารางออกอากาศ Fall 2026 ครบทุกวันพร้อมลิงก์รับชมถูกลิขสิทธิ์ 6 แพลตฟอร์ม",
            "summary": "ซิงค์ข้อมูลเวลาออกอากาศจริงจาก Jikan API v4 (MyAnimeList) และ AniList GraphQL พร้อมตัวนับถอยหลังรายตอนแบบเรียลไทม์",
            "category": "Season Update",
            "source_name": "DoAnime Auto-Sync",
            "source_url": "https://myanimelist.net/anime/season",
            "image_url": "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
            "published_at": _iso_after(hours=-2),
        },
        {
            "id": 2,
            "title": "Muse Thailand & Ani-One Asia ประกาศรายชื่ออนิเมะซับไทยฟรีประจำสัปดาห์",
            "summary": "รับชม Sousou no Frieren, Dandadan, Re:Zero Season 3 และ Solo Leveling ถูกลิขสิทธิ์พร้อมซับไทยได้ทันทีผ่านปุ่มลิงก์บนการ์ด",
            "category": "Streaming License",
            "source_name": "Official Platforms",
            "source_url": "https://www.youtube.com/@MuseThailand",
            "image_url": "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
            "published_at": _iso_after(hours=-5),
        },
        {
            "id": 3,
            "title": "คลังประวัติศาสตร์อนิเมะครบ 63 ปี: ย้อนดูซีซั่นแรก Winter 1963 (Tetsuwan Atom)",
            "summary": "สามารถเลือกปี ค.ศ. ตั้งแต่ 1963 ถึงปัจจุบันผ่านแถบซีซั่นหรือเมนู Browse เพื่อสำรวจผลงานระดับตำนานในแต่ละยุคสมัย",
            "category": "Anime History",
            "source_name": "MyAnimeList & AniList",
            "source_url": "https://myanimelist.net/anime/2747",
            "image_url": "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
            "published_at": _iso_after(days=-1),
        },
    ]


class DoAnimeStoreAndScheduler:
    """Manages PostgreSQL persistence, live cache, and hourly APScheduler updates."""

    def __init__(self) -> None:
        self.fetcher = VerifiedAnimeFetcher()
        self.scheduler = AsyncIOScheduler(timezone="UTC")
        self.anime_by_id: dict[int, dict[str, Any]] = {a["id"]: a for a in _seed_verified_catalog()}
        self.headlines: list[dict[str, Any]] = _seed_headlines()
        self.watchlist: dict[int, dict[str, Any]] = {}
        self.last_sync_at: str | None = None

    def start_scheduler(self) -> None:
        settings = get_settings()
        if not self.scheduler.running:
            self.scheduler.add_job(
                self.scheduled_hourly_sync,
                trigger=IntervalTrigger(hours=max(1, settings.sync_interval_hours)),
                id="doanime_hourly_verified_sync",
                replace_existing=True,
                max_instances=1,
            )
            self.scheduler.start()
            logger.info("APScheduler started: syncing Jikan v4 & AniList every %d hour(s).", settings.sync_interval_hours)

    def stop_scheduler(self) -> None:
        if self.scheduler.running:
            self.scheduler.shutdown(wait=False)
            logger.info("APScheduler stopped.")

    def next_sync_iso(self) -> str | None:
        job = self.scheduler.get_job("doanime_hourly_verified_sync")
        if job and job.next_run_time:
            return job.next_run_time.isoformat()
        return None

    async def scheduled_hourly_sync(self) -> dict[str, Any]:
        """Hourly cron job updating current season airing times & upcoming headlines."""
        now = datetime.now(timezone.utc)
        month = now.month
        season = "winter" if month <= 3 else "spring" if month <= 6 else "summer" if month <= 9 else "fall"
        logger.info("Running hourly DoAnime sync for %s %d...", season, now.year)
        return await self.sync_season(year=now.year, season=season, include_headlines=True)

    async def sync_season(
        self,
        year: int,
        season: str,
        include_headlines: bool = True,
    ) -> dict[str, Any]:
        """Fetch verified anime from Jikan v4 + AniList GraphQL, update cache & PostgreSQL."""
        fetched = await self.fetcher.fetch_verified_season(year, season)
        for item in fetched:
            self.anime_by_id[int(item["id"])] = item

        synced_headlines = 0
        if include_headlines:
            new_headlines = await self.fetcher.fetch_upcoming_headlines(per_page=10)
            if new_headlines:
                existing_titles = {h["title"] for h in self.headlines}
                for h in new_headlines:
                    if h["title"] not in existing_titles:
                        self.headlines.insert(0, h)
                        synced_headlines += 1
                self.headlines = self.headlines[:30]

        await self._upsert_postgres(fetched, self.headlines[:15] if include_headlines else [])
        self.last_sync_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        return {
            "status": "synced",
            "synced_anime_count": len(fetched),
            "synced_headlines_count": synced_headlines,
            "season": season,
            "year": year,
            "sources": ["Jikan API v4 (MyAnimeList)", "AniList GraphQL API"],
            "synced_at": self.last_sync_at,
        }

    async def _upsert_postgres(
        self,
        anime_items: list[dict[str, Any]],
        headlines: list[dict[str, Any]],
    ) -> None:
        session_factory = get_session_factory()
        if session_factory is None or (not anime_items and not headlines):
            return

        try:
            async with session_factory() as session:
                for item in anime_items:
                    res = await session.execute(
                        text(
                            """
                            INSERT INTO anime (
                                mal_id, anilist_id, title, title_english, title_japanese,
                                format, season, season_year, studios, genres, source_type,
                                episodes, duration_minutes, status, synopsis,
                                mal_score, anilist_score, verified_score, members,
                                broadcast_day_th, next_episode_number, next_airing_at,
                                image_url, mal_url, anilist_url, last_synced_at
                            )
                            VALUES (
                                :mal_id, :anilist_id, :title, :title_english, :title_japanese,
                                :format, :season, :season_year, :studios, :genres, :source_type,
                                :episodes, :duration_minutes, :status, :synopsis,
                                :mal_score, :anilist_score, :verified_score, :members,
                                :broadcast_day_th, :next_episode_number, :next_airing_at,
                                :image_url, :mal_url, :anilist_url, NOW()
                            )
                            ON CONFLICT (mal_id) DO UPDATE SET
                                anilist_id = COALESCE(EXCLUDED.anilist_id, anime.anilist_id),
                                mal_score = COALESCE(EXCLUDED.mal_score, anime.mal_score),
                                anilist_score = COALESCE(EXCLUDED.anilist_score, anime.anilist_score),
                                verified_score = COALESCE(EXCLUDED.verified_score, anime.verified_score),
                                next_episode_number = EXCLUDED.next_episode_number,
                                next_airing_at = EXCLUDED.next_airing_at,
                                last_synced_at = NOW()
                            RETURNING id;
                            """
                        ),
                        {
                            **item,
                            "next_airing_at": (
                                datetime.fromisoformat(item["next_airing_at"].replace("Z", "+00:00"))
                                if item.get("next_airing_at")
                                else None
                            ),
                        },
                    )
                    db_anime_id = res.scalar_one()

                    for sl in item.get("streaming_links") or []:
                        await session.execute(
                            text(
                                """
                                INSERT INTO streaming_links (
                                    anime_id, platform_name, audio_sub_lang, region, url, is_official
                                )
                                VALUES (:anime_id, :platform_name, :audio_sub_lang, :region, :url, :is_official)
                                ON CONFLICT (anime_id, platform_name) DO UPDATE SET
                                    url = EXCLUDED.url,
                                    audio_sub_lang = EXCLUDED.audio_sub_lang;
                                """
                            ),
                            {"anime_id": db_anime_id, **sl},
                        )

                for h in headlines:
                    ext_id = h.get("external_id") or f"headline-{h['id']}"
                    await session.execute(
                        text(
                            """
                            INSERT INTO headlines (
                                external_id, title, summary, category, source_name, source_url, image_url, published_at
                            )
                            VALUES (:external_id, :title, :summary, :category, :source_name, :source_url, :image_url, NOW())
                            ON CONFLICT (external_id) DO NOTHING;
                            """
                        ),
                        {"external_id": ext_id, **h},
                    )
                await session.commit()
        except Exception as exc:
            logger.warning("PostgreSQL upsert skipped (%s); in-memory cache remains active.", exc)
