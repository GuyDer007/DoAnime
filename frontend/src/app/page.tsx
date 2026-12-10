"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  Compass,
  ExternalLink,
  History,
  Newspaper,
  PlayCircle,
  ShieldCheck,
  Tv,
} from "lucide-react";
import { AnimeLiveCard } from "@/components/doanime/AnimeLiveCard";
import { AnimeGridSkeleton } from "@/components/doanime/Skeletons";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  ANIME_ERAS,
  DAY_LABELS_TH,
  DAYS_ORDER,
  getCurrentSeasonYear,
  isCurrentlyAiring,
  PLATFORM_COLORS,
  STREAMING_PLATFORMS,
} from "@/lib/doanimeApi";
import {
  SEASON_LABELS_TH,
  translateGenre,
  WATCHLIST_STATUS_TH,
} from "@/lib/thaiLabels";
import type { AnimeItem } from "@/types/doanime";

export default function DoAnimeHomePage() {
  const {
    view,
    setView,
    year,
    season,
    setSeasonYear,
    activeTab,
    setActiveTab,
    selectedPlatform,
    setSelectedPlatform,
    searchQuery,
    setSearchQuery,
    seasonAnime,
    scheduleAnime,
    scheduleLoading,
    allArchiveAnime,
    headlines,
    loading,
    sourceLabel,
    lastSyncedAt,
    watchlist,
    removeWatchlist,
  } = useDoAnime();

  const [selectedEraId, setSelectedEraId] = useState<string>("1963-1979");
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>("All");

  const current = getCurrentSeasonYear();

  // Strictly verify seasonal chart items match selected (year, season) + filters
  const filteredSeasonal = useMemo(() => {
    let list = seasonAnime.filter(
      (a) => a.season_year === year && (a.season || "").toLowerCase() === season
    );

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
          (a.title_japanese?.toLowerCase().includes(q) ?? false) ||
          a.studios.some((s) => s.toLowerCase().includes(q)) ||
          a.genres.some(
            (g) =>
              g.toLowerCase().includes(q) || translateGenre(g).toLowerCase().includes(q)
          ) ||
          (a.themes?.some((t) => t.toLowerCase().includes(q)) ?? false)
      );
    }

    return list;
  }, [seasonAnime, year, season, activeTab, selectedPlatform, searchQuery]);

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

  // Weekly Schedule (Monday - Sunday): ONLY genuinely currently-airing anime!
  const scheduleByDay = useMemo(() => {
    const map: Record<string, AnimeItem[]> = {};
    for (const d of DAYS_ORDER) map[d] = [];

    const seenIds = new Set<number>();
    const candidates = scheduleAnime.length > 0 ? scheduleAnime : allArchiveAnime;

    for (const a of candidates) {
      if (seenIds.has(a.id)) continue;
      if (!isCurrentlyAiring(a)) continue;
      if (!a.broadcast_day_th || !map[a.broadcast_day_th]) continue;

      if (
        selectedPlatform !== "All" &&
        !a.streaming_links.some(
          (sl) => sl.platform_name.toLowerCase() === selectedPlatform.toLowerCase()
        )
      ) {
        continue;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hit =
          a.title.toLowerCase().includes(q) ||
          (a.title_english?.toLowerCase().includes(q) ?? false) ||
          a.studios.some((s) => s.toLowerCase().includes(q));
        if (!hit) continue;
      }

      seenIds.add(a.id);
      map[a.broadcast_day_th].push(a);
    }

    for (const d of DAYS_ORDER) {
      map[d].sort((a, b) => {
        const tA = a.broadcast_time_th || "99:99";
        const tB = b.broadcast_time_th || "99:99";
        if (tA !== tB) return tA.localeCompare(tB);
        return (b.members || 0) - (a.members || 0);
      });
    }

    return map;
  }, [scheduleAnime, allArchiveAnime, selectedPlatform, searchQuery]);

  const totalAiringInSchedule = useMemo(
    () => Object.values(scheduleByDay).reduce((sum, list) => sum + list.length, 0),
    [scheduleByDay]
  );

  const savedWatchlist = useMemo(() => Object.values(watchlist), [watchlist]);

  return (
    <div className="space-y-5">
      {/* Compact Status Banner (No loading text!) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-bold text-[#3db4f2]">
            <ShieldCheck className="h-4 w-4" />
            {sourceLabel}
          </span>
          {lastSyncedAt && (
            <span className="text-[#8e8e96]">
              • {lastSyncedAt.includes(":") ? `อัปเดต ${lastSyncedAt} น.` : lastSyncedAt}
            </span>
          )}
        </div>
        <span className="text-[11px] text-[#8e8e96]">
          คลิกที่เรื่องเพื่อเปิดหน้ารายละเอียดฉบับเต็ม (MyAnimeList • AniList • Kitsu)
        </span>
      </div>

      {/* ================= VIEW 1: BROWSE HISTORICAL ERAS (1963 - PRESENT) ================= */}
      {view === "browse" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <Compass className="h-5 w-5 text-[#3db4f2]" />
                สำรวจประวัติศาสตร์อนิเมะตามยุคสมัย (1963 – ปัจจุบัน)
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                ย้อนดูวิวัฒนาการอนิเมะตั้งแต่ Tetsuwan Atom ปี 1963 จนถึงยุคสตรีมมิงปัจจุบัน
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
                      ปีเด่น: {era.highlightYear}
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
              เปิดซีซั่น {SEASON_LABELS_TH[activeEra.highlightSeason]} {activeEra.highlightYear} แบบเต็ม →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {eraAnime.map((anime) => (
              <AnimeLiveCard
                key={anime.id}
                anime={anime}
                staticMode={!isCurrentlyAiring(anime)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ================= VIEW 2: WEEKLY SCHEDULE (CURRENTLY AIRING ONLY!) ================= */}
      {view === "schedule" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <CalendarDays className="h-5 w-5 text-[#3db4f2]" />
                ตารางออกอากาศรายวัน — เฉพาะเรื่องที่กำลังฉายอยู่ ({totalAiringInSchedule} เรื่อง)
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                แสดงเฉพาะอนิเมะที่กำลังออกอากาศจริงตามเวลาประเทศไทย (GMT+7) ไม่รวมเรื่องที่ฉายจบแล้ว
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

          {scheduleLoading && totalAiringInSchedule === 0 ? (
            <AnimeGridSkeleton count={6} />
          ) : (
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
                        ไม่มีอนิเมะที่กำลังออกอากาศในวันนี้สำหรับตัวกรองที่เลือก
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {items.map((anime) => (
                          <AnimeLiveCard key={anime.id} anime={anime} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= VIEW 3: HEADLINES FEED ================= */}
      {view === "headlines" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <Newspaper className="h-5 w-5 text-[#3db4f2]" />
                ข่าวประกาศและอนิเมะใหม่ที่กำลังจะฉาย
              </h1>
              <p className="mt-0.5 text-xs text-[#9e9e9e]">
                อัปเดตข่าวประกาศเรื่องใหม่และกำหนดฉายจากฐานข้อมูลรับรองอัตโนมัติ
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
                    loading="lazy"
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
              รายการของฉัน ({savedWatchlist.length} เรื่อง)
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
              ยังไม่มีอนิเมะในรายการของคุณ — กดไอคอนบุ๊กมาร์กบนการ์ดหรือในหน้ารายละเอียดเพื่อเพิ่มได้เลย
            </div>
          ) : (
            <div className="divide-y divide-[#282828] overflow-hidden rounded-lg border border-[#2c2c2c] bg-[#1e1e1e]">
              {savedWatchlist.map((entry) => (
                <div
                  key={entry.anime_id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-[#232323]"
                >
                  <div className="flex items-center gap-3">
                    {entry.image_url && (
                      <Link href={`/anime/${entry.anime_id}`}>
                        <img
                          src={entry.image_url}
                          alt={entry.title}
                          className="h-14 w-10 rounded border border-[#333] object-cover"
                        />
                      </Link>
                    )}
                    <div>
                      <Link
                        href={`/anime/${entry.anime_id}`}
                        className="text-left text-sm font-bold text-[#3db4f2] hover:underline"
                      >
                        {entry.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#a1a1aa]">
                        {entry.format} ({entry.season_year}) • สถานะ:{" "}
                        <strong className="text-white">
                          {WATCHLIST_STATUS_TH[entry.status]}
                        </strong>{" "}
                        • ตอนที่ดู: {entry.episodes_watched}/{entry.total_episodes ?? "?"} • คะแนน:{" "}
                        {entry.user_score > 0 ? `★ ${entry.user_score}/10` : "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/anime/${entry.anime_id}#watchlist-section`}
                      className="rounded border border-[#3db4f2]/40 bg-[#3db4f2]/15 px-2.5 py-1 text-xs font-bold text-[#3db4f2] hover:bg-[#3db4f2] hover:text-[#0a1924]"
                    >
                      ดูรายละเอียด / แก้ไข
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeWatchlist(entry.anime_id)}
                      className="rounded border border-[#333] bg-[#141414] px-2.5 py-1 text-xs text-rose-400 hover:bg-rose-500/15"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ================= VIEW 5 (DEFAULT): SEASONAL ANIME CHART ================= */}
      {view === "chart" && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold text-white">
                อนิเมะซีซั่น {SEASON_LABELS_TH[season]} {year}
                <span className="ml-2 text-sm font-semibold text-[#3db4f2]">
                  ({filteredSeasonal.length} เรื่อง)
                </span>
              </h1>
              <p className="text-xs text-[#9e9e9e]">
                {activeTab === "Static"
                  ? "โหมดมุมมองนิ่ง: ซ่อนตัวนับเวลาถอยหลัง"
                  : "คัดกรองเฉพาะเรื่องที่ออกอากาศจริงในซีซั่นนี้ พร้อมคะแนนรับรอง MyAnimeList & AniList"}
              </p>
            </div>

            {/* Streaming Platform Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8e8e96]">
                <PlayCircle className="h-3.5 w-3.5 text-[#3db4f2]" />
                สตรีมมิง:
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
                ทั้งหมด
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

          {/* 3-Column Anime Grid with Text-Free Skeleton */}
          {loading ? (
            <AnimeGridSkeleton count={6} />
          ) : filteredSeasonal.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#303030] bg-[#181818] py-16 text-center">
              <Tv className="h-9 w-9 text-[#555]" />
              <p className="mt-3 text-sm font-bold text-white">
                ไม่พบอนิเมะที่ตรงกับตัวกรองใน {SEASON_LABELS_TH[season]} {year}
              </p>
              <p className="mt-1 text-xs text-[#8e8e96]">
                ลองเปลี่ยนแท็บเป็นทั้งหมด หรือเลือกซีซั่นอื่นที่มีข้อมูลรับรอง
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("All");
                    setSelectedPlatform("All");
                    setSearchQuery("");
                  }}
                  className="rounded-md bg-[#3db4f2] px-3.5 py-1.5 text-xs font-bold text-[#0a1924] hover:bg-[#5cc3f7]"
                >
                  แสดงทั้งหมดในซีซั่นนี้
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlatform("All");
                    setSearchQuery("");
                    setSeasonYear(current.year, current.season);
                  }}
                  className="rounded-md border border-[#333] bg-[#1e1e1e] px-3.5 py-1.5 text-xs font-semibold text-[#d4d4d8] hover:text-white"
                >
                  กลับสู่ซีซั่นปัจจุบัน ({SEASON_LABELS_TH[current.season]} {current.year})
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
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
