"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  Compass,
  ExternalLink,
  History,
  Newspaper,
  Tv,
} from "lucide-react";
import { AnimeLiveCard } from "@/components/doanime/AnimeLiveCard";
import { AnimeGridSkeleton } from "@/components/doanime/Skeletons";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  ANIME_ERAS,
  DAY_LABELS_TH,
  DAYS_ORDER,
  fetchStaticYearArchive,
  getCurrentSeasonYear,
  isCurrentlyAiring,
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
    watchlist,
    removeWatchlist,
  } = useDoAnime();

  const [selectedEraId, setSelectedEraId] = useState<string>("1963-1979");
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>("All");
  const [eraExtraAnime, setEraExtraAnime] = useState<AnimeItem[]>([]);

  const current = getCurrentSeasonYear();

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

  const activeEra = useMemo(
    () => ANIME_ERAS.find((e) => e.id === selectedEraId) ?? ANIME_ERAS[0],
    [selectedEraId]
  );

  // Load real archive highlights for the selected era from static /data/years/{year}.json
  useEffect(() => {
    if (view !== "browse") return;
    let cancelled = false;
    const sampleYears: number[] = [];
    const span = activeEra.endYear - activeEra.startYear;
    const step = span > 10 ? 3 : 2;
    for (let y = activeEra.startYear; y <= activeEra.endYear; y += step) {
      sampleYears.push(y);
    }
    if (!sampleYears.includes(activeEra.highlightYear)) {
      sampleYears.push(activeEra.highlightYear);
    }
    if (!sampleYears.includes(activeEra.endYear)) {
      sampleYears.push(activeEra.endYear);
    }

    void Promise.all(sampleYears.map((y) => fetchStaticYearArchive(y))).then((results) => {
      if (cancelled) return;
      const all: AnimeItem[] = [];
      for (const yearSeasons of results) {
        if (!yearSeasons) continue;
        for (const list of Object.values(yearSeasons)) {
          if (Array.isArray(list)) all.push(...list);
        }
      }
      const topByPopularity = all
        .sort((a, b) => (b.members || 0) - (a.members || 0))
        .slice(0, 24);
      setEraExtraAnime(topByPopularity);
    });

    return () => {
      cancelled = true;
    };
  }, [view, activeEra]);

  const eraAnime = useMemo(() => {
    const map = new Map<number, AnimeItem>();
    for (const a of allArchiveAnime) {
      if (a.season_year >= activeEra.startYear && a.season_year <= activeEra.endYear) {
        map.set(a.id, a);
      }
    }
    for (const a of eraExtraAnime) {
      if (a.season_year >= activeEra.startYear && a.season_year <= activeEra.endYear && !map.has(a.id)) {
        map.set(a.id, a);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => (b.members || 0) - (a.members || 0))
      .slice(0, 24);
  }, [allArchiveAnime, eraExtraAnime, activeEra]);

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
      {/* ================= VIEW 1: BROWSE HISTORICAL ERAS ================= */}
      {view === "browse" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <Compass className="h-5 w-5 text-[#3db4f2]" />
              ยุคสมัยอนิเมะ (1963 – ปัจจุบัน)
            </h1>
            <button
              type="button"
              onClick={() => setView("chart")}
              className="rounded border border-[#2e2e2e] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-[#d4d4d8] hover:bg-[#242424] hover:text-white"
            >
              ← กลับหน้าซีซั่น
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
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    active
                      ? "border-[#52525b] bg-[#222222]"
                      : "border-[#2a2a2a] bg-[#181818] hover:bg-[#1e1e1e]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded bg-[#2a2a2a] px-2 py-0.5 text-[11px] font-semibold text-[#e4e4e7]">
                      <History className="h-3 w-3 text-[#3db4f2]" />
                      {era.yearsLabel}
                    </span>
                    <span className="text-[11px] text-[#8e8e96]">{era.highlightYear}</span>
                  </div>
                  <h2 className="mt-2 text-sm font-bold text-white">{era.label}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#a1a1aa]">
                    {era.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <h3 className="text-sm font-bold text-white">
              ยุค {activeEra.yearsLabel} ({eraAnime.length} เรื่อง)
            </h3>
            <button
              type="button"
              onClick={() => {
                setSeasonYear(activeEra.highlightYear, activeEra.highlightSeason);
                setView("chart");
              }}
              className="rounded-md bg-[#3db4f2] px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#5cc3f7]"
            >
              เปิดซีซั่น {SEASON_LABELS_TH[activeEra.highlightSeason]} {activeEra.highlightYear} →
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

      {/* ================= VIEW 2: WEEKLY SCHEDULE (CURRENTLY AIRING ONLY) ================= */}
      {view === "schedule" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <CalendarDays className="h-5 w-5 text-[#3db4f2]" />
              ตารางฉายรายวัน ({totalAiringInSchedule} เรื่อง)
            </h1>
            <div className="flex flex-wrap items-center gap-1.5">
              {["All", ...DAYS_ORDER].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedScheduleDay(day)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selectedScheduleDay === day
                      ? "bg-[#3db4f2] text-[#111111]"
                      : "bg-[#1a1a1a] text-[#a1a1aa] hover:bg-[#242424] hover:text-white"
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
                    <h2 className="flex items-center gap-2 border-l-2 border-[#3db4f2] pl-2.5 text-sm font-bold text-white">
                      วัน{DAY_LABELS_TH[day]}
                      <span className="rounded bg-[#1e1e1e] px-2 py-0.5 text-[11px] text-[#a1a1aa]">
                        {items.length}
                      </span>
                    </h2>
                    {items.length === 0 ? (
                      <p className="rounded border border-[#252525] bg-[#181818] px-3 py-2 text-xs text-[#71717a]">
                        ไม่มีเรื่องที่กำลังออกอากาศในวันนี้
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
          <div className="border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <Newspaper className="h-5 w-5 text-[#3db4f2]" />
              ข่าวสารและประกาศใหม่ ({headlines.length})
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {headlines.map((h) => (
              <article
                key={`${h.id}-${h.title}`}
                className="flex flex-col overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#1a1a1a]"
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
                  <div className="flex items-center justify-between text-[11px] text-[#8e8e96]">
                    <span className="rounded bg-[#242424] px-2 py-0.5 font-semibold text-[#d4d4d8]">
                      {h.category}
                    </span>
                    <span>{h.source_name}</span>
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
                      อ่านต้นฉบับ <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================= VIEW 4: MY LIST ================= */}
      {view === "mylist" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <Bookmark className="h-5 w-5 text-[#3db4f2]" />
              รายการของฉัน ({savedWatchlist.length})
            </h1>
            <button
              type="button"
              onClick={() => setView("chart")}
              className="text-xs font-semibold text-[#a1a1aa] hover:text-white"
            >
              ← กลับหน้าซีซั่น
            </button>
          </div>

          {savedWatchlist.length === 0 ? (
            <div className="rounded-lg border border-[#2a2a2a] bg-[#181818] py-14 text-center text-sm text-[#8e8e96]">
              ยังไม่มีรายการที่บันทึกไว้
            </div>
          ) : (
            <div className="divide-y divide-[#262626] overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#1a1a1a]">
              {savedWatchlist.map((entry) => (
                <div
                  key={entry.anime_id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-[#202020]"
                >
                  <div className="flex items-center gap-3">
                    {entry.image_url && (
                      <Link href={`/anime/${entry.anime_id}`}>
                        <img
                          src={entry.image_url}
                          alt={entry.title}
                          className="h-14 w-10 rounded border border-[#2e2e2e] object-cover"
                        />
                      </Link>
                    )}
                    <div>
                      <Link
                        href={`/anime/${entry.anime_id}`}
                        className="text-left text-sm font-bold text-white hover:text-[#3db4f2]"
                      >
                        {entry.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#a1a1aa]">
                        {entry.format} ({entry.season_year}) •{" "}
                        <strong className="text-white">
                          {WATCHLIST_STATUS_TH[entry.status]}
                        </strong>{" "}
                        • ตอนที่ {entry.episodes_watched}/{entry.total_episodes ?? "?"} •{" "}
                        {entry.user_score > 0 ? `★ ${entry.user_score}/10` : "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/anime/${entry.anime_id}#watchlist-section`}
                      className="rounded border border-[#323232] bg-[#222222] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2c2c2c]"
                    >
                      แก้ไข
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeWatchlist(entry.anime_id)}
                      className="rounded border border-[#2e2e2e] bg-[#141414] px-2.5 py-1 text-xs text-rose-400 hover:bg-[#242424]"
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
            <h1 className="text-xl font-bold text-white">
              {SEASON_LABELS_TH[season]} {year}
              <span className="ml-2 text-sm font-medium text-[#8e8e96]">
                ({filteredSeasonal.length} เรื่อง)
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPlatform("All")}
                className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  selectedPlatform === "All"
                    ? "border-[#3db4f2] bg-[#3db4f2] text-[#111111]"
                    : "border-[#2c2c2c] bg-[#1a1a1a] text-[#a1a1aa] hover:text-white"
                }`}
              >
                ทั้งหมด
              </button>
              {STREAMING_PLATFORMS.map((p) => {
                const active = selectedPlatform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPlatform(p)}
                    className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? "border-[#3db4f2] bg-[#3db4f2] text-[#111111]"
                        : "border-[#2c2c2c] bg-[#1a1a1a] text-[#a1a1aa] hover:bg-[#242424] hover:text-white"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <AnimeGridSkeleton count={6} />
          ) : filteredSeasonal.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#2a2a2a] bg-[#181818] py-16 text-center">
              <Tv className="h-8 w-8 text-[#52525b]" />
              <p className="mt-3 text-sm font-semibold text-white">
                ไม่พบอนิเมะในตัวกรองนี้
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("All");
                    setSelectedPlatform("All");
                    setSearchQuery("");
                  }}
                  className="rounded-md bg-[#3db4f2] px-3.5 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#5cc3f7]"
                >
                  แสดงทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlatform("All");
                    setSearchQuery("");
                    setSeasonYear(current.year, current.season);
                  }}
                  className="rounded-md border border-[#303030] bg-[#1e1e1e] px-3.5 py-1.5 text-xs font-semibold text-[#d4d4d8] hover:text-white"
                >
                  กลับซีซั่นปัจจุบัน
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
