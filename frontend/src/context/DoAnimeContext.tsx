"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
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

  watchlist: Record<number, WatchlistEntry>;
  upsertWatchlist: (anime: AnimeItem, patch?: Partial<WatchlistEntry>) => void;
  removeWatchlist: (animeId: number) => void;
}

const DoAnimeContext = createContext<DoAnimeContextValue | null>(null);
const WATCHLIST_KEY = "doanime_watchlist_v1";

export function DoAnimeProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<NavView>("chart");
  const [year, setYear] = useState<number>(2026);
  const [season, setSeason] = useState<SeasonName>("fall");
  const [activeTab, setActiveTab] = useState<ChartTab>("TV");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [allArchiveAnime, setAllArchiveAnime] = useState<AnimeItem[]>(() => getSeedCatalog());
  const [seasonAnime, setSeasonAnime] = useState<AnimeItem[]>(() =>
    getSeedCatalog().filter((a) => a.season_year === 2026 && a.season === "fall")
  );
  const [headlines] = useState<HeadlineItem[]>(() => getSeedHeadlines());
  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [sourceLabel, setSourceLabel] = useState<string>("Verified DB (MAL & AniList)");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const activeReqRef = useRef<number>(0);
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

  const mergeIntoArchive = (items: AnimeItem[]) => {
    setAllArchiveAnime((prev) => {
      const map = new Map<number, AnimeItem>();
      for (const p of prev) map.set(p.id, p);
      for (const n of items) map.set(n.id, n);
      return Array.from(map.values());
    });
  };

  const loadSeason = async (targetYear: number, targetSeason: SeasonName, forceLive = false) => {
    const reqId = ++activeReqRef.current;
    const localMatches = allArchiveAnime.filter(
      (a) => a.season_year === targetYear && a.season === targetSeason
    );
    if (localMatches.length > 0 && !forceLive) {
      setSeasonAnime(localMatches);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { items, sourceLabel: label } = forceLive
      ? await triggerBackendSync(targetYear, targetSeason)
      : await fetchVerifiedSeasonLive(targetYear, targetSeason);
    if (reqId !== activeReqRef.current) return; // Ignore stale async response
    setSeasonAnime(items);
    if (items.length > 0) mergeIntoArchive(items);
    setSourceLabel(label);
    setLastSyncedAt(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }));
    setLoading(false);
  };

  const setSeasonYear = (newYear: number, newSeason: SeasonName) => {
    const clampedYear = Math.max(1963, Math.min(2026, newYear));
    setYear(clampedYear);
    setSeason(newSeason);
    void loadSeason(clampedYear, newSeason, false);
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
    await loadSeason(year, season, true);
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
