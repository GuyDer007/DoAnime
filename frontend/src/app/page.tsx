"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  Compass,
  History,
  Newspaper,
  Tv,
} from "lucide-react";
import {
  AnimeFilterPanel,
  applyAnimeFiltersAndSort,
  createDefaultFilterState,
  type AnimeFilterState,
} from "@/components/doanime/AnimeFilterPanel";
import { AnimeLiveCard } from "@/components/doanime/AnimeLiveCard";
import { AdSenseUnit } from "@/components/doanime/AdSenseUnit";
import { AnimeGridSkeleton } from "@/components/doanime/Skeletons";
import { ADSENSE_SLOTS } from "@/lib/monetizationConfig";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  ANIME_ERAS,
  DAY_LABELS_TH,
  DAYS_ORDER,
  fetchStaticYearArchive,
  getCurrentSeasonYear,
  isCurrentlyAiring,
} from "@/lib/doanimeApi";
import { resolveDisplayImage } from "@/lib/imageHelper";
import {
  hasThaiCharacters,
  SEASON_LABELS_TH,
  translateGenre,
  WATCHLIST_STATUS_TH,
} from "@/lib/thaiLabels";
import {
  getCachedThaiTranslation,
  translateTextsToThai,
} from "@/lib/translateClient";
import type { AnimeItem, HeadlineItem } from "@/types/doanime";

function translateNewsCategoryTh(cat?: string | null): string {
  const c = (cat || "").trim().toLowerCase();
  if (!c) return "ข่าวอนิเมะ";
  if (c === "anime" || c === "anime news") return "ข่าวอนิเมะ";
  if (c === "manga") return "มังงะ";
  if (c === "games" || c === "game") return "เกม";
  if (c === "live-action" || c === "live action") return "ไลฟ์แอ็กชัน";
  if (c === "novels" || c === "novel" || c === "light novel") return "ไลท์โนเวล";
  if (c === "industry") return "วงการอนิเมะ";
  if (c === "music") return "เพลงอนิเมะ";
  if (c === "events" || c === "event") return "อีเวนต์";
  if (c === "people") return "บุคลากร";
  return cat || "ข่าวอนิเมะ";
}

function NewsCard({ item }: { item: HeadlineItem }) {
  const initialTitleTh = hasThaiCharacters(item.title_th)
    ? (item.title_th as string)
    : getCachedThaiTranslation(item.title, true) || item.title_th || item.title;
  const initialSummaryTh = hasThaiCharacters(item.summary_th)
    ? (item.summary_th as string)
    : getCachedThaiTranslation(item.summary) || item.summary_th || item.summary;

  const [titleTh, setTitleTh] = useState<string>(initialTitleTh);
  const [summaryTh, setSummaryTh] = useState<string | null>(initialSummaryTh);
  const [imgErr, setImgErr] = useState<boolean>(false);

  useEffect(() => {
    const needTitle =
      !hasThaiCharacters(item.title_th) &&
      !hasThaiCharacters(item.title) &&
      !getCachedThaiTranslation(item.title, true);
    const needSummary =
      Boolean(item.summary) &&
      !hasThaiCharacters(item.summary_th) &&
      !hasThaiCharacters(item.summary) &&
      !getCachedThaiTranslation(item.summary);

    if (!needTitle && !needSummary) return;

    let cancelled = false;
    if (needTitle) {
      void translateTextsToThai([item.title], { isHeadline: true }).then((res) => {
        if (!cancelled && res[0]) setTitleTh(res[0]);
      });
    }
    if (needSummary && item.summary) {
      void translateTextsToThai([item.summary]).then((res) => {
        if (!cancelled && res[0]) setSummaryTh(res[0]);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [item.id, item.title, item.title_th, item.summary, item.summary_th]);

  const resolvedImg = resolveDisplayImage(item.image_url);

  return (
    <Link
      href={`/news/${item.id}`}
      className="flex flex-col overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] transition-colors hover:border-[#444444]"
    >
      {resolvedImg && !imgErr ? (
        <div className="h-44 w-full overflow-hidden border-b border-[#252525] bg-[#141414]">
          <img
            src={resolvedImg}
            alt={titleTh}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex h-32 w-full items-center justify-center border-b border-[#252525] bg-[#141414] text-[#52525b]">
          <Newspaper className="h-8 w-8" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-[11px] text-[#8e8e96]">
          <span className="rounded bg-[#242424] px-2 py-0.5 font-semibold text-[#d4d4d8]">
            {translateNewsCategoryTh(item.category)}
          </span>
          <span>{item.source_name}</span>
        </div>
        <h2 className="mt-2.5 text-sm font-bold leading-snug text-white">
          {titleTh}
        </h2>
        {summaryTh && (
          <p className="mt-1.5 line-clamp-3 flex-1 text-xs leading-relaxed text-[#a1a1aa]">
            {summaryTh}
          </p>
        )}
        <span className="mt-3 text-xs font-semibold text-[#3db4f2]">
          อ่านข่าวฉบับเต็ม →
        </span>
      </div>
    </Link>
  );
}

export default function DoAnimeHomePage() {
  const {
    view,
    setView,
    year,
    season,
    setSeasonYear,
    activeTab,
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
  const [todayDayName, setTodayDayName] = useState<string>("");
  const [eraExtraAnime, setEraExtraAnime] = useState<AnimeItem[]>([]);
  const [filterState, setFilterState] = useState<AnimeFilterState>(() =>
    createDefaultFilterState()
  );

  useEffect(() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
    const idx = jsDay === 0 ? 6 : jsDay - 1;
    setTodayDayName(DAYS_ORDER[idx]);
  }, []);

  const current = getCurrentSeasonYear();

  const filteredSeasonal = useMemo(() => {
    let list = seasonAnime.filter(
      (a) => a.season_year === year && (a.season || "").toLowerCase() === season
    );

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

    return applyAnimeFiltersAndSort(list, filterState);
  }, [seasonAnime, year, season, searchQuery, filterState]);

  const activeEra = useMemo(
    () => ANIME_ERAS.find((e) => e.id === selectedEraId) ?? ANIME_ERAS[0],
    [selectedEraId]
  );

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
      setEraExtraAnime(
        all.sort((a, b) => (b.members || 0) - (a.members || 0)).slice(0, 24)
      );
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
  }, [scheduleAnime, allArchiveAnime, searchQuery]);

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

      {/* ================= VIEW 2: WEEKLY BROADCAST SCHEDULE ================= */}
      {view === "schedule" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <CalendarDays className="h-5 w-5 text-[#3db4f2]" />
              ตารางฉายประจำสัปดาห์ ({totalAiringInSchedule} เรื่อง)
            </h1>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedScheduleDay("All")}
                className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  selectedScheduleDay === "All"
                    ? "bg-[#3db4f2] text-[#111111]"
                    : "bg-[#1a1a1a] text-[#a1a1aa] hover:bg-[#242424] hover:text-white"
                }`}
              >
                ทุกวัน
              </button>
              {todayDayName && (
                <button
                  type="button"
                  onClick={() => setSelectedScheduleDay(todayDayName)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selectedScheduleDay === todayDayName
                      ? "bg-[#3db4f2] text-[#111111]"
                      : "border border-[#333333] bg-[#202020] text-white hover:bg-[#2a2a2a]"
                  }`}
                >
                  วันนี้ ({DAY_LABELS_TH[todayDayName]})
                </button>
              )}
              {DAYS_ORDER.map((day) => (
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
                  {DAY_LABELS_TH[day]}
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
                const isToday = day === todayDayName;
                return (
                  <div key={day} className="space-y-2.5">
                    <h2 className="flex items-center gap-2 border-l-2 border-[#3db4f2] pl-2.5 text-sm font-bold text-white">
                      วัน{DAY_LABELS_TH[day]}
                      {isToday && (
                        <span className="rounded bg-[#3db4f2] px-2 py-0.5 text-[10px] font-bold text-[#111111]">
                          วันนี้
                        </span>
                      )}
                      <span className="rounded bg-[#1e1e1e] px-2 py-0.5 text-[11px] text-[#a1a1aa]">
                        {items.length} เรื่อง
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

      {/* ================= VIEW 3: IN-SITE THAI HEADLINES FEED ================= */}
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
              <NewsCard key={`${h.id}-${h.title}`} item={h} />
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

      {/* ================= VIEW 5 (DEFAULT): SEASONAL CHART + FILTER PANEL ================= */}
      {view === "chart" && (
        <section className="space-y-4">
          <h1 className="text-xl font-bold text-white">
            {SEASON_LABELS_TH[season]} {year}
            <span className="ml-2 text-sm font-medium text-[#8e8e96]">
              ({filteredSeasonal.length} เรื่อง)
            </span>
          </h1>

          {/* Format + Sort + Tri-State Filter Matrix */}
          <AnimeFilterPanel state={filterState} onChange={setFilterState} />

          {loading ? (
            <AnimeGridSkeleton count={6} />
          ) : filteredSeasonal.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#2a2a2a] bg-[#181818] py-16 text-center">
              <Tv className="h-8 w-8 text-[#52525b]" />
              <p className="mt-3 text-sm font-semibold text-white">
                ไม่พบอนิเมะที่ตรงกับตัวกรองนี้
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterState({
                      ...createDefaultFilterState(),
                      tagStates: {},
                    });
                    setSearchQuery("");
                  }}
                  className="rounded-md bg-[#3db4f2] px-3.5 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#5cc3f7]"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => {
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
          <AdSenseUnit slot={ADSENSE_SLOTS.homeBanner} format="horizontal" />
        </section>
      )}
    </div>
  );
}
