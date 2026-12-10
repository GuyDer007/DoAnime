"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SEASON,
  DEFAULT_YEAR,
  fetchLiveHeadlines,
  fetchVerifiedSeasonLive,
  getSeedCatalog,
  getSeedHeadlines,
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
  allArchiveAnime: AnimeItem[];
  headlines: HeadlineItem[];
  loading: boolean;
  syncing: boolean;
  sourceLabel: string;
  lastSyncedAt: string | null;
  syncLiveApi: () => Promise<void>;
  getAnimeById: (id: number) => AnimeItem | undefined;
  upsertArchiveAnime: (anime: AnimeItem) => void;

  watchlist: Record<number, WatchlistEntry>;
  upsertWatchlist: (anime: AnimeItem, patch?: Partial<WatchlistEntry>) => void;
  removeWatchlist: (animeId: number) => void;
}

const DoAnimeContext = createContext<DoAnimeContextValue | null>(null);
const WATCHLIST_KEY = "doanime_watchlist_v1";
const SEASON_CACHE_PREFIX = "doanime_season_cache_v2_";
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes

function buildInitialArchive(initialSeasonAnime?: AnimeItem[]): AnimeItem[] {
  const map = new Map<number, AnimeItem>();
  for (const s of getSeedCatalog()) map.set(s.id, s);
  for (const item of initialSeasonAnime ?? []) map.set(item.id, item);
  return Array.from(map.values());
}

export function DoAnimeProvider({
  children,
  initialSeasonAnime,
  initialHeadlines,
  initialSourceLabel,
  initialIsLive = false,
}: DoAnimeProviderProps) {
  const [view, setView] = useState<NavView>("chart");
  const [year, setYear] = useState<number>(DEFAULT_YEAR);
  const [season, setSeason] = useState<SeasonName>(DEFAULT_SEASON);
  const [activeTab, setActiveTab] = useState<ChartTab>("TV");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [allArchiveAnime, setAllArchiveAnime] = useState<AnimeItem[]>(() =>
    buildInitialArchive(initialSeasonAnime)
  );
  const [seasonAnime, setSeasonAnime] = useState<AnimeItem[]>(() =>
    initialSeasonAnime && initialSeasonAnime.length > 0
      ? initialSeasonAnime
      : getSeedCatalog().filter(
          (a) => a.season_year === DEFAULT_YEAR && a.season === DEFAULT_SEASON
        )
  );
  const [headlines, setHeadlines] = useState<HeadlineItem[]>(() =>
    initialHeadlines && initialHeadlines.length > 0 ? initialHeadlines : getSeedHeadlines()
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>(
    initialSourceLabel || "Verified DB (MAL & AniList)"
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initialIsLive ? "อัปเดตอัตโนมัติแล้ว" : null
  );

  const activeReqRef = useRef<number>(0);
  const syncedSeasonsRef = useRef<Set<string>>(
    new Set(initialIsLive ? [`${DEFAULT_YEAR}-${DEFAULT_SEASON}`] : [])
  );

  const [watchlist, setWatchlist] = useState<Record<number, WatchlistEntry>>({
    52991: {
      anime_id: 52991,
      title: "Sousou no Frieren",
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      season_year: 2026,
      format: "TV",
      status: "Watching",
      episodes_watched: 10,
      total_episodes: 28,
      user_score: 10,
    },
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_KEY);
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const mergeIntoArchive = useCallback((items: AnimeItem[]) => {
    setAllArchiveAnime((prev) => {
      const map = new Map<number, AnimeItem>();
      for (const p of prev) map.set(p.id, p);
      for (const n of items) {
        const existing = map.get(n.id);
        map.set(n.id, existing ? { ...existing, ...n } : n);
      }
      return Array.from(map.values());
    });
  }, []);

  const upsertArchiveAnime = useCallback((anime: AnimeItem) => {
    mergeIntoArchive([anime]);
  }, [mergeIntoArchive]);

  const getAnimeById = useCallback(
    (id: number) => allArchiveAnime.find((a) => a.id === id),
    [allArchiveAnime]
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

      // 1) Check sessionStorage cache first if not forcing a fresh live sync
      if (!forceLive && syncedSeasonsRef.current.has(seasonKey)) {
        setSeasonAnime((prev) => {
          const fromArchive = allArchiveAnime.filter(
            (a) => a.season_year === targetYear && a.season === targetSeason
          );
          return fromArchive.length > 0 ? fromArchive : prev;
        });
        setLoading(false);
        return;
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
          // ignore storage errors
        }
      }

      // Show any local matches immediately while fetching full live season
      const localMatches = allArchiveAnime.filter(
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
              // ignore quota errors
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
    [allArchiveAnime, mergeIntoArchive]
  );

  // Automatic background pre-fetch on initial mount if SSR didn't already hydrate live data
  useEffect(() => {
    let cancelled = false;
    if (!initialIsLive) {
      void loadSeason(DEFAULT_YEAR, DEFAULT_SEASON, { silent: true });
      void fetchLiveHeadlines().then((fresh) => {
        if (!cancelled && fresh.length > 0) {
          setHeadlines(fresh);
        }
      });
    }
    return () => {
      cancelled = true;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSeasonYear = (newYear: number, newSeason: SeasonName) => {
    const clampedYear = Math.max(1963, Math.min(2026, newYear));
    setYear(clampedYear);
    setSeason(newSeason);
    void loadSeason(clampedYear, newSeason, { forceLive: false });
  };

  const stepSeason = (delta: -1 | 1) => {
    const idx = SEASONS_ORDER.indexOf(season);
    let nextIdx = idx + delta;
    let nextYear = year;
    if (nextIdx < 0) {
      nextIdx = 3;
      nextYear = Math.max(1963, year - 1);
    } else if (nextIdx > 3) {
      nextIdx = 0;
      nextYear = Math.min(2026, year + 1);
    }
    setSeasonYear(nextYear, SEASONS_ORDER[nextIdx]);
  };

  const syncLiveApi = async () => {
    setSyncing(true);
    await loadSeason(year, season, { forceLive: true, silent: true });
    const freshHeadlines = await fetchLiveHeadlines();
    if (freshHeadlines.length > 0) setHeadlines(freshHeadlines);
    setSyncing(false);
  };

  const upsertWatchlist = (anime: AnimeItem, patch?: Partial<WatchlistEntry>) => {
    const existing = watchlist[anime.id];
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
    const next = { ...watchlist, [anime.id]: entry };
    setWatchlist(next);
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    void syncWatchlistBackend(entry);
  };

  const removeWatchlist = (animeId: number) => {
    const next = { ...watchlist };
    delete next[animeId];
    setWatchlist(next);
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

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
        allArchiveAnime,
        headlines,
        loading,
        syncing,
        sourceLabel,
        lastSyncedAt,
        syncLiveApi,
        getAnimeById,
        upsertArchiveAnime,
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
