"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  fetchLiveHeadlines,
  fetchLiveWeeklySchedule,
  fetchVerifiedSeasonLive,
  getCurrentSeasonYear,
  getSyncedAllAnime,
  getSyncedHeadlines,
  getSyncedSchedule,
  getSyncedSeason,
  isCurrentlyAiring,
  SEASONS_ORDER,
  syncWatchlistBackend,
  triggerBackendSync,
} from "@/lib/doanimeApi";
import type {
  AnimeItem,
  ChartTab,
  HeadlineItem,
  NavView,
  SeasonName,
  WatchlistEntry,
  WatchlistStatus,
} from "@/types/doanime";

interface DoAnimeProviderProps {
  children: React.ReactNode;
  initialYear?: number;
  initialSeason?: SeasonName;
  initialSeasonAnime?: AnimeItem[];
  initialHeadlines?: HeadlineItem[];
  initialSourceLabel?: string;
  initialIsLive?: boolean;
}

interface DoAnimeContextValue {
  view: NavView;
  setView: (v: NavView) => void;
  year: number;
  season: SeasonName;
  setSeasonYear: (year: number, season: SeasonName) => void;
  stepSeason: (delta: -1 | 1) => void;
  activeTab: ChartTab;
  setActiveTab: (t: ChartTab) => void;
  selectedPlatform: string;
  setSelectedPlatform: (p: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  seasonAnime: AnimeItem[];
  scheduleAnime: AnimeItem[];
  scheduleLoading: boolean;
  allArchiveAnime: AnimeItem[];
  headlines: HeadlineItem[];
  loading: boolean;
  syncing: boolean;
  sourceLabel: string;
  lastSyncedAt: string | null;
  syncLiveApi: () => Promise<void>;
  getAnimeById: (id: number) => AnimeItem | undefined;
  upsertArchiveAnime: (anime: AnimeItem) => void;
  canGoBack: boolean;

  watchlist: Record<number, WatchlistEntry>;
  upsertWatchlist: (anime: AnimeItem, patch?: Partial<WatchlistEntry>) => void;
  removeWatchlist: (animeId: number) => void;
}

const DoAnimeContext = createContext<DoAnimeContextValue | null>(null);
const WATCHLIST_KEY = "doanime_watchlist_v1";
const SEASON_CACHE_PREFIX = "doanime_season_cache_v3_";
const SCHEDULE_CACHE_KEY = "doanime_live_schedule_v1";
const CACHE_TTL_MS = 20 * 60 * 1000;
const VALID_VIEWS: NavView[] = ["chart", "browse", "schedule", "headlines", "mylist"];
const VALID_SEASONS: SeasonName[] = ["winter", "spring", "summer", "fall"];

function buildInitialArchive(initialSeasonAnime?: AnimeItem[]): AnimeItem[] {
  const map = new Map<number, AnimeItem>();
  for (const s of getSyncedAllAnime()) map.set(s.id, s);
  for (const item of initialSeasonAnime ?? []) map.set(item.id, item);
  return Array.from(map.values());
}

export function DoAnimeProvider({
  children,
  initialYear,
  initialSeason,
  initialSeasonAnime,
  initialHeadlines,
  initialSourceLabel,
  initialIsLive = false,
}: DoAnimeProviderProps) {
  const pathname = usePathname();
  const visitedCountRef = useRef<number>(0);
  const [canGoBack, setCanGoBack] = useState<boolean>(false);

  const fallback = getCurrentSeasonYear();
  const startYear = initialYear ?? fallback.year;
  const startSeason = initialSeason ?? fallback.season;
  const maxYear = Math.max(2027, fallback.year + 1);

  const [view, setViewState] = useState<NavView>("chart");
  const [year, setYear] = useState<number>(startYear);
  const [season, setSeason] = useState<SeasonName>(startSeason);
  const [activeTab, setActiveTab] = useState<ChartTab>("TV");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [allArchiveAnime, setAllArchiveAnime] = useState<AnimeItem[]>(() =>
    buildInitialArchive(initialSeasonAnime)
  );
  const archiveRef = useRef<AnimeItem[]>(allArchiveAnime);
  archiveRef.current = allArchiveAnime;

  const [seasonAnime, setSeasonAnime] = useState<AnimeItem[]>(() => {
    if (initialSeasonAnime && initialSeasonAnime.length > 0) return initialSeasonAnime;
    const synced = getSyncedSeason(startYear, startSeason);
    if (synced.length > 0) return synced;
    return getSyncedAllAnime().filter(
      (a) => a.season_year === startYear && a.season === startSeason
    );
  });

  const [scheduleAnime, setScheduleAnime] = useState<AnimeItem[]>(() => {
    const syncedSched = getSyncedSchedule();
    if (syncedSched.length > 0) return syncedSched;
    return (initialSeasonAnime ?? []).filter((a) => isCurrentlyAiring(a) && Boolean(a.broadcast_day_th));
  });
  const [scheduleLoading, setScheduleLoading] = useState<boolean>(false);
  const scheduleLoadedRef = useRef<boolean>(getSyncedSchedule().length > 0);

  const [headlines, setHeadlines] = useState<HeadlineItem[]>(() =>
    initialHeadlines && initialHeadlines.length > 0 ? initialHeadlines : getSyncedHeadlines()
  );
  const [loading, setLoading] = useState<boolean>(
    !initialIsLive && (!initialSeasonAnime || initialSeasonAnime.length === 0)
  );
  const [syncing, setSyncing] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>(
    initialSourceLabel || "Verified DB (MAL + AniList + Kitsu)"
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initialIsLive ? "อัปเดตอัตโนมัติแล้ว" : null
  );

  const activeReqRef = useRef<number>(0);
  const syncedSeasonsRef = useRef<Set<string>>(
    new Set(initialIsLive ? [`${startYear}-${startSeason}`] : [])
  );

  const [watchlist, setWatchlist] = useState<Record<number, WatchlistEntry>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_KEY);
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const mergeIntoArchive = useCallback((items: AnimeItem[]) => {
    if (!items.length) return;
    setAllArchiveAnime((prev) => {
      const map = new Map<number, AnimeItem>();
      for (const p of prev) map.set(p.id, p);
      for (const n of items) {
        const existing = map.get(n.id);
        map.set(n.id, existing ? { ...existing, ...n } : n);
      }
      const next = Array.from(map.values());
      archiveRef.current = next;
      return next;
    });
  }, []);

  // Stable reference (never causes infinite loops in detail page useEffect!)
  const upsertArchiveAnime = useCallback(
    (anime: AnimeItem) => {
      const existing = archiveRef.current.find((a) => a.id === anime.id);
      if (existing && existing.details_loaded && anime.details_loaded && existing === anime) {
        return;
      }
      mergeIntoArchive([anime]);
    },
    [mergeIntoArchive]
  );

  // Stable reference (reads from archiveRef so it never invalidates memoized effects!)
  const getAnimeById = useCallback((id: number) => {
    return archiveRef.current.find((a) => a.id === id);
  }, []);

  const pushHomeUrl = useCallback(
    (nextView: NavView, nextYear: number, nextSeason: SeasonName) => {
      if (typeof window === "undefined" || window.location.pathname !== "/") return;
      const params = new URLSearchParams();
      if (nextView !== "chart") params.set("view", nextView);
      if (nextView === "chart" && (nextYear !== startYear || nextSeason !== startSeason)) {
        params.set("year", String(nextYear));
        params.set("season", nextSeason);
      }
      const qs = params.toString();
      const targetUrl = qs ? `/?${qs}` : "/";
      const currentUrl = window.location.pathname + window.location.search;
      if (targetUrl !== currentUrl) {
        window.history.pushState({ view: nextView, year: nextYear, season: nextSeason }, "", targetUrl);
      }
    },
    [startYear, startSeason]
  );

  const loadSchedule = useCallback(
    async (force = false) => {
      if (!force && scheduleLoadedRef.current) return;

      if (!force && typeof window !== "undefined") {
        try {
          const cachedRaw = sessionStorage.getItem(SCHEDULE_CACHE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as { ts: number; items: AnimeItem[] };
            if (Date.now() - cached.ts < CACHE_TTL_MS && cached.items.length > 0) {
              const airingOnly = cached.items.filter((a) => isCurrentlyAiring(a));
              setScheduleAnime(airingOnly);
              mergeIntoArchive(airingOnly);
              scheduleLoadedRef.current = true;
              return;
            }
          }
        } catch {
          // ignore
        }
      }

      setScheduleLoading(true);
      const live = await fetchLiveWeeklySchedule();
      const airingOnly = live.filter((a) => isCurrentlyAiring(a));
      if (airingOnly.length > 0) {
        setScheduleAnime(airingOnly);
        mergeIntoArchive(airingOnly);
        scheduleLoadedRef.current = true;
        if (typeof window !== "undefined") {
          try {
            sessionStorage.setItem(
              SCHEDULE_CACHE_KEY,
              JSON.stringify({ ts: Date.now(), items: airingOnly })
            );
          } catch {
            // ignore
          }
        }
      }
      setScheduleLoading(false);
    },
    [mergeIntoArchive]
  );

  const loadSeason = useCallback(
    async (
      targetYear: number,
      targetSeason: SeasonName,
      options?: { forceLive?: boolean; silent?: boolean }
    ) => {
      const forceLive = options?.forceLive ?? false;
      const silent = options?.silent ?? false;
      const seasonKey = `${targetYear}-${targetSeason}`;
      const reqId = ++activeReqRef.current;

      const syncedStatic = !forceLive ? getSyncedSeason(targetYear, targetSeason) : [];
      if (syncedStatic.length > 0) {
        syncedSeasonsRef.current.add(seasonKey);
        setSeasonAnime(syncedStatic);
        mergeIntoArchive(syncedStatic);
        setLoading(false);
        return;
      }

      if (!forceLive && syncedSeasonsRef.current.has(seasonKey)) {
        const fromArchive = archiveRef.current.filter(
          (a) => a.season_year === targetYear && a.season === targetSeason
        );
        if (fromArchive.length > 0) {
          setSeasonAnime(fromArchive);
          setLoading(false);
          return;
        }
      }

      if (!forceLive && typeof window !== "undefined") {
        try {
          const cachedRaw = sessionStorage.getItem(`${SEASON_CACHE_PREFIX}${seasonKey}`);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as {
              ts: number;
              items: AnimeItem[];
              sourceLabel: string;
            };
            if (Date.now() - cached.ts < CACHE_TTL_MS && cached.items.length > 0) {
              syncedSeasonsRef.current.add(seasonKey);
              setSeasonAnime(cached.items);
              mergeIntoArchive(cached.items);
              setSourceLabel(cached.sourceLabel);
              setLoading(false);
              return;
            }
          }
        } catch {
          // ignore
        }
      }

      const localMatches = archiveRef.current.filter(
        (a) => a.season_year === targetYear && a.season === targetSeason
      );
      if (localMatches.length > 0) {
        setSeasonAnime(localMatches);
      }

      if (silent || localMatches.length > 0) {
        setSyncing(true);
      } else {
        setLoading(true);
      }

      const { items, sourceLabel: label, isLive } = forceLive
        ? await triggerBackendSync(targetYear, targetSeason)
        : await fetchVerifiedSeasonLive(targetYear, targetSeason);

      if (reqId !== activeReqRef.current) return;

      if (items.length > 0) {
        setSeasonAnime(items);
        mergeIntoArchive(items);
        if (isLive) {
          syncedSeasonsRef.current.add(seasonKey);
          if (typeof window !== "undefined") {
            try {
              sessionStorage.setItem(
                `${SEASON_CACHE_PREFIX}${seasonKey}`,
                JSON.stringify({ ts: Date.now(), items, sourceLabel: label })
              );
            } catch {
              // ignore
            }
          }
        }
      } else if (localMatches.length === 0) {
        setSeasonAnime([]);
      }

      setSourceLabel(label);
      setLastSyncedAt(
        new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
      );
      setLoading(false);
      setSyncing(false);
    },
    [mergeIntoArchive]
  );

  // Track in-app navigations and sync URL query params whenever returning to "/"
  useEffect(() => {
    visitedCountRef.current += 1;
    if (visitedCountRef.current > 1) {
      setCanGoBack(true);
    }
  }, [pathname]);

  // Sync URL query parameters <-> React state so browser Back/Forward works seamlessly!
  useEffect(() => {
    const syncFromLocation = () => {
      if (typeof window === "undefined" || window.location.pathname !== "/") return;
      const params = new URLSearchParams(window.location.search);
      const qView = params.get("view") as NavView | null;
      const qYear = Number(params.get("year"));
      const qSeason = params.get("season") as SeasonName | null;

      if (qView && VALID_VIEWS.includes(qView)) {
        setViewState(qView);
        if (qView === "schedule") void loadSchedule(false);
      } else {
        setViewState("chart");
      }

      if (
        Number.isFinite(qYear) &&
        qYear >= 1963 &&
        qYear <= maxYear &&
        qSeason &&
        VALID_SEASONS.includes(qSeason)
      ) {
        setYear(qYear);
        setSeason(qSeason);
        void loadSeason(qYear, qSeason, { forceLive: false });
      }
    };

    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [pathname, loadSchedule, loadSeason, maxYear]);

  // Automatic background pre-fetch on initial mount (current season + headlines + live schedule)
  useEffect(() => {
    let cancelled = false;
    if (!initialIsLive) {
      void loadSeason(startYear, startSeason, {
        silent: seasonAnime.length > 0,
      });
      void fetchLiveHeadlines().then((fresh) => {
        if (!cancelled && fresh.length > 0) setHeadlines(fresh);
      });
    }
    // Pre-warm real live airing schedule in the background so Schedule tab opens instantly
    void loadSchedule(false);
    return () => {
      cancelled = true;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setView = useCallback(
    (nextView: NavView) => {
      setViewState(nextView);
      pushHomeUrl(nextView, year, season);
      if (nextView === "schedule") {
        void loadSchedule(false);
      }
    },
    [loadSchedule, pushHomeUrl, season, year]
  );

  const setSeasonYear = useCallback(
    (newYear: number, newSeason: SeasonName) => {
      const clampedYear = Math.max(1963, Math.min(maxYear, newYear));
      setYear(clampedYear);
      setSeason(newSeason);
      pushHomeUrl("chart", clampedYear, newSeason);
      void loadSeason(clampedYear, newSeason, { forceLive: false });
    },
    [loadSeason, maxYear, pushHomeUrl]
  );

  const stepSeason = useCallback(
    (delta: -1 | 1) => {
      const idx = SEASONS_ORDER.indexOf(season);
      let nextIdx = idx + delta;
      let nextYear = year;
      if (nextIdx < 0) {
        nextIdx = 3;
        nextYear = Math.max(1963, year - 1);
      } else if (nextIdx > 3) {
        nextIdx = 0;
        nextYear = Math.min(maxYear, year + 1);
      }
      setSeasonYear(nextYear, SEASONS_ORDER[nextIdx]);
    },
    [maxYear, season, setSeasonYear, year]
  );

  const syncLiveApi = useCallback(async () => {
    setSyncing(true);
    await Promise.all([
      loadSeason(year, season, { forceLive: true, silent: true }),
      loadSchedule(true),
      fetchLiveHeadlines().then((fresh) => {
        if (fresh.length > 0) setHeadlines(fresh);
      }),
    ]);
    setSyncing(false);
  }, [loadSchedule, loadSeason, season, year]);

  const upsertWatchlist = useCallback(
    (anime: AnimeItem, patch?: Partial<WatchlistEntry>) => {
      setWatchlist((prev) => {
        const existing = prev[anime.id];
        const entry: WatchlistEntry = {
          anime_id: anime.id,
          title: anime.title,
          image_url: anime.image_url,
          season_year: anime.season_year,
          format: anime.format,
          status: (patch?.status ?? existing?.status ?? "Watching") as WatchlistStatus,
          episodes_watched: patch?.episodes_watched ?? existing?.episodes_watched ?? 0,
          total_episodes: anime.episodes,
          user_score: patch?.user_score ?? existing?.user_score ?? 0,
        };
        const next = { ...prev, [anime.id]: entry };
        try {
          localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        void syncWatchlistBackend(entry);
        return next;
      });
    },
    []
  );

  const removeWatchlist = useCallback((animeId: number) => {
    setWatchlist((prev) => {
      const next = { ...prev };
      delete next[animeId];
      try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <DoAnimeContext.Provider
      value={{
        view,
        setView,
        year,
        season,
        setSeasonYear,
        stepSeason,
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
        syncing,
        sourceLabel,
        lastSyncedAt,
        syncLiveApi,
        getAnimeById,
        upsertArchiveAnime,
        canGoBack,
        watchlist,
        upsertWatchlist,
        removeWatchlist,
      }}
    >
      {children}
    </DoAnimeContext.Provider>
  );
}

export function useDoAnime() {
  const ctx = useContext(DoAnimeContext);
  if (!ctx) throw new Error("useDoAnime must be used inside DoAnimeProvider");
  return ctx;
}
