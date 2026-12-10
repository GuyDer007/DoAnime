"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookmarkCheck,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Globe,
  Hash,
  Heart,
  Home,
  Images,
  Info,
  Languages,
  ListVideo,
  Music,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Tv,
  Users,
  Youtube,
} from "lucide-react";
import { AnimeDetailSkeleton } from "@/components/doanime/Skeletons";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  DAY_LABELS_TH,
  fetchAnimeDetail,
  formatCompactNumber,
  getCachedAnimeDetail,
  isCurrentlyAiring,
  PLATFORM_COLORS,
} from "@/lib/doanimeApi";
import {
  FORMAT_LABELS_TH,
  hasThaiCharacters,
  SEASON_LABELS_TH,
  translateCommunityStatus,
  translateGenre,
  translateRating,
  translateRatingBadge,
  translateRelation,
  translateRole,
  translateSource,
  translateStaffRole,
  translateStatus,
  WATCHLIST_STATUS_TH,
} from "@/lib/thaiLabels";
import {
  getCachedThaiTranslation,
  translateTextsToThai,
} from "@/lib/translateClient";
import type { AnimeItem, WatchlistStatus } from "@/types/doanime";

interface AnimeDetailViewProps {
  animeId: number;
  initialAnime?: AnimeItem | null;
}

const STATUSES: WatchlistStatus[] = [
  "Watching",
  "Completed",
  "On-Hold",
  "Dropped",
  "Plan to Watch",
];

function formatCountdown(targetIso: string | null, nowMs: number): string | null {
  if (!targetIso || nowMs <= 0) return null;
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "กำลังออกอากาศ!";
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d} วัน ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function AnimeDetailView({ animeId, initialAnime }: AnimeDetailViewProps) {
  const router = useRouter();
  const {
    getAnimeById,
    upsertArchiveAnime,
    canGoBack,
    watchlist,
    upsertWatchlist,
    removeWatchlist,
  } = useDoAnime();

  const [anime, setAnime] = useState<AnimeItem | null>(
    () => initialAnime ?? getCachedAnimeDetail(animeId) ?? getAnimeById(animeId) ?? null
  );
  const [notFound, setNotFound] = useState<boolean>(false);
  const [imgErr, setImgErr] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(0);

  // Thai auto-translation states for English synopsis & background
  const [synopsisTh, setSynopsisTh] = useState<string | null>(null);
  const [backgroundTh, setBackgroundTh] = useState<string | null>(null);
  const [showOriginalEn, setShowOriginalEn] = useState<boolean>(false);

  // Interactive toggles for granular sections
  const [showSpoilerTags, setShowSpoilerTags] = useState<boolean>(false);
  const [showAllEpisodes, setShowAllEpisodes] = useState<boolean>(false);

  const fetchedIdRef = useRef<number | null>(null);

  const existingWatchlist = anime ? watchlist[anime.id] : undefined;
  const [status, setStatus] = useState<WatchlistStatus>(
    existingWatchlist?.status ?? "Watching"
  );
  const [ep, setEp] = useState<number>(existingWatchlist?.episodes_watched ?? 0);
  const [score, setScore] = useState<number>(existingWatchlist?.user_score ?? 8);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  // Fetch complete detail ONCE per animeId (no infinite loop!)
  useEffect(() => {
    const startItem = initialAnime ?? getCachedAnimeDetail(animeId) ?? getAnimeById(animeId) ?? null;
    setAnime(startItem);
    setImgErr(false);
    setNotFound(false);
    setShowOriginalEn(false);
    setShowAllEpisodes(false);
    setShowSpoilerTags(false);

    if (startItem?.details_loaded) {
      fetchedIdRef.current = animeId;
      upsertArchiveAnime(startItem);
      return;
    }

    if (fetchedIdRef.current === animeId) return;
    fetchedIdRef.current = animeId;

    let cancelled = false;
    void fetchAnimeDetail(animeId, startItem).then((detailed) => {
      if (cancelled) return;
      if (detailed) {
        setAnime(detailed);
        upsertArchiveAnime(detailed);
      } else if (!startItem) {
        setNotFound(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [animeId, initialAnime, getAnimeById, upsertArchiveAnime]);

  // Auto-translate English synopsis & background into Thai
  useEffect(() => {
    if (!anime) return;
    const rawSyn = anime.synopsis || "";
    const rawBg = anime.background || "";

    const cachedSyn = rawSyn ? getCachedThaiTranslation(rawSyn) : null;
    const cachedBg = rawBg ? getCachedThaiTranslation(rawBg) : null;
    setSynopsisTh(cachedSyn);
    setBackgroundTh(cachedBg);

    const needsSyn = Boolean(rawSyn && !hasThaiCharacters(rawSyn) && !cachedSyn);
    const needsBg = Boolean(rawBg && !hasThaiCharacters(rawBg) && !cachedBg);
    if (!needsSyn && !needsBg) return;

    let cancelled = false;
    const toTranslate: string[] = [];
    if (needsSyn) toTranslate.push(rawSyn);
    if (needsBg) toTranslate.push(rawBg);

    void translateTextsToThai(toTranslate).then((translated) => {
      if (cancelled) return;
      let cursor = 0;
      if (needsSyn) {
        setSynopsisTh(translated[cursor++] || rawSyn);
      }
      if (needsBg) {
        setBackgroundTh(translated[cursor++] || rawBg);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [anime?.id, anime?.synopsis, anime?.background]);

  // Sync watchlist form when anime changes
  useEffect(() => {
    if (!anime) return;
    const entry = watchlist[anime.id];
    setStatus(entry?.status ?? "Watching");
    setEp(entry?.episodes_watched ?? 0);
    setScore(entry?.user_score ?? 8);
    setSavedToast(false);
  }, [anime?.id, watchlist]);

  // Hydration-safe live countdown ticker (ONLY for genuinely airing anime)
  useEffect(() => {
    if (!anime?.next_airing_at || !isCurrentlyAiring(anime)) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [anime?.next_airing_at, anime?.status]);

  // Reliable Back navigation (uses browser history when navigated within app, falls back to "/")
  const handleGoBack = () => {
    if (canGoBack && typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#2c2c2c] bg-[#181818] p-10 text-center">
        <Tv className="mx-auto h-10 w-10 text-[#555]" />
        <h1 className="mt-3 text-lg font-extrabold text-white">ไม่พบข้อมูลอนิเมะเรื่องนี้</h1>
        <p className="mt-1 text-xs text-[#9e9e9e]">
          รหัสอนิเมะ #{animeId} ไม่พบในฐานข้อมูลขณะนี้
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#3db4f2] px-4 py-2 text-xs font-bold text-[#0a1924] hover:bg-[#5cc3f7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            ย้อนกลับ
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#333] bg-[#1e1e1e] px-4 py-2 text-xs font-semibold text-white hover:border-[#3db4f2]"
          >
            <Home className="h-3.5 w-3.5" />
            หน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  // Silent text-free skeleton while initial data arrives
  if (!anime) {
    return <AnimeDetailSkeleton />;
  }

  const airingNow = isCurrentlyAiring(anime);
  const countdown = airingNow ? formatCountdown(anime.next_airing_at, nowMs) : null;

  const hasEnglishSynopsis = Boolean(anime.synopsis && !hasThaiCharacters(anime.synopsis));
  const displayedSynopsis =
    showOriginalEn || !synopsisTh ? anime.synopsis : synopsisTh;
  const displayedBackground =
    showOriginalEn || !backgroundTh ? anime.background : backgroundTh;

  const handleSaveWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    upsertWatchlist(anime, { status, episodes_watched: ep, user_score: score });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleQuickPlusOne = () => {
    const maxEp = anime.episodes ?? 999;
    const nextEp = Math.min(maxEp, ep + 1);
    const nextStatus: WatchlistStatus =
      anime.episodes && nextEp >= anime.episodes ? "Completed" : "Watching";
    setEp(nextEp);
    setStatus(nextStatus);
    upsertWatchlist(anime, {
      status: nextStatus,
      episodes_watched: nextEp,
      user_score: score,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const visibleTags = (anime.tags_detailed ?? []).filter(
    (t) => showSpoilerTags || !t.is_spoiler
  );
  const spoilerTagCount = (anime.tags_detailed ?? []).filter((t) => t.is_spoiler).length;

  const episodesList = anime.episode_list ?? [];
  const displayedEpisodes = showAllEpisodes ? episodesList : episodesList.slice(0, 12);

  const sortedScoreDist = [...(anime.score_distribution ?? [])].sort(
    (a, b) => b.score - a.score
  );
  const maxScorePct = Math.max(
    1,
    ...sortedScoreDist.map((s) => s.percentage || 0)
  );
  const totalStatusAmount = (anime.status_distribution ?? []).reduce(
    (sum, item) => sum + item.amount,
    0
  );

  return (
    <div className="space-y-6">
      {/* Top Navigation Bar: Back + Home + Verified Source Badge */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#323232] bg-[#1c1c1c] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            ย้อนกลับ
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2a2a] bg-[#161616] px-3 py-1.5 text-xs font-semibold text-[#b4b4bc] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2]"
          >
            <Home className="h-3.5 w-3.5" />
            หน้าหลัก
          </Link>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          ฐานข้อมูลรับรอง: MyAnimeList • AniList • Kitsu
        </span>
      </div>

      {/* ================= HERO BANNER SECTION ================= */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2c2c2c] bg-[#181818] shadow-2xl shadow-black/40">
        <div className="relative h-48 w-full overflow-hidden bg-[#101820] sm:h-64">
          {anime.banner_image ? (
            <img
              src={anime.banner_image}
              alt={`${anime.title} Banner`}
              className="h-full w-full object-cover opacity-55"
            />
          ) : anime.image_url && !imgErr ? (
            <img
              src={anime.image_url}
              alt=""
              aria-hidden="true"
              className="h-full w-full scale-110 object-cover opacity-30 blur-xl"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/65 to-transparent" />
        </div>

        <div className="relative -mt-28 px-4 pb-6 sm:-mt-32 sm:px-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            {/* Poster */}
            <div className="mx-auto w-40 shrink-0 overflow-hidden rounded-xl border-2 border-[#333] bg-[#121212] shadow-2xl sm:mx-0 sm:w-48">
              {anime.image_url && !imgErr ? (
                <img
                  src={anime.image_url}
                  alt={anime.title}
                  onError={() => setImgErr(true)}
                  className="aspect-[2/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 p-4 text-center text-[#777]">
                  <Tv className="h-8 w-8" />
                  <span className="text-xs">{anime.title}</span>
                </div>
              )}
            </div>

            {/* Titles & Primary Actions */}
            <div className="flex-1 space-y-3 text-center sm:pb-1 sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] sm:justify-start">
                <span className="rounded bg-[#3db4f2] px-2.5 py-0.5 font-extrabold text-[#0a1924]">
                  {FORMAT_LABELS_TH[anime.format] ?? anime.format}
                </span>
                <span className="rounded border border-[#353535] bg-[#121212]/90 px-2.5 py-0.5 font-semibold text-[#e4e4e7]">
                  {anime.season ? `${SEASON_LABELS_TH[anime.season]} ` : ""}
                  {anime.season_year}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-semibold ${
                    airingNow
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-[#353535] bg-[#1c1c1c] text-[#bdbdc5]"
                  }`}
                >
                  {airingNow && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  {translateStatus(anime.status)}
                </span>
                {anime.rating && (
                  <span className="rounded border border-[#353535] bg-[#161616] px-2 py-0.5 text-[#a1a1aa]">
                    {translateRatingBadge(anime.rating)}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {anime.title}
                </h1>
                {anime.title_english && anime.title_english !== anime.title && (
                  <p className="mt-1 text-sm font-medium text-[#b4c8dc]">{anime.title_english}</p>
                )}
                {anime.title_japanese && (
                  <p className="mt-0.5 text-xs text-[#8e8e96]">{anime.title_japanese}</p>
                )}
              </div>

              {/* Translated Genres Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                {anime.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-[#3db4f2]/30 bg-[#3db4f2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7dd3fc]"
                  >
                    {translateGenre(g)}
                  </span>
                ))}
                {(anime.themes ?? []).slice(0, 4).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-[#333] bg-[#222] px-2.5 py-0.5 text-[11px] text-[#c4c4cc]"
                  >
                    #{t}
                  </span>
                ))}
              </div>

              {/* Countdown & Quick CTAs */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 sm:justify-start">
                {countdown && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#3db4f2]/50 bg-[#122634] px-3 py-1.5 text-xs font-bold text-[#3db4f2]">
                    <Clock className="h-3.5 w-3.5" />
                    ตอนที่ {anime.next_episode_number ?? "?"} ออกอากาศในอีก {countdown}
                  </div>
                )}

                <a
                  href="#watchlist-section"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3db4f2] px-3.5 py-1.5 text-xs font-bold text-[#0a1924] transition-colors hover:bg-[#5cc3f7]"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {existingWatchlist
                    ? `อยู่ในรายการของฉัน (${WATCHLIST_STATUS_TH[existingWatchlist.status]})`
                    : "เพิ่มเข้ารายการของฉัน"}
                </a>

                {anime.trailer_youtube_id && (
                  <a
                    href="#trailer-section"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-300 transition-colors hover:bg-rose-500/25"
                  >
                    <Youtube className="h-3.5 w-3.5" />
                    ดูตัวอย่าง (Trailer)
                  </a>
                )}

                {anime.mal_url && (
                  <a
                    href={anime.mal_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#333] bg-[#141414] px-3 py-1.5 text-xs font-semibold text-[#abc4ed] hover:border-[#3db4f2]"
                  >
                    MyAnimeList <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {anime.anilist_url && (
                  <a
                    href={anime.anilist_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#333] bg-[#141414] px-3 py-1.5 text-xs font-semibold text-[#3db4f2] hover:border-[#3db4f2]"
                  >
                    AniList <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {anime.kitsu_url && (
                  <a
                    href={anime.kitsu_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#333] bg-[#141414] px-3 py-1.5 text-xs font-semibold text-[#fb923c] hover:border-[#fb923c]"
                  >
                    Kitsu <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Source Verified Stats Strip */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[#292929] pt-5 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">คะแนนเฉลี่ยรวม</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                {anime.verified_score ? anime.verified_score.toFixed(2) : "-"}
              </p>
              <p className="text-[10px] text-[#8e8e96]">MAL + AniList + Kitsu</p>
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">MyAnimeList</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-[#fbbf24]">
                <Star className="h-4 w-4 fill-[#fbbf24]" />
                {anime.mal_score ? anime.mal_score.toFixed(2) : "-"}
              </p>
              <p className="text-[10px] text-[#8e8e96]">
                {anime.rank ? `อันดับ #${anime.rank}` : ""}
                {anime.scored_by ? ` • ${formatCompactNumber(anime.scored_by)} โหวต` : ""}
              </p>
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">AniList</p>
              <p className="mt-1 text-lg font-extrabold text-[#3db4f2]">
                {anime.anilist_score ? `${anime.anilist_score}%` : "-"}
              </p>
              {anime.anilist_mean_score && (
                <p className="text-[10px] text-[#8e8e96]">ค่าเฉลี่ย {anime.anilist_mean_score}%</p>
              )}
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">Kitsu Rating</p>
              <p className="mt-1 text-lg font-extrabold text-[#fb923c]">
                {anime.kitsu_score ? `${anime.kitsu_score.toFixed(1)}%` : "-"}
              </p>
              {anime.kitsu_rank && (
                <p className="text-[10px] text-[#8e8e96]">อันดับ Kitsu #{anime.kitsu_rank}</p>
              )}
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">ผู้ติดตาม (Members)</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-white">
                <Users className="h-4 w-4 text-[#3db4f2]" />
                {formatCompactNumber(anime.members)}
              </p>
              {anime.popularity_rank && (
                <p className="text-[10px] text-[#8e8e96]">ความนิยม #{anime.popularity_rank}</p>
              )}
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold text-[#8e8e96]">ถูกใจ / จำนวนตอน</p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-rose-400">
                <Heart className="h-4 w-4 fill-rose-400/30" />
                {formatCompactNumber(anime.favorites)}
              </p>
              <p className="text-[10px] text-[#8e8e96]">
                {anime.episodes ?? "?"} ตอน
                {anime.duration_minutes ? ` × ${anime.duration_minutes} นาที` : ""}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= MAIN 2-COLUMN DETAIL BODY ================= */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT SIDEBAR: COMPLETE STRUCTURED INFORMATION */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5">
            <h2 className="mb-4 flex items-center gap-2 border-b border-[#292929] pb-2.5 text-sm font-extrabold text-white">
              <Info className="h-4 w-4 text-[#3db4f2]" />
              ข้อมูลจำเพาะอย่างละเอียด
            </h2>

            <dl className="space-y-3 text-xs">
              {anime.broadcast_day_th && (
                <div className="rounded-lg border border-[#3db4f2]/30 bg-[#12222d] p-2.5">
                  <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#7dd3fc]">
                    <Calendar className="h-3.5 w-3.5" />
                    เวลาออกอากาศ (ไทย GMT+7)
                  </dt>
                  <dd className="mt-1 font-bold text-white">
                    ทุกวัน{DAY_LABELS_TH[anime.broadcast_day_th] ?? anime.broadcast_day_th}
                    {anime.broadcast_time_th ? ` เวลา ${anime.broadcast_time_th} น.` : ""}
                  </dd>
                  {anime.broadcast_jst && (
                    <dd className="mt-0.5 text-[10px] text-[#9ec5de]">
                      ญี่ปุ่น (JST): {anime.broadcast_jst}
                    </dd>
                  )}
                </div>
              )}

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">รูปแบบ</dt>
                <dd className="text-right font-semibold text-white">
                  {FORMAT_LABELS_TH[anime.format] ?? anime.format}
                </dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">สถานะ</dt>
                <dd className="text-right font-semibold text-white">
                  {translateStatus(anime.status)}
                </dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">ซีซั่นที่ออกฉาย</dt>
                <dd className="text-right font-semibold text-white">
                  {anime.season ? `${SEASON_LABELS_TH[anime.season]} ` : ""}
                  {anime.season_year}
                </dd>
              </div>

              {(anime.aired_string || anime.start_date) && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="text-[#8e8e96]">ช่วงวันออกอากาศ</dt>
                  <dd className="text-right font-semibold text-white">
                    {anime.aired_string ||
                      `${anime.start_date}${anime.end_date ? ` ถึง ${anime.end_date}` : ""}`}
                  </dd>
                </div>
              )}

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">จำนวนตอน / ความยาว</dt>
                <dd className="text-right font-semibold text-white">
                  {anime.episodes ?? "?"} ตอน
                  {anime.duration_minutes ? ` (${anime.duration_minutes} นาที/ตอน)` : ""}
                </dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">แหล่งต้นฉบับ</dt>
                <dd className="text-right font-semibold text-white">
                  {translateSource(anime.source_type)}
                </dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="shrink-0 text-[#8e8e96]">สตูดิโอหลัก</dt>
                <dd className="text-right font-semibold text-[#3db4f2]">
                  {anime.studios.length > 0 ? anime.studios.join(", ") : "ไม่ระบุ"}
                </dd>
              </div>

              {(anime.producers?.length ?? 0) > 0 && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="shrink-0 text-[#8e8e96]">ผู้ร่วมผลิต</dt>
                  <dd className="text-right text-[#d4d4d8]">
                    {anime.producers!.slice(0, 6).join(", ")}
                  </dd>
                </div>
              )}

              {(anime.licensors?.length ?? 0) > 0 && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="shrink-0 text-[#8e8e96]">ผู้ถือลิขสิทธิ์</dt>
                  <dd className="text-right text-[#d4d4d8]">{anime.licensors!.join(", ")}</dd>
                </div>
              )}

              {(anime.rating || anime.kitsu_age_guide) && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="shrink-0 text-[#8e8e96]">เรทผู้ชม</dt>
                  <dd className="text-right font-semibold text-white">
                    {translateRating(anime.rating || anime.kitsu_age_guide)}
                  </dd>
                </div>
              )}

              {(anime.demographics?.length ?? 0) > 0 && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="text-[#8e8e96]">กลุ่มเป้าหมาย</dt>
                  <dd className="text-right font-semibold text-white">
                    {anime.demographics!.join(", ")}
                  </dd>
                </div>
              )}

              {anime.hashtag && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="flex items-center gap-1 text-[#8e8e96]">
                    <Hash className="h-3 w-3" />
                    แฮชแท็กทางการ
                  </dt>
                  <dd className="text-right font-semibold text-[#3db4f2]">{anime.hashtag}</dd>
                </div>
              )}

              {(anime.synonyms?.length ?? 0) > 0 && (
                <div className="border-b border-[#232323] pb-2">
                  <dt className="mb-1 text-[#8e8e96]">ชื่อเรียกอื่น (Synonyms)</dt>
                  <dd className="space-y-0.5 text-[11px] text-[#c4c4cc]">
                    {anime.synonyms!.slice(0, 4).map((syn, i) => (
                      <p key={i}>• {syn}</p>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Detailed Tags with Relevance % & Spoiler Guard */}
          {(anime.tags_detailed?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#292929] pb-2.5">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Tag className="h-4 w-4 text-[#3db4f2]" />
                  แท็กเนื้อหา (Tags)
                </h2>
                {spoilerTagCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSpoilerTags((s) => !s)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
                  >
                    {showSpoilerTags ? (
                      <>
                        <EyeOff className="h-3 w-3" /> ซ่อนสปอยล์
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> แสดงสปอยล์ ({spoilerTagCount})
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {visibleTags.map((tag) => (
                  <span
                    key={tag.name}
                    title={tag.description || undefined}
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] ${
                      tag.is_spoiler
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                        : "border-[#2f2f2f] bg-[#141414] text-[#d4d4d8]"
                    }`}
                  >
                    <span>{tag.name}</span>
                    {tag.rank > 0 && (
                      <span className="text-[10px] font-bold text-[#3db4f2]">{tag.rank}%</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Theme Songs Box (OP / ED) */}
          {anime.theme_songs &&
            (anime.theme_songs.openings.length > 0 || anime.theme_songs.endings.length > 0) && (
              <div className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5">
                <h2 className="mb-3 flex items-center gap-2 border-b border-[#292929] pb-2.5 text-sm font-extrabold text-white">
                  <Music className="h-4 w-4 text-[#3db4f2]" />
                  เพลงประกอบ (OP / ED)
                </h2>
                <div className="space-y-3 text-xs">
                  {anime.theme_songs.openings.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold text-[#3db4f2]">
                        เพลงเปิด (Opening)
                      </p>
                      <ul className="space-y-1.5 text-[#d4d4d8]">
                        {anime.theme_songs.openings.map((op, i) => (
                          <li
                            key={`op-${i}`}
                            className="rounded border border-[#252525] bg-[#141414] px-2.5 py-1.5 leading-relaxed"
                          >
                            {op}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {anime.theme_songs.endings.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold text-amber-400">
                        เพลงปิด (Ending)
                      </p>
                      <ul className="space-y-1.5 text-[#d4d4d8]">
                        {anime.theme_songs.endings.map((ed, i) => (
                          <li
                            key={`ed-${i}`}
                            className="rounded border border-[#252525] bg-[#141414] px-2.5 py-1.5 leading-relaxed"
                          >
                            {ed}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

          {/* External Official Links */}
          {(anime.external_links?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5">
              <h2 className="mb-3 flex items-center gap-2 border-b border-[#292929] pb-2.5 text-sm font-extrabold text-white">
                <Globe className="h-4 w-4 text-[#3db4f2]" />
                ลิงก์ทางการและฐานข้อมูลอื่น
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {anime.external_links!.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#303030] bg-[#141414] px-2.5 py-1 text-[11px] font-semibold text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2]"
                  >
                    {lnk.name}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT MAIN CONTENT COLUMN */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Full Synopsis & Background (with Thai Auto-Translation & EN Toggle) */}
          <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
                <BookOpen className="h-4 w-4 text-[#3db4f2]" />
                เรื่องย่อฉบับเต็ม
              </h2>
              {hasEnglishSynopsis && synopsisTh && hasThaiCharacters(synopsisTh) && (
                <button
                  type="button"
                  onClick={() => setShowOriginalEn((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#303030] bg-[#141414] px-2.5 py-1 text-[11px] font-semibold text-[#3db4f2] hover:border-[#3db4f2]"
                >
                  <Languages className="h-3.5 w-3.5" />
                  {showOriginalEn ? "ดูฉบับแปลภาษาไทย" : "ดูต้นฉบับภาษาอังกฤษ"}
                </button>
              )}
            </div>

            <p className="whitespace-pre-line text-sm leading-7 text-[#d4d4dc]">
              {displayedSynopsis || "ยังไม่มีเรื่องย่อสำหรับอนิเมะเรื่องนี้"}
            </p>

            {displayedBackground && (
              <div className="mt-5 rounded-lg border border-[#2a2a2a] bg-[#141414] p-4">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#3db4f2]">
                  <Award className="h-3.5 w-3.5" />
                  ข้อมูลเบื้องหลังและการผลิต
                </h3>
                <p className="whitespace-pre-line text-xs leading-6 text-[#b4b4bc]">
                  {displayedBackground}
                </p>
              </div>
            )}
          </section>

          {/* 2. Legal Streaming Platforms */}
          <section className="rounded-xl border border-[#3db4f2]/35 bg-[#131e26] p-5 sm:p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-white">
              <PlayCircle className="h-4 w-4 text-[#3db4f2]" />
              ช่องทางการรับชมถูกลิขสิทธิ์
            </h2>
            {anime.streaming_links.length === 0 ? (
              <p className="text-xs text-[#8e8e96]">ยังไม่มีข้อมูลช่องทางสตรีมมิงสำหรับเรื่องนี้</p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {anime.streaming_links.map((sl) => {
                  const cls =
                    PLATFORM_COLORS[sl.platform_name] ??
                    "border-[#3db4f2]/40 bg-[#3db4f2]/15 text-[#3db4f2]";
                  return (
                    <a
                      key={`${sl.platform_name}-${sl.url}`}
                      href={sl.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-bold transition-colors ${cls}`}
                    >
                      <div>
                        <p className="text-sm">{sl.platform_name}</p>
                        <p className="mt-0.5 text-[11px] font-normal text-[#d4d4d8]">
                          {sl.audio_sub_lang} • {sl.region}
                        </p>
                      </div>
                      <ExternalLink className="h-4 w-4 shrink-0" />
                    </a>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Watchlist Tracker */}
          <section
            id="watchlist-section"
            className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
                <BookmarkCheck className="h-4 w-4 text-[#3db4f2]" />
                รายการของฉัน — บันทึกการรับชม
              </h2>
              <div className="flex items-center gap-2">
                {savedToast && (
                  <span className="text-xs font-bold text-emerald-400">✓ บันทึกเรียบร้อย</span>
                )}
                <button
                  type="button"
                  onClick={handleQuickPlusOne}
                  className="inline-flex items-center gap-1 rounded-md border border-[#3db4f2]/40 bg-[#3db4f2]/15 px-2.5 py-1 text-xs font-bold text-[#3db4f2] hover:bg-[#3db4f2] hover:text-[#0a1924]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  ดูเพิ่ม 1 ตอน
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSaveWatchlist}
              className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4">
                <label className="text-[11px] text-[#9e9e9e]">สถานะการดู</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as WatchlistStatus)}
                  className="mt-1 h-9 w-full rounded-md border border-[#333] bg-[#121212] px-2.5 text-xs text-white focus:border-[#3db4f2] focus:outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {WATCHLIST_STATUS_TH[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="text-[11px] text-[#9e9e9e]">
                  ตอนที่ดูแล้ว (สูงสุด {anime.episodes ?? "?"})
                </label>
                <input
                  type="number"
                  min={0}
                  max={anime.episodes ?? 999}
                  value={ep}
                  onChange={(e) => setEp(Number(e.target.value) || 0)}
                  className="mt-1 h-9 w-full rounded-md border border-[#333] bg-[#121212] px-2.5 text-xs text-white focus:border-[#3db4f2] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] text-[#9e9e9e]">คะแนนส่วนตัว</label>
                <select
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-md border border-[#333] bg-[#121212] px-2 text-xs text-white focus:border-[#3db4f2] focus:outline-none"
                >
                  <option value={0}>-</option>
                  {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      ★ {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-1.5 sm:col-span-3">
                <button
                  type="submit"
                  className="h-9 flex-1 rounded-md bg-[#3db4f2] px-3 text-xs font-bold text-[#0a1924] transition-colors hover:bg-[#5cc3f7]"
                >
                  {existingWatchlist ? "อัปเดต" : "เพิ่มลงรายการ"}
                </button>
                {existingWatchlist && (
                  <button
                    type="button"
                    onClick={() => removeWatchlist(anime.id)}
                    title="ลบออกจากรายการ"
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-[#333] bg-[#1e1e1e] text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* 4. Score Distribution & Community Stats */}
          {(sortedScoreDist.length > 0 || (anime.status_distribution?.length ?? 0) > 0) && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <BarChart3 className="h-4 w-4 text-[#3db4f2]" />
                สถิติคะแนนและการรับชมจากผู้ชมทั่วโลก
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {sortedScoreDist.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="mb-2 text-xs font-bold text-[#b4b4bc]">การกระจายคะแนน (1–10)</p>
                    {sortedScoreDist.map((b) => (
                      <div key={b.score} className="flex items-center gap-2 text-[11px]">
                        <span className="w-6 shrink-0 font-bold text-[#fbbf24]">★{b.score}</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#242428]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#3db4f2] to-emerald-400"
                            style={{ width: `${Math.max(2, (b.percentage / maxScorePct) * 100)}%` }}
                          />
                        </div>
                        <span className="w-11 shrink-0 text-right font-semibold text-[#d4d4d8]">
                          {b.percentage.toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {(anime.status_distribution?.length ?? 0) > 0 && (
                  <div className="space-y-2.5">
                    <p className="mb-2 text-xs font-bold text-[#b4b4bc]">สถานะผู้ชมทั้งหมด</p>
                    {anime.status_distribution!.map((st) => {
                      const pct =
                        totalStatusAmount > 0 ? (st.amount / totalStatusAmount) * 100 : 0;
                      return (
                        <div
                          key={st.status}
                          className="rounded-lg border border-[#262626] bg-[#141414] px-3 py-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-white">
                              {translateCommunityStatus(st.status)}
                            </span>
                            <span className="font-bold text-[#3db4f2]">
                              {formatCompactNumber(st.amount)} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#252529]">
                            <div
                              className="h-full rounded-full bg-[#3db4f2]"
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 5. Official Trailer */}
          {anime.trailer_youtube_id && (
            <section
              id="trailer-section"
              className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
                  <Film className="h-4 w-4 text-rose-400" />
                  ตัวอย่างทางการ (Official Trailer)
                </h2>
                {anime.trailer_url && (
                  <a
                    href={anime.trailer_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#3db4f2] hover:underline"
                  >
                    เปิดบน YouTube <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="aspect-video w-full overflow-hidden rounded-lg border border-[#2d2d2d] bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${anime.trailer_youtube_id}`}
                  title={`${anime.title} Official Trailer`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {/* 6. Episode Guide */}
          {episodesList.length > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-white">
                  <ListVideo className="h-4 w-4 text-[#3db4f2]" />
                  รายชื่อตอน ({episodesList.length} ตอน)
                </h2>
              </div>
              <div className="divide-y divide-[#252525] overflow-hidden rounded-lg border border-[#292929] bg-[#141414]">
                {displayedEpisodes.map((item) => (
                  <div
                    key={item.number}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs hover:bg-[#1b1b1f]"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="w-12 shrink-0 rounded bg-[#222] px-2 py-0.5 text-center font-bold text-[#3db4f2]">
                        EP {item.number}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{item.title}</p>
                        {item.title_japanese && (
                          <p className="truncate text-[10px] text-[#8e8e96]">
                            {item.title_japanese}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      {item.filler && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          Filler
                        </span>
                      )}
                      {item.recap && (
                        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                          สรุปตอน
                        </span>
                      )}
                      {item.score != null && (
                        <span className="font-bold text-[#fbbf24]">★ {item.score.toFixed(1)}</span>
                      )}
                      {item.aired && <span className="text-[#8e8e96]">{item.aired}</span>}
                    </div>
                  </div>
                ))}
              </div>
              {episodesList.length > 12 && (
                <button
                  type="button"
                  onClick={() => setShowAllEpisodes((v) => !v)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#3db4f2] hover:underline"
                >
                  {showAllEpisodes ? (
                    <>
                      ย่อรายการตอน <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      ดูรายชื่อตอนทั้งหมด ({episodesList.length} ตอน){" "}
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
            </section>
          )}

          {/* 7. Characters & Voice Actors */}
          {(anime.characters?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <Users className="h-4 w-4 text-[#3db4f2]" />
                ตัวละครและนักพากย์หลัก
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {anime.characters!.map((ch, idx) => (
                  <div
                    key={`${ch.name}-${idx}`}
                    className="flex items-center justify-between gap-2 overflow-hidden rounded-lg border border-[#292929] bg-[#141414] p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {ch.image_url ? (
                        <img
                          src={ch.image_url}
                          alt={ch.name}
                          className="h-14 w-11 shrink-0 rounded object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded bg-[#222] text-xs font-bold text-[#3db4f2]">
                          {ch.name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">{ch.name}</p>
                        <p className="text-[10px] font-medium text-[#3db4f2]">
                          {translateRole(ch.role)}
                        </p>
                      </div>
                    </div>

                    {ch.voice_actor && (
                      <div className="flex min-w-0 items-center gap-2 text-right">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#d4d4d8]">
                            {ch.voice_actor}
                          </p>
                          <p className="text-[10px] text-[#8e8e96]">นักพากย์ญี่ปุ่น</p>
                        </div>
                        {ch.voice_actor_image && (
                          <img
                            src={ch.voice_actor_image}
                            alt={ch.voice_actor}
                            className="h-14 w-11 shrink-0 rounded object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 8. Key Staff */}
          {(anime.staff?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <Sparkles className="h-4 w-4 text-[#3db4f2]" />
                ทีมงานสร้างหลัก
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {anime.staff!.map((st, idx) => (
                  <div
                    key={`${st.name}-${idx}`}
                    className="flex items-center gap-3 rounded-lg border border-[#292929] bg-[#141414] p-2.5"
                  >
                    {st.image_url ? (
                      <img
                        src={st.image_url}
                        alt={st.name}
                        className="h-12 w-10 shrink-0 rounded object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded bg-[#222] text-xs font-bold text-[#9e9e9e]">
                        {st.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{st.name}</p>
                      <p className="truncate text-[11px] text-[#8e8e96]">
                        {translateStaffRole(st.role)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 9. Gallery Pictures */}
          {(anime.pictures?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <Images className="h-4 w-4 text-[#3db4f2]" />
                แกลเลอรีโปสเตอร์และภาพโปรโมต
              </h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {anime.pictures!.map((picUrl, idx) => (
                  <a
                    key={picUrl}
                    href={picUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group overflow-hidden rounded-lg border border-[#292929] bg-[#121212]"
                  >
                    <img
                      src={picUrl}
                      alt={`${anime.title} Visual ${idx + 1}`}
                      className="aspect-[2/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 10. Related Anime */}
          {(anime.relations?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 text-base font-extrabold text-white">
                อนิเมะที่เกี่ยวข้องและภาคต่อ
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {anime.relations!.map((rel) => (
                  <Link
                    key={`${rel.id}-${rel.relation_type}`}
                    href={`/anime/${rel.id}`}
                    className="group flex items-center gap-3 rounded-lg border border-[#292929] bg-[#141414] p-2.5 transition-colors hover:border-[#3db4f2]"
                  >
                    {rel.image_url ? (
                      <img
                        src={rel.image_url}
                        alt={rel.title}
                        className="h-16 w-12 shrink-0 rounded object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded bg-[#222] text-[#666]">
                        <Tv className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="inline-block rounded bg-[#3db4f2]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#3db4f2]">
                        {translateRelation(rel.relation_type)} • {rel.format}
                      </span>
                      <p className="mt-1 line-clamp-2 text-xs font-bold text-white group-hover:text-[#3db4f2]">
                        {rel.title}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* 11. Recommendations */}
          {(anime.recommendations?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 text-base font-extrabold text-white">
                อนิเมะแนะนำที่คล้ายกัน
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {anime.recommendations!.map((rec) => (
                  <Link
                    key={rec.id}
                    href={`/anime/${rec.id}`}
                    className="group overflow-hidden rounded-lg border border-[#292929] bg-[#141414] transition-colors hover:border-[#3db4f2]"
                  >
                    <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#101010]">
                      {rec.image_url ? (
                        <img
                          src={rec.image_url}
                          alt={rec.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#555]">
                          <Tv className="h-6 w-6" />
                        </div>
                      )}
                      {rec.score && (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-[#fbbf24]">
                          <Star className="h-2.5 w-2.5 fill-[#fbbf24]" />
                          {rec.score.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-2 p-2.5 text-xs font-bold text-[#e4e4e7] group-hover:text-[#3db4f2]">
                      {rec.title}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
