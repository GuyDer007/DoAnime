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
from app.services.verified_sources import VerifiedAnimeFetcher, is_currently_airing

logger = logging.getLogger(__name__)


def _iso_after(days: int = 0, hours: int = 0, minutes: int = 0) -> str:
    return (
        (datetime.now(timezone.utc) + timedelta(days=days, hours=hours, minutes=minutes))
        .isoformat()
        .replace("+00:00", "Z")
    )


def _seed_verified_catalog() -> list[dict[str, Any]]:
    """Curated verified historical & modern classics with 100% accurate MAL IDs, seasons, and airing statuses."""
    return [
        {
            "id": 52991, "mal_id": 52991, "anilist_id": 154587,
            "title": "Sousou no Frieren", "title_english": "Frieren: Beyond Journey's End", "title_japanese": "葬送のフリーレン",
            "format": "TV", "season": "fall", "season_year": 2023,
            "studios": ["Madhouse"], "producers": ["Aniplex", "Dentsu", "Shogakukan-Shueisha Productions", "TOHO animation"],
            "genres": ["Adventure", "Drama", "Fantasy"], "themes": ["Iyashikei", "Magic", "Travel", "Philosophy"], "demographics": ["Shounen"],
            "source_type": "Manga", "episodes": 28, "duration_minutes": 24,
            "status": "Finished Airing", "aired_string": "Sep 29, 2023 to Mar 22, 2024", "start_date": "2023-09-29", "end_date": "2024-03-22",
            "rating": "PG-13 - Teens 13 or older",
            "synopsis": "หลังการเดินทางยาวนานกว่า 10 ปีเพื่อโค่นจอมมาร เอลฟ์นักเวทผู้มีอายุขัยยืนยาว 'ฟรีเรน' และปาร์ตี้ผู้กล้าฮิมเมลได้แยกย้ายกันไปใช้ชีวิต แต่เมื่อเวลาผ่านไป 50 ปีและได้เห็นเพื่อนร่วมทางค่อยๆ จากไปตามกาลเวลา ฟรีเรนจึงตระหนักว่าเธอแทบไม่เคยพยายามทำความเข้าใจจิตใจของมนุษย์เลย เธอจึงออกเดินทางสู่แดนเหนือครั้งใหม่พร้อม 'เฟิร์น' ศิษย์สาวนักเวท และ 'สตาร์ค' นักรบหนุ่ม เพื่อไปยังดินแดนแห่งดวงวิญญาณและทบทวนความหมายของความทรงจำอันแสนสั้นของมนุษย์",
            "background": "ดัดแปลงจากมังงะรางวัล Manga Taisho 2021 และ Tezuka Osamu Cultural Prize ของ Kanehito Yamada และ Tsukasa Abe กำกับโดย Keiichiro Saito และประพันธ์ดนตรีโดย Evan Call ครองอันดับ 1 บน MyAnimeList",
            "mal_score": 9.31, "anilist_score": 91, "verified_score": 9.21, "rank": 1, "popularity_rank": 135, "members": 1150000, "favorites": 68500,
            "broadcast_day_th": "Friday", "broadcast_time_th": "21:00",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
            "trailer_youtube_id": "Iwr1aLEDpe4", "trailer_url": "https://www.youtube.com/watch?v=Iwr1aLEDpe4",
            "mal_url": "https://myanimelist.net/anime/52991", "anilist_url": "https://anilist.co/anime/154587",
            "characters": [
                {"name": "Frieren", "role": "Main", "voice_actor": "Atsumi Tanezaki"},
                {"name": "Fern", "role": "Main", "voice_actor": "Kana Ichinose"},
                {"name": "Stark", "role": "Main", "voice_actor": "Chiaki Kobayashi"},
                {"name": "Himmel", "role": "Supporting", "voice_actor": "Nobuhiko Okamoto"},
            ],
            "staff": [
                {"name": "Keiichiro Saito", "role": "Director"},
                {"name": "Tomohiro Suzuki", "role": "Series Composition"},
                {"name": "Evan Call", "role": "Music"},
                {"name": "Reiko Nagasawa", "role": "Character Design"},
            ],
            "theme_songs": {
                "openings": ['"Yuusha (勇者)" by YOASOBI', '"Haru (晴る)" by Yorushika'],
                "endings": ['"Anytime Anywhere" by milet', '"bliss" by milet'],
            },
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Frieren", "is_official": True},
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Frieren", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Frieren", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Frieren", "is_official": True},
            ],
        },
        {
            "id": 54492, "mal_id": 54492, "anilist_id": 161645,
            "title": "Kusuriya no Hitorigoto", "title_english": "The Apothecary Diaries", "title_japanese": "薬屋のひとりごと",
            "format": "TV", "season": "fall", "season_year": 2023,
            "studios": ["OLM", "TOHO animation STUDIO"], "producers": ["Dentsu", "Square Enix", "Nippon Television Network", "TOHO animation"],
            "genres": ["Drama", "Mystery"], "themes": ["Historical", "Medical", "Imperial Court"], "demographics": ["Seinen"],
            "source_type": "Light Novel", "episodes": 24, "duration_minutes": 23,
            "status": "Finished Airing", "aired_string": "Oct 22, 2023 to Mar 24, 2024", "start_date": "2023-10-22", "end_date": "2024-03-24",
            "rating": "PG-13 - Teens 13 or older",
            "synopsis": "เมาเมา เด็กสาวนักปรุงยาจากย่านโคมแดงผู้คลั่งไคล้สมุนไพรและพิษทุกชนิด ถูกลักพาตัวไปขายเป็นนางกำนัลรับใช้ในวังหลัง เธอตั้งใจจะทำงานอย่างเงียบๆ จนครบกำหนด แต่กลับอดใจไม่ไหวเมื่อเห็นปริศนาอาการป่วยลึกลับของพระสนมและทารกในวัง เมาเมาใช้ความรู้ทางการแพทย์และไหวพริบอันเฉียบแหลมคลี่คลายคดีจนไปสะดุดตา 'จินชิ' ขันทีหนุ่มรูปงามผู้ทรงอิทธิพลในราชสำนัก",
            "background": "ดัดแปลงจากไลท์โนเวลยอดขายกว่า 38 ล้านเล่มของ Natsu Hyuuga กำกับและเขียนบทโดย Norihiro Naganuma",
            "mal_score": 8.88, "anilist_score": 88, "verified_score": 8.84, "rank": 22, "popularity_rank": 295, "members": 720000, "favorites": 31200,
            "broadcast_day_th": "Saturday", "broadcast_time_th": "23:05",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1708/138033l.jpg",
            "trailer_youtube_id": "XYNGkSvFT8c", "trailer_url": "https://www.youtube.com/watch?v=XYNGkSvFT8c",
            "mal_url": "https://myanimelist.net/anime/54492", "anilist_url": "https://anilist.co/anime/161645",
            "characters": [
                {"name": "Maomao", "role": "Main", "voice_actor": "Aoi Yuuki"},
                {"name": "Jinshi", "role": "Main", "voice_actor": "Takeo Otsuka"},
                {"name": "Gyokuyou", "role": "Supporting", "voice_actor": "Atsumi Tanezaki"},
                {"name": "Gaoshun", "role": "Supporting", "voice_actor": "Katsuyuki Konishi"},
            ],
            "staff": [
                {"name": "Norihiro Naganuma", "role": "Director & Series Composition"},
                {"name": "Yukiko Nakatani", "role": "Character Design"},
                {"name": "Satoru Kousaki", "role": "Music"},
            ],
            "theme_songs": {
                "openings": ['"Hana ni Natte (花になって)" by Ryokuoushoku Shakai', '"Ambivalent (アンビバレント)" by Uru'],
                "endings": ['"Aikotoba (アイコトバ)" by Aina the End', '"Ai wa Kusuri (愛は薬)" by wacci'],
            },
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.netflix.com/search?q=Apothecary+Diaries", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Kusuriya", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Apothecary+Diaries", "is_official": True},
            ],
        },
        {
            "id": 52299, "mal_id": 52299, "anilist_id": 151807,
            "title": "Ore dake Level Up na Ken", "title_english": "Solo Leveling", "title_japanese": "俺だけレベルアップな件",
            "format": "TV", "season": "winter", "season_year": 2024,
            "studios": ["A-1 Pictures"], "producers": ["Aniplex", "Crunchyroll", "D&C Media", "Kakao piccoma"],
            "genres": ["Action", "Adventure", "Fantasy"], "themes": ["Dungeon", "System", "Urban Fantasy"], "demographics": [],
            "source_type": "Web Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Finished Airing", "aired_string": "Jan 7, 2024 to Mar 31, 2024", "start_date": "2024-01-07", "end_date": "2024-03-31",
            "rating": "R - 17+ (violence & profanity)",
            "synopsis": "กว่าสิบปีหลังจาก 'เกต' ประตูมิติที่เชื่อมโลกมนุษย์กับดินแดนสัตว์ประหลาดปรากฏขึ้น มนุษย์บางส่วนได้ตื่นรู้พลังกลายเป็น 'ฮันเตอร์' ซองจินอู ฮันเตอร์แรงก์ E ที่ได้รับฉายาว่าอ่อนแอที่สุดในมวลมนุษยชาติ เอาชีวิตรอดจากดับเบิลดันเจี้ยนสุดโหดและได้รับสิทธิ์เข้าถึง 'ระบบ' ลึกลับที่เปิดโอกาสให้เขาอัปเลเวลแข็งแกร่งขึ้นได้เพียงคนเดียวในโลก",
            "background": "ดัดแปลงจากเว็บโนเวลและเว็บตูนระดับปรากฏการณ์ของเกาหลีใต้โดย Chugong และ DUBU (REDICE Studio) ประพันธ์ดนตรีโดย Hiroyuki Sawano",
            "mal_score": 8.32, "anilist_score": 83, "verified_score": 8.31, "rank": 255, "popularity_rank": 190, "members": 890000, "favorites": 27500,
            "broadcast_day_th": "Sunday", "broadcast_time_th": "22:00",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
            "trailer_youtube_id": "bssSj4cKsrI", "trailer_url": "https://www.youtube.com/watch?v=bssSj4cKsrI",
            "mal_url": "https://myanimelist.net/anime/52299", "anilist_url": "https://anilist.co/anime/151807",
            "characters": [
                {"name": "Sung Jin-Woo", "role": "Main", "voice_actor": "Taito Ban"},
                {"name": "Cha Hae-In", "role": "Main", "voice_actor": "Reina Ueda"},
                {"name": "Yoo Jin-Ho", "role": "Supporting", "voice_actor": "Genta Nakamura"},
            ],
            "staff": [
                {"name": "Shunsuke Nakashige", "role": "Director"},
                {"name": "Noboru Kimura", "role": "Series Composition"},
                {"name": "Hiroyuki Sawano", "role": "Music"},
            ],
            "theme_songs": {
                "openings": ['"LEveL" by SawanoHiroyuki[nZk]:TOMORROW X TOGETHER'],
                "endings": ['"request" by krage'],
            },
            "streaming_links": [
                {"platform_name": "Ani-One Asia", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.youtube.com/@AniOneAsia/search?query=Solo+Leveling", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Solo+Leveling", "is_official": True},
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Solo+Leveling", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Solo+Leveling", "is_official": True},
            ],
        },
        {
            "id": 52588, "mal_id": 52588, "anilist_id": 153288,
            "title": "Kaijuu 8-gou", "title_english": "Kaiju No. 8", "title_japanese": "怪獣8号",
            "format": "TV", "season": "spring", "season_year": 2024,
            "studios": ["Production I.G"], "producers": ["TOHO animation", "Shueisha", "TV Tokyo"],
            "genres": ["Action", "Sci-Fi"], "themes": ["Military", "Monster", "Adult Cast"], "demographics": ["Shounen"],
            "source_type": "Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Finished Airing", "aired_string": "Apr 13, 2024 to Jun 29, 2024", "start_date": "2024-04-13", "end_date": "2024-06-29",
            "rating": "PG-13 - Teens 13 or older",
            "synopsis": "ในประเทศญี่ปุ่นที่เผชิญภัยคุกคามจากสัตว์ประหลาดยักษ์ 'ไคจู' เป็นประจำ ฮิบิโนะ คาฟก้า ชายวัย 32 ปีผู้ทำงานในบริษัทเก็บกวาดซากไคจูเคยให้คำสัญญากับเพื่อนสมัยเด็กว่าจะเข้ากองกำลังป้องกันไคจูด้วยกัน วันหนึ่งสิ่งมีชีวิตปรสิตประหลาดได้แทรกซึมเข้าร่างกาย ทำให้คาฟก้าสามารถแปลงร่างเป็น 'ไคจูหมายเลข 8' อันทรงพลัง เขาจึงต้องซ่อนตัวตนขณะไล่ตามความฝันและปกป้องผู้คน",
            "background": "ดัดแปลงจากมังงะขายดีบน Shonen Jump+ โดย Naoya Matsumoto ออกแบบสัตว์ประหลาดโดย Studio Khara และผลิตแอนิเมชันโดย Production I.G",
            "mal_score": 8.31, "anilist_score": 82, "verified_score": 8.26, "rank": 268, "popularity_rank": 380, "members": 580000, "favorites": 11400,
            "broadcast_day_th": "Saturday", "broadcast_time_th": "21:00",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1370/140362l.jpg",
            "trailer_youtube_id": "JwF7bhvnCxI", "trailer_url": "https://www.youtube.com/watch?v=JwF7bhvnCxI",
            "mal_url": "https://myanimelist.net/anime/52588", "anilist_url": "https://anilist.co/anime/153288",
            "characters": [
                {"name": "Kafka Hibino", "role": "Main", "voice_actor": "Masaya Fukunishi"},
                {"name": "Reno Ichikawa", "role": "Main", "voice_actor": "Wataru Katoh"},
                {"name": "Mina Ashiro", "role": "Main", "voice_actor": "Asami Seto"},
                {"name": "Kikoru Shinomiya", "role": "Supporting", "voice_actor": "Fairouz Ai"},
            ],
            "staff": [
                {"name": "Shigeyuki Miya", "role": "Director"},
                {"name": "Ichiro Okouchi", "role": "Series Composition"},
                {"name": "Yuta Bandoh", "role": "Music"},
            ],
            "theme_songs": {
                "openings": ['"Abyss" by YUNGBLUD'],
                "endings": ['"Nobody" by OneRepublic'],
            },
            "streaming_links": [
                {"platform_name": "Ani-One Asia", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.youtube.com/@AniOneAsia/search?query=Kaiju+No+8", "is_official": True},
                {"platform_name": "Netflix", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.netflix.com/search?q=Kaiju+No+8", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Kaiju+No+8", "is_official": True},
            ],
        },
        {
            "id": 57334, "mal_id": 57334, "anilist_id": 171018,
            "title": "Dandadan", "title_english": "DAN DA DAN", "title_japanese": "ダンダダン",
            "format": "TV", "season": "fall", "season_year": 2024,
            "studios": ["Science SARU"], "producers": ["Mainichi Broadcasting System", "Shueisha", "Aniplex"],
            "genres": ["Action", "Comedy", "Sci-Fi", "Supernatural"], "themes": ["Occult", "Aliens", "Urban Fantasy"], "demographics": ["Shounen"],
            "source_type": "Manga", "episodes": 12, "duration_minutes": 24,
            "status": "Finished Airing", "aired_string": "Oct 4, 2024 to Dec 20, 2024", "start_date": "2024-10-04", "end_date": "2024-12-20",
            "rating": "R - 17+ (violence & profanity)",
            "synopsis": "โมโมะ อายาเสะ นักเรียนสาวจากตระกูลร่างทรงที่เชื่อเรื่องผีแต่ไม่เชื่อเรื่องเอเลี่ยน ได้พบกับ 'โอคารุน' หนุ่มเนิร์ดผู้เชื่อมั่นว่ามนุษย์ต่างดาวมีจริงแต่ไม่เชื่อเรื่องวิญญาณ ทั้งสองจึงท้าพนันกันไปพิสูจน์ยังสถานที่ลี้ลับคนละแห่ง จนนำไปสู่การเผชิญหน้ากับทั้งผีและเอเลี่ยนของจริง พร้อมพลังเหนือธรรมชาติสุดอลหม่านที่เชื่อมชะตาทั้งคู่เข้าไว้ด้วยกัน",
            "background": "ดัดแปลงจากมังงะยอดนิยมบน Shonen Jump+ ของ Yukinobu Tatsu ผลิตโดย Science SARU โดดเด่นด้วยงานแอนิเมชันสไตล์จัดจ้าน ดนตรีประกอบโดย Kensuke Ushio และเพลงเปิด Otonoke โดย Creepy Nuts",
            "mal_score": 8.65, "anilist_score": 85, "verified_score": 8.58, "rank": 74, "popularity_rank": 350, "members": 640000, "favorites": 24800,
            "broadcast_day_th": "Thursday", "broadcast_time_th": "22:26",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
            "trailer_youtube_id": "0XJxfbN36Uw", "trailer_url": "https://www.youtube.com/watch?v=0XJxfbN36Uw",
            "mal_url": "https://myanimelist.net/anime/57334", "anilist_url": "https://anilist.co/anime/171018",
            "characters": [
                {"name": "Momo Ayase", "role": "Main", "voice_actor": "Shion Wakayama"},
                {"name": "Ken Takakura (Okarun)", "role": "Main", "voice_actor": "Natsuki Hanae"},
                {"name": "Turbo Granny", "role": "Supporting", "voice_actor": "Mayumi Tanaka"},
                {"name": "Seiko Ayase", "role": "Supporting", "voice_actor": "Nana Mizuki"},
            ],
            "staff": [
                {"name": "Fuga Yamashiro", "role": "Director"},
                {"name": "Hiroshi Seko", "role": "Series Composition"},
                {"name": "Kensuke Ushio", "role": "Music"},
            ],
            "theme_songs": {
                "openings": ['"Otonoke (オトノケ)" by Creepy Nuts'],
                "endings": ['"TAIDADA" by ZUTOMAYO'],
            },
            "streaming_links": [
                {"platform_name": "Netflix", "audio_sub_lang": "พากย์ไทย & ซับไทย", "region": "TH", "url": "https://www.netflix.com/search?q=Dandadan", "is_official": True},
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Dandadan", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Dandadan", "is_official": True},
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN / TH Sub", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Dandadan", "is_official": True},
            ],
        },
        {
            "id": 54857, "mal_id": 54857, "anilist_id": 163134,
            "title": "Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season", "title_english": "Re:ZERO -Starting Life in Another World- Season 3", "title_japanese": "Re:ゼロから始める異世界生活 3rd season",
            "format": "TV", "season": "fall", "season_year": 2024,
            "studios": ["White Fox"], "producers": ["KADOKAWA", "AT-X", "Memory-Tech"],
            "genres": ["Drama", "Fantasy", "Suspense"], "themes": ["Isekai", "Psychological", "Time Travel"], "demographics": [],
            "source_type": "Light Novel", "episodes": 16, "duration_minutes": 24,
            "status": "Finished Airing", "aired_string": "Oct 2, 2024 to Mar 26, 2025", "start_date": "2024-10-02", "end_date": "2025-03-26",
            "rating": "R - 17+ (violence & profanity)",
            "synopsis": "หนึ่งปีหลังจากเหตุการณ์ที่วิหารศักดิ์สิทธิ์ นัตสึกิ สุบารุ และเอมิเลียได้รับคำเชิญจากอนาสตาเซียให้เดินทางไปยัง 'พรีสเทลล่า' นครแห่งประตูน้ำอันงดงาม เพื่อพบปะกับผู้สมัครชิงบัลลังก์คนอื่นๆ ทว่าความสงบสุขกลับพังทลายลงเมื่อเหล่าบิชอปแห่งบาปของลัทธิแม่มดพร้อมใจกันบุกยึดเมือง บีบให้สุบารุต้องเดิมพันด้วยชีวิตและพลัง 'ตายแล้วกลับ' เพื่อปกป้องทุกคน",
            "background": "ดัดแปลงจากบทที่ 5 (Stars that Engrave History) ของไลท์โนเวล Re:Zero โดย Tappei Nagatsuki เปิดตัวตอนแรกแบบพิเศษความยาว 90 นาที",
            "mal_score": 8.58, "anilist_score": 85, "verified_score": 8.54, "rank": 95, "popularity_rank": 410, "members": 510000, "favorites": 14200,
            "broadcast_day_th": "Wednesday", "broadcast_time_th": "20:30",
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/1522/128039l.jpg",
            "trailer_youtube_id": "g-lP08K7b8g", "trailer_url": "https://www.youtube.com/watch?v=g-lP08K7b8g",
            "mal_url": "https://myanimelist.net/anime/54857", "anilist_url": "https://anilist.co/anime/163134",
            "characters": [
                {"name": "Subaru Natsuki", "role": "Main", "voice_actor": "Yuusuke Kobayashi"},
                {"name": "Emilia", "role": "Main", "voice_actor": "Rie Takahashi"},
                {"name": "Beatrice", "role": "Main", "voice_actor": "Satomi Arai"},
                {"name": "Reinhard van Astrea", "role": "Supporting", "voice_actor": "Yuuichi Nakamura"},
            ],
            "staff": [
                {"name": "Masahiro Shinohara", "role": "Director"},
                {"name": "Masahiro Yokotani", "role": "Series Composition"},
                {"name": "Kenichiro Suehiro", "role": "Music"},
            ],
            "theme_songs": {
                "openings": ['"Reweave" by Konomi Suzuki'],
                "endings": ['"NOX LUX" by MYTH & ROID'],
            },
            "streaming_links": [
                {"platform_name": "Muse Thailand", "audio_sub_lang": "ซับไทย (YouTube ฟรี)", "region": "TH", "url": "https://www.youtube.com/@MuseThailand/search?query=Re+Zero", "is_official": True},
                {"platform_name": "Bilibili", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.bilibili.tv/th/search-result?q=Re+Zero", "is_official": True},
                {"platform_name": "iQIYI", "audio_sub_lang": "ซับไทย (TH Sub)", "region": "TH", "url": "https://www.iq.com/search?query=Re+Zero", "is_official": True},
            ],
        },
        {
            "id": 2747, "mal_id": 2747, "anilist_id": 2747,
            "title": "Tetsuwan Atom (1963)", "title_english": "Astro Boy", "title_japanese": "鉄腕アトム",
            "format": "TV", "season": "winter", "season_year": 1963,
            "studios": ["Mushi Production"], "producers": ["Fuji TV"],
            "genres": ["Action", "Adventure", "Sci-Fi"], "themes": ["Mecha", "Robots", "Classic"], "demographics": ["Shounen"],
            "source_type": "Manga", "episodes": 193, "duration_minutes": 25,
            "status": "Finished Airing", "aired_string": "Jan 1, 1963 to Dec 31, 1966", "start_date": "1963-01-01", "end_date": "1966-12-31",
            "rating": "G - All Ages",
            "synopsis": "จุดเริ่มต้นประวัติศาสตร์อนิเมะทีวีซีรีส์สมัยใหม่ของญี่ปุ่นโดยปรมาจารย์ โอซามุ เทสึกะ เล่าเรื่องราวของ 'อะตอม' หุ่นยนต์เด็กชายผู้มีจิตใจเมตตาและพลังเจ็ดประการที่ถูกสร้างขึ้นโดย ดร.เท็นมะ และได้รับการดูแลจาก ดร.โอชาโนะมิสึ เพื่อปกป้องความสงบสุขระหว่างมนุษย์และหุ่นยนต์",
            "background": "ออกอากาศตอนแรกวันที่ 1 มกราคม ค.ศ. 1963 ทางช่อง Fuji TV เป็นอนิเมะทีวีซีรีส์ความยาว 30 นาทีเรื่องแรกของญี่ปุ่น",
            "mal_score": 7.21, "anilist_score": 70, "verified_score": 7.11, "rank": 3300, "popularity_rank": 3950, "members": 28500, "favorites": 380,
            "broadcast_day_th": None, "broadcast_time_th": None,
            "next_episode_number": None, "next_airing_at": None,
            "image_url": "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
            "mal_url": "https://myanimelist.net/anime/2747", "anilist_url": "https://anilist.co/anime/2747",
            "characters": [
                {"name": "Atom (Astro Boy)", "role": "Main", "voice_actor": "Mari Shimizu"},
                {"name": "Dr. Ochanomizu", "role": "Supporting", "voice_actor": "Hisashi Katsuta"},
            ],
            "staff": [
                {"name": "Osamu Tezuka", "role": "Original Creator & Chief Director"},
                {"name": "Tatsuo Takai", "role": "Music"},
            ],
            "streaming_links": [
                {"platform_name": "Crunchyroll", "audio_sub_lang": "EN Sub (Classic Archive)", "region": "Global", "url": "https://www.crunchyroll.com/search?q=Astro+Boy", "is_official": True},
            ],
        },
    ]


def _seed_headlines() -> list[dict[str, Any]]:
    return [
        {
            "id": 1,
            "title": "อัปเดตตารางออกอากาศอนิเมะรายซีซั่นแบบเรียลไทม์จาก MyAnimeList, AniList และ Kitsu",
            "summary": "ซิงค์ข้อมูลวัน-เวลาออกอากาศจริงตามเวลาไทย (GMT+7) พร้อมตัวนับถอยหลังรายตอนและข้อมูลเบื้องลึกของแต่ละเรื่อง",
            "category": "Season Update",
            "source_name": "DoAnime Auto-Sync",
            "source_url": "https://myanimelist.net/anime/season",
            "image_url": "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
            "published_at": _iso_after(hours=-2),
        },
        {
            "id": 2,
            "title": "คลังประวัติศาสตร์อนิเมะครบ 63 ปี: ย้อนดูซีซั่นแรก Winter 1963 (Tetsuwan Atom)",
            "summary": "สามารถเลือกปี ค.ศ. ตั้งแต่ 1963 ถึงปัจจุบันผ่านแถบซีซั่นหรือเมนูสำรวจยุคสมัยเพื่อดูผลงานระดับตำนาน",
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
        self.synced_seasons: set[tuple[int, str]] = set()
        self.live_schedule_items: list[dict[str, Any]] = []
        self.schedule_synced_at: datetime | None = None
        self.headlines_synced: bool = False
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

    async def warmup_initial_data(self) -> None:
        """Pre-fetch current season, live airing schedule & headlines on server startup."""
        try:
            await self.scheduled_hourly_sync()
            await self.refresh_live_schedule()
        except Exception as exc:
            logger.warning("Startup warmup sync skipped (%s); seed catalog remains active.", exc)

    async def scheduled_hourly_sync(self) -> dict[str, Any]:
        """Hourly cron job updating current season airing times & upcoming headlines."""
        now = datetime.now(timezone.utc)
        month = now.month
        season = "winter" if month <= 3 else "spring" if month <= 6 else "summer" if month <= 9 else "fall"
        logger.info("Running hourly DoAnime sync for %s %d...", season, now.year)
        return await self.sync_season(year=now.year, season=season, include_headlines=True)

    async def refresh_live_schedule(self) -> list[dict[str, Any]]:
        fetched = await self.fetcher.fetch_live_airing_schedule()
        if fetched:
            self.live_schedule_items = [a for a in fetched if is_currently_airing(a)]
            for item in self.live_schedule_items:
                item_id = int(item["id"])
                existing = self.anime_by_id.get(item_id)
                self.anime_by_id[item_id] = {**(existing or {}), **item}
            self.schedule_synced_at = datetime.now(timezone.utc)
        return self.live_schedule_items

    async def get_live_schedule(self) -> list[dict[str, Any]]:
        if (
            not self.schedule_synced_at
            or datetime.now(timezone.utc) - self.schedule_synced_at > timedelta(minutes=30)
        ):
            await self.refresh_live_schedule()
        if self.live_schedule_items:
            return [a for a in self.live_schedule_items if is_currently_airing(a)]
        return [
            a
            for a in self.anime_by_id.values()
            if is_currently_airing(a) and a.get("broadcast_day_th")
        ]

    async def sync_season(
        self,
        year: int,
        season: str,
        include_headlines: bool = True,
    ) -> dict[str, Any]:
        """Fetch verified anime from Jikan v4 + AniList GraphQL, update cache & PostgreSQL."""
        season_low = season.lower()
        fetched = await self.fetcher.fetch_verified_season(year, season_low)
        for item in fetched:
            item_id = int(item["id"])
            existing = self.anime_by_id.get(item_id)
            if existing:
                merged = {
                    **existing,
                    **{k: v for k, v in item.items() if v is not None and v != [] and v != ""},
                }
                if existing.get("synopsis") and any("\u0e00" <= ch <= "\u0e7f" for ch in existing["synopsis"]):
                    merged["synopsis"] = existing["synopsis"]
                if existing.get("background") and any("\u0e00" <= ch <= "\u0e7f" for ch in existing["background"]):
                    merged["background"] = existing["background"]
                self.anime_by_id[item_id] = merged
            else:
                self.anime_by_id[item_id] = item

        if fetched:
            self.synced_seasons.add((year, season_low))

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
                self.headlines_synced = True

        await self._upsert_postgres(fetched, self.headlines[:15] if include_headlines else [])
        self.last_sync_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        return {
            "status": "synced",
            "synced_anime_count": len(fetched),
            "synced_headlines_count": synced_headlines,
            "season": season_low,
            "year": year,
            "sources": ["Jikan API v4 (MyAnimeList)", "AniList GraphQL API", "Kitsu API"],
            "synced_at": self.last_sync_at,
        }

    async def get_anime_detail(self, anime_id: int) -> dict[str, Any] | None:
        """Return full anime detail, hydrating characters/staff/relations/Kitsu/episodes/stats if needed."""
        existing = self.anime_by_id.get(anime_id)
        if existing and existing.get("details_loaded"):
            return existing

        detailed = await self.fetcher.fetch_anime_detail(anime_id=anime_id, existing=existing)
        if detailed:
            self.anime_by_id[int(detailed["id"])] = detailed
            if int(detailed["id"]) != anime_id:
                self.anime_by_id[anime_id] = detailed
            return detailed
        return existing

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
