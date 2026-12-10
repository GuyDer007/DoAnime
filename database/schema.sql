-- ============================================================================
-- DoAnime Database Schema (PostgreSQL 15+ / Supabase)
-- Verified Seasonal Anime Schedule (1963 - Present), Legal Streaming Links,
-- Headlines & User Watchlist (Synced via Jikan API v4 + AniList GraphQL)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. anime (ข้อมูลอนิเมะรายซีซั่นตั้งแต่ปี 1963 จนถึงปัจจุบัน พร้อมคะแนนรับรอง MAL & AniList)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS anime (
    id                  BIGSERIAL PRIMARY KEY,
    mal_id              INTEGER UNIQUE,
    anilist_id          INTEGER UNIQUE,
    title               VARCHAR(500) NOT NULL,
    title_english       VARCHAR(500),
    title_japanese      VARCHAR(500),
    format              VARCHAR(20) NOT NULL DEFAULT 'TV' CHECK (
                            format IN ('TV', 'Movie', 'OVA', 'ONA', 'Special')
                        ),
    season              VARCHAR(15) CHECK (season IN ('winter', 'spring', 'summer', 'fall')),
    season_year         SMALLINT NOT NULL CHECK (season_year >= 1963 AND season_year <= 2100),
    studios             TEXT[] NOT NULL DEFAULT '{}',
    genres              TEXT[] NOT NULL DEFAULT '{}',
    source_type         VARCHAR(50) NOT NULL DEFAULT 'Original', -- Manga, Light Novel, Original, Web Manga, Game
    episodes            INTEGER,
    duration_minutes    INTEGER,
    status              VARCHAR(40) NOT NULL DEFAULT 'Currently Airing',
    synopsis            TEXT,

    -- Verified International Scores
    mal_score           NUMERIC(4, 2) CHECK (mal_score >= 0 AND mal_score <= 10),
    anilist_score       SMALLINT CHECK (anilist_score >= 0 AND anilist_score <= 100),
    verified_score      NUMERIC(4, 2) CHECK (verified_score >= 0 AND verified_score <= 10),
    members             INTEGER NOT NULL DEFAULT 0,

    -- Broadcast Schedule (Thailand GMT+7) & Live Countdown Target
    broadcast_day_th    VARCHAR(20), -- Monday .. Sunday
    broadcast_time_th   TIME,
    next_episode_number INTEGER,
    next_airing_at      TIMESTAMPTZ,

    -- Assets & Verified External Links
    image_url           TEXT,
    mal_url             TEXT,
    anilist_url         TEXT,
    last_synced_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_anime_updated_at
    BEFORE UPDATE ON anime
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_anime_season_year ON anime (season_year DESC, season, format);
CREATE INDEX IF NOT EXISTS idx_anime_schedule ON anime (broadcast_day_th, broadcast_time_th);
CREATE INDEX IF NOT EXISTS idx_anime_next_airing ON anime (next_airing_at ASC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_anime_title_trgm ON anime USING GIN (title gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- 2. streaming_links (แพลตฟอร์มรับชมถูกลิขสิทธิ์ ภาษาซับ/พากย์ และ URL รับชม)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS streaming_links (
    id                  BIGSERIAL PRIMARY KEY,
    anime_id            BIGINT NOT NULL REFERENCES anime(id) ON DELETE CASCADE,
    platform_name       VARCHAR(80) NOT NULL, -- Netflix, Bilibili, Muse Thailand, Ani-One Asia, Crunchyroll, iQIYI
    audio_sub_lang      VARCHAR(100) NOT NULL DEFAULT 'ซับไทย (TH Sub)',
    region              VARCHAR(30) NOT NULL DEFAULT 'TH',
    url                 TEXT NOT NULL,
    is_official         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (anime_id, platform_name)
);

CREATE TRIGGER trg_streaming_links_updated_at
    BEFORE UPDATE ON streaming_links
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_streaming_links_anime ON streaming_links (anime_id);
CREATE INDEX IF NOT EXISTS idx_streaming_links_platform ON streaming_links (platform_name);

-- ----------------------------------------------------------------------------
-- 3. headlines (ฟีดข่าวประกาศเรื่องใหม่ อัปเดตกำหนดฉาย และลิขสิทธิ์สตรีมมิง)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS headlines (
    id                  BIGSERIAL PRIMARY KEY,
    external_id         VARCHAR(120) UNIQUE,
    anime_id            BIGINT REFERENCES anime(id) ON DELETE SET NULL,
    title               VARCHAR(500) NOT NULL,
    summary             TEXT,
    category            VARCHAR(40) NOT NULL DEFAULT 'New Announcement' CHECK (
                            category IN ('New Announcement', 'Release Date', 'Streaming License', 'Season Update', 'Anime History')
                        ),
    source_name         VARCHAR(60) NOT NULL DEFAULT 'AniList / MAL',
    source_url          TEXT,
    image_url           TEXT,
    published_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_headlines_published ON headlines (published_at DESC);

-- ----------------------------------------------------------------------------
-- 4. user_watchlist (รายการติดตามอนิเมะส่วนตัวของสมาชิก)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_watchlist (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             UUID NOT NULL,
    anime_id            BIGINT NOT NULL REFERENCES anime(id) ON DELETE CASCADE,
    status              VARCHAR(30) NOT NULL DEFAULT 'Watching' CHECK (
                            status IN ('Watching', 'Completed', 'On-Hold', 'Dropped', 'Plan to Watch')
                        ),
    episodes_watched    INTEGER NOT NULL DEFAULT 0 CHECK (episodes_watched >= 0),
    user_score          SMALLINT CHECK (user_score >= 0 AND user_score <= 10),
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, anime_id)
);

CREATE TRIGGER trg_user_watchlist_updated_at
    BEFORE UPDATE ON user_watchlist
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_user_watchlist_user ON user_watchlist (user_id, status);
