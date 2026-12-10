"use client";

import { useMemo, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  Clock,
  Compass,
  ExternalLink,
  History,
  Loader2,
  Newspaper,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Tv,
} from "lucide-react";
import { AnimeDetailModal } from "@/components/doanime/AnimeDetailModal";
import { AnimeLiveCard } from "@/components/doanime/AnimeLiveCard";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  ANIME_ERAS,
  DAY_LABELS_TH,
  DAYS_ORDER,
  PLATFORM_COLORS,
  SEASON_LABELS,
  STREAMING_PLATFORMS,
} from "@/lib/doanimeApi";
import type { AnimeItem } from "@/types/doanime";

export default function DoAnimeHomePage() {
  const {
    view,
    setView,
    year,
    season,
    setSeasonYear,
    activeTab,
    selectedPlatform,
    setSelectedPlatform,
    searchQuery,
    seasonAnime,
    allArchiveAnime,
    headlines,
    loading,
    sourceLabel,
    lastSyncedAt,
    syncLiveApi,
    watchlist,
    removeWatchlist,
  } = useDoAnime();

  const [selectedAnime, setSelectedAnime] = useState<AnimeItem | null>(null);
  const [selectedEraId, setSelectedEraId] = useState<string>("1963-1979");
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>("All");

  // Filter current seasonal chart according to activeTab (TV, Movies, OVAs, All, Streams, Static)
  const filteredSeasonal = useMemo(() => {
    let list = seasonAnime;

    if (activeTab === "TV") list = list.filter((a) => a.format === "TV");
    else if (activeTab === "Movies") list = list.filter((a) => a.format === "Movie");
    else if (activeTab === "OVAs")
      list = list.filter((a) => ["OVA", "ONA", "Special"].includes(a.format));
    else if (activeTab === "Streams")
      list = list.filter((a) => a.streaming_links.length > 0);

    if (selectedPlatform !== "All") {
      const pLow = selectedPlatform.toLowerCase();
      list = list.filter((a) =>
        a.streaming_links.some((sl) => sl.platform_name.toLowerCase() === pLow)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.title_english?.toLowerCase().includes(q) ?? false) ||
          a.studios.some((s) => s.toLowerCase().includes(q)) ||
          a.genres.some((g) => g.toLowerCase().includes(q))
      );
    }

    return list;
  }, [seasonAnime, activeTab, selectedPlatform, searchQuery]);

  // Historical Era filtered anime (1963 - Present)
  const activeEra = useMemo(
    () => ANIME_ERAS.find((e) => e.id === selectedEraId) ?? ANIME_ERAS[0],
    [selectedEraId]
  );

  const eraAnime = useMemo(
    () =>
      allArchiveAnime
        .filter((a) => a.season_year >= activeEra.startYear && a.season_year <= activeEra.endYear)
        .sort((a, b) => a.season_year - b.season_year),
    [allArchiveAnime, activeEra]
  );

  // Weekly Schedule (Monday - Sunday)
  const scheduleByDay = useMemo(() => {
    const map: Record<string, AnimeItem[]> = {};
    for (const d of DAYS_ORDER) map[d] = [];
    for (const a of allArchiveAnime) {
      if (a.season_year === 2026 && a.broadcast_day_th && map[a.broadcast_day_th]) {
        if (
          selectedPlatform === "All" ||
          a.streaming_links.some(
            (sl) => sl.platform_name.toLowerCase() === selectedPlatform.toLowerCase()
          )
        ) {
          map[a.broadcast_day_th].push(a);
        }
      }
    }
    return map;
  }, [allArchiveAnime, selectedPlatform]);

  const savedWatchlist = useMemo(() => Object.values(watchlist), [watchlist]);

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-bold text-[#3db4f2]">
            <ShieldCheck className="h-4 w-4" />
            {sourceLabel}
          </span>
          {lastSyncedAt && (
            <span className="text-[#8e8e96]">• ซิงค์ล่าสุด {lastSyncedAt} น.</span>
          )}
        </div>
        <span className="text-[11px] text-[#8e8e96]">
          Auto-Sync ทุกชั่วโมง (APScheduler • MAL + AniList)
        </span>
      </div>

      {/* ================= VIEW 1: BROWSE HISTORICAL ERAS (1963 - PRESENT) ================= */}
      {view === "browse" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <Compass className="h-5 w-5 text-[#3db4f2]" />
                Browse Historical Anime Eras (1963 – ปัจจุบัน)
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                สำรวจวิวัฒนาการอนิเมะตั้งแต่ยุคเริ่มต้น Tetsuwan Atom ปี 1963 จนถึงยุคสตรีมมิงปัจจุบัน
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView("chart")}
              className="rounded border border-[#303030] bg-[#1e1e1e] px-3 py-1.5 text-xs font-semibold text-[#3db4f2] hover:border-[#3db4f2]"
            >
              ← กลับหน้าตารางซีซั่น
            </button>
          </div>

          {/* 6 Era Selector Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ANIME_ERAS.map((era) => {
              const active = era.id === selectedEraId;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setSelectedEraId(era.id)}
                  className={`rounded-lg border p-4 text-left transition-all ${
                    active
                      ? "border-[#3db4f2] bg-[#172630] shadow-lg shadow-[#3db4f2]/10"
                      : "border-[#2c2c2c] bg-[#1e1e1e] hover:border-[#444]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded bg-[#3db4f2]/20 px-2 py-0.5 text-[11px] font-bold text-[#3db4f2]">
                      <History className="h-3 w-3" />
                      {era.yearsLabel}
                    </span>
                    <span className="text-[11px] text-[#8e8e96]">
                      Highlight: {era.highlightYear}
                    </span>
                  </div>
                  <h2 className="mt-2 text-sm font-bold text-white">{era.label}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#a1a1aa]">
                    {era.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Era Action & 3-Column Anime Grid */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <h3 className="text-sm font-bold text-white">
              ผลงานเด่นในยุค {activeEra.yearsLabel} ({eraAnime.length} เรื่อง)
            </h3>
            <button
              type="button"
              onClick={() => {
                setSeasonYear(activeEra.highlightYear, activeEra.highlightSeason);
                setView("chart");
              }}
              className="rounded-md bg-[#3db4f2] px-3 py-1.5 text-xs font-bold text-[#0b1924] hover:bg-[#5cc3f7]"
            >
              เปิดซีซั่น {SEASON_LABELS[activeEra.highlightSeason]} {activeEra.highlightYear} แบบเต็ม (Live API) →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {eraAnime.map((anime) => (
              <AnimeLiveCard
                key={anime.id}
                anime={anime}
                staticMode={anime.season_year < 2026}
                onSelect={setSelectedAnime}
              />
            ))}
          </div>
        </section>
      )}

      {/* ================= VIEW 2: WEEKLY SCHEDULE (MONDAY - SUNDAY) ================= */}
      {view === "schedule" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <CalendarDays className="h-5 w-5 text-[#3db4f2]" />
                Weekly Broadcast Schedule (จันทร์ – อาทิตย์ • GMT+7)
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                ตารางออกอากาศอนิเมะรายวันพร้อมตัวนับถอยหลังและลิงก์รับชมถูกลิขสิทธิ์
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {["All", ...DAYS_ORDER].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedScheduleDay(day)}
                  className={`rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                    selectedScheduleDay === day
                      ? "bg-[#3db4f2] text-[#0a1924]"
                      : "bg-[#1e1e1e] text-[#b4b4bc] hover:text-white"
                  }`}
                >
                  {day === "All" ? "ทุกวัน" : DAY_LABELS_TH[day]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            {DAYS_ORDER.filter(
              (d) => selectedScheduleDay === "All" || selectedScheduleDay === d
            ).map((day) => {
              const items = scheduleByDay[day] ?? [];
              return (
                <div key={day} className="space-y-2.5">
                  <h2 className="flex items-center gap-2 border-l-4 border-[#3db4f2] pl-2.5 text-sm font-bold text-white">
                    วัน{DAY_LABELS_TH[day]} ({day})
                    <span className="rounded bg-[#1e1e1e] px-2 py-0.5 text-[11px] text-[#3db4f2]">
                      {items.length} เรื่อง
                    </span>
                  </h2>
                  {items.length === 0 ? (
                    <p className="rounded border border-[#252525] bg-[#181818] px-3 py-2 text-xs text-[#777]">
                      ไม่มีอนิเมะออกอากาศในวันนี้สำหรับตัวกรองที่เลือก
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {items.map((anime) => (
                        <AnimeLiveCard
                          key={anime.id}
                          anime={anime}
                          onSelect={setSelectedAnime}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= VIEW 3: HEADLINES FEED ================= */}
      {view === "headlines" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <Newspaper className="h-5 w-5 text-[#3db4f2]" />
                Headlines — ฟีดอัปเดตเรื่องใหม่และกำหนดฉาย
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                อัปเดตข่าวประกาศเรื่องใหม่และลิขสิทธิ์สตรีมมิงจากแหล่งฐานข้อมูลรับรองอัตโนมัติทุกชั่วโมง
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {headlines.map((h) => (
              <article
                key={h.id}
                className="flex flex-col overflow-hidden rounded-lg border border-[#2c2c2c] bg-[#1e1e1e]"
              >
                {h.image_url && (
                  <img
                    src={h.image_url}
                    alt={h.title}
                    className="h-40 w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="rounded bg-[#3db4f2]/20 px-2 py-0.5 font-bold text-[#3db4f2]">
                      {h.category}
                    </span>
                    <span className="text-[#8e8e96]">{h.source_name}</span>
                  </div>
                  <h2 className="mt-2 text-sm font-bold leading-snug text-white">
                    {h.title}
                  </h2>
                  {h.summary && (
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#a1a1aa]">
                      {h.summary}
                    </p>
                  )}
                  {h.source_url && (
                    <a
                      href={h.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#3db4f2] hover:underline"
                    >
                      อ่านประกาศต้นฉบับ <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================= VIEW 4: MY LIST (WATCHLIST) ================= */}
      {view === "mylist" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Bookmark className="h-5 w-5 text-[#3db4f2]" />
              My List — รายการติดตาม ({savedWatchlist.length} เรื่อง)
            </h1>
            <button
              type="button"
              onClick={() => setView("chart")}
              className="text-xs font-semibold text-[#3db4f2] hover:underline"
            >
              ← กลับหน้าตารางซีซั่น
            </button>
          </div>

          {savedWatchlist.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#333] bg-[#181818] py-14 text-center text-sm text-[#8e8e96]">
              ยังไม่มีอนิเมะใน My List — กดไอคอนบุ๊กมาร์กบนการ์ดเพื่อเพิ่มได้เลย
            </div>
          ) : (
            <div className="divide-y divide-[#282828] overflow-hidden rounded-lg border border-[#2c2c2c] bg-[#1e1e1e]">
              {savedWatchlist.map((entry) => {
                const full = allArchiveAnime.find((a) => a.id === entry.anime_id);
                return (
                  <div
                    key={entry.anime_id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-[#232323]"
                  >
                    <div className="flex items-center gap-3">
                      {entry.image_url && (
                        <img
                          src={entry.image_url}
                          alt={entry.title}
                          className="h-14 w-10 rounded border border-[#333] object-cover"
                        />
                      )}
                      <div>
                        <button
                          type="button"
                          onClick={() => full && setSelectedAnime(full)}
                          className="text-left text-sm font-bold text-[#3db4f2] hover:underline"
                        >
                          {entry.title}
                        </button>
                        <p className="mt-0.5 text-xs text-[#a1a1aa]">
                          {entry.format} ({entry.season_year}) • สถานะ:{" "}
                          <strong className="text-white">{entry.status}</strong> • ตอนที่ดู:{" "}
                          {entry.episodes_watched}/{entry.total_episodes ?? "?"} • คะแนน:{" "}
                          {entry.user_score > 0 ? `★ ${entry.user_score}/10` : "-"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {full && (
                        <button
                          type="button"
                          onClick={() => setSelectedAnime(full)}
                          className="rounded border border-[#3db4f2]/40 bg-[#3db4f2]/15 px-2.5 py-1 text-xs font-bold text-[#3db4f2] hover:bg-[#3db4f2] hover:text-[#0a1924]"
                        >
                          แก้ไข
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeWatchlist(entry.anime_id)}
                        className="rounded border border-[#333] bg-[#141414] px-2.5 py-1 text-xs text-rose-400 hover:bg-rose-500/15"
                      >
                        ลบ
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= VIEW 5 (DEFAULT): LIVECHART 3-COLUMN SEASONAL CHART ================= */}
      {view === "chart" && (
        <section className="space-y-4">
          {/* Season Heading & Streaming Platform Filter Pills */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold text-white">
                {SEASON_LABELS[season]} {year} Anime Chart
                <span className="ml-2 text-sm font-semibold text-[#3db4f2]">
                  ({filteredSeasonal.length} เรื่อง)
                </span>
              </h1>
              <p className="text-xs text-[#9e9e9e]">
                {activeTab === "Static"
                  ? "โหมด Static: แสดงข้อมูลแบบคงที่ (ซ่อนตัวนับเวลาถอยหลัง)"
                  : "ตัวนับถอยหลังรายตอนแบบเรียลไทม์ พร้อมคะแนนรับรอง MyAnimeList & AniList"}
              </p>
            </div>

            {/* Streaming Platform Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8e8e96]">
                <PlayCircle className="h-3.5 w-3.5 text-[#3db4f2]" />
                Streams:
              </span>
              <button
                type="button"
                onClick={() => setSelectedPlatform("All")}
                className={`rounded border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  selectedPlatform === "All"
                    ? "border-[#3db4f2] bg-[#3db4f2] text-[#0a1924]"
                    : "border-[#303030] bg-[#1c1c1c] text-[#b4b4bc] hover:text-white"
                }`}
              >
                All
              </button>
              {STREAMING_PLATFORMS.map((p) => {
                const active = selectedPlatform === p;
                const cls = PLATFORM_COLORS[p] ?? "border-[#333] bg-[#1c1c1c] text-white";
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPlatform(p)}
                    className={`rounded border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                      active ? "border-[#3db4f2] bg-[#3db4f2] text-[#0a1924]" : cls
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Column Anime Grid */}
          {loading ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-[#2a2a2a] bg-[#181818] text-sm text-[#a1a1aa]">
              <Loader2 className="h-6 w-6 animate-spin text-[#3db4f2]" />
              กำลังซิงค์ข้อมูลซีซั่น {SEASON_LABELS[season]} {year} จาก MyAnimeList & AniList...
            </div>
          ) : filteredSeasonal.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#303030] bg-[#181818] py-16 text-center">
              <Tv className="h-9 w-9 text-[#555]" />
              <p className="mt-3 text-sm font-bold text-white">
                ยังไม่มีข้อมูลในแคชสำหรับ {SEASON_LABELS[season]} {year} ({activeTab})
              </p>
              <p className="mt-1 text-xs text-[#8e8e96]">
                กดปุ่ม Sync Live API เพื่อดึงข้อมูลจริงจาก Jikan API v4 และ AniList GraphQL ทันที
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void syncLiveApi()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#3db4f2] px-3.5 py-1.5 text-xs font-bold text-[#0a1924] hover:bg-[#5cc3f7]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sync Live API ({SEASON_LABELS[season]} {year})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlatform("All");
                    setSeasonYear(2026, "fall");
                  }}
                  className="rounded-md border border-[#333] bg-[#1e1e1e] px-3.5 py-1.5 text-xs font-semibold text-[#d4d4d8] hover:text-white"
                >
                  กลับสู่ Fall 2026
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredSeasonal.map((anime) => (
                <AnimeLiveCard
                  key={anime.id}
                  anime={anime}
                  staticMode={activeTab === "Static"}
                  onSelect={setSelectedAnime}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Detail Modal */}
      <AnimeDetailModal
        anime={selectedAnime}
        onClose={() => setSelectedAnime(null)}
      />
    </div>
  );
}
