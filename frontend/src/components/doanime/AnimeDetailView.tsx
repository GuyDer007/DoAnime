"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  BookmarkCheck,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  Film,
  Heart,
  Info,
  Loader2,
  Music,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Tv,
  Users,
  Youtube,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  DAY_LABELS_TH,
  fetchAnimeDetail,
  formatCompactNumber,
  PLATFORM_COLORS,
  SEASON_LABELS,
} from "@/lib/doanimeApi";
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
  if (!targetIso) return null;
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "Airing Now!";
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d} วัน ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function AnimeDetailView({ animeId, initialAnime }: AnimeDetailViewProps) {
  const {
    getAnimeById,
    upsertArchiveAnime,
    watchlist,
    upsertWatchlist,
    removeWatchlist,
  } = useDoAnime();

  const cachedAnime = getAnimeById(animeId);
  const [anime, setAnime] = useState<AnimeItem | null>(initialAnime ?? cachedAnime ?? null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(
    !(initialAnime?.details_loaded || cachedAnime?.details_loaded)
  );
  const [notFound, setNotFound] = useState<boolean>(false);
  const [imgErr, setImgErr] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const existingWatchlist = anime ? watchlist[anime.id] : undefined;
  const [status, setStatus] = useState<WatchlistStatus>(
    existingWatchlist?.status ?? "Watching"
  );
  const [ep, setEp] = useState<number>(existingWatchlist?.episodes_watched ?? 0);
  const [score, setScore] = useState<number>(existingWatchlist?.user_score ?? 8);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  // Sync local anime state if route param changes
  useEffect(() => {
    const startItem = initialAnime ?? getAnimeById(animeId) ?? null;
    setAnime(startItem);
    setImgErr(false);
    setNotFound(false);

    if (startItem?.details_loaded) {
      upsertArchiveAnime(startItem);
      setLoadingDetail(false);
      return;
    }

    let cancelled = false;
    setLoadingDetail(true);
    void fetchAnimeDetail(animeId, startItem).then((detailed) => {
      if (cancelled) return;
      if (detailed) {
        setAnime(detailed);
        upsertArchiveAnime(detailed);
      } else if (!startItem) {
        setNotFound(true);
      }
      setLoadingDetail(false);
    });

    return () => {
      cancelled = true;
    };
  }, [animeId, initialAnime, getAnimeById, upsertArchiveAnime]);

  // Sync watchlist form when anime or watchlist changes
  useEffect(() => {
    if (!anime) return;
    const entry = watchlist[anime.id];
    setStatus(entry?.status ?? "Watching");
    setEp(entry?.episodes_watched ?? 0);
    setScore(entry?.user_score ?? 8);
    setSavedToast(false);
  }, [anime?.id, watchlist]);

  // Live countdown ticker
  useEffect(() => {
    if (!anime?.next_airing_at) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [anime?.next_airing_at]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#2c2c2c] bg-[#181818] p-10 text-center">
        <Tv className="mx-auto h-10 w-10 text-[#555]" />
        <h1 className="mt-3 text-lg font-extrabold text-white">ไม่พบข้อมูลอนิเมะเรื่องนี้</h1>
        <p className="mt-1 text-xs text-[#9e9e9e]">
          รหัสอนิเมะ #{animeId} อาจไม่อยู่ในระบบหรือยังไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#3db4f2] px-4 py-2 text-xs font-bold text-[#0a1924] hover:bg-[#5cc3f7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับสู่หน้าตารางอนิเมะ
        </Link>
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 rounded-xl border border-[#2a2a2a] bg-[#181818] p-8 text-sm text-[#a1a1aa]">
        <Loader2 className="h-7 w-7 animate-spin text-[#3db4f2]" />
        กำลังโหลดข้อมูลอนิเมะฉบับเต็มจาก MyAnimeList & AniList...
      </div>
    );
  }

  const countdown = formatCountdown(anime.next_airing_at, nowMs);
  const isAiring = anime.status.toLowerCase().includes("airing");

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

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md border border-[#2f2f2f] bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าตารางอนิเมะ
        </Link>

        <div className="flex items-center gap-2 text-xs text-[#8e8e96]">
          {loadingDetail && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3db4f2]/30 bg-[#3db4f2]/10 px-2.5 py-1 text-[11px] font-medium text-[#3db4f2]">
              <Loader2 className="h-3 w-3 animate-spin" />
              กำลังเติมข้อมูลตัวละคร ทีมงาน และเพลงประกอบ...
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified DB (MAL + AniList)
          </span>
        </div>
      </div>

      {/* ================= HERO BANNER SECTION ================= */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2c2c2c] bg-[#181818] shadow-2xl shadow-black/40">
        {/* Background Banner */}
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

        {/* Hero Foreground Content */}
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
                  {anime.format}
                </span>
                <span className="rounded border border-[#353535] bg-[#121212]/90 px-2.5 py-0.5 font-semibold text-[#e4e4e7]">
                  {anime.season ? `${SEASON_LABELS[anime.season]} ` : ""}
                  {anime.season_year}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-semibold ${
                    isAiring
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-[#353535] bg-[#1c1c1c] text-[#bdbdc5]"
                  }`}
                >
                  {isAiring && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  {anime.status}
                </span>
                {anime.rating && (
                  <span className="rounded border border-[#353535] bg-[#161616] px-2 py-0.5 text-[#a1a1aa]">
                    {anime.rating.split(" - ")[0]}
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

              {/* Genres Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                {anime.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-[#3db4f2]/30 bg-[#3db4f2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7dd3fc]"
                  >
                    {g}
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
                    ? `อยู่ใน My List (${existingWatchlist.status})`
                    : "เพิ่มเข้า My List"}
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
              </div>
            </div>
          </div>

          {/* Key Stats Strip */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[#292929] pt-5 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                Verified Score
              </p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                {anime.verified_score ? anime.verified_score.toFixed(2) : "N/A"}
              </p>
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                MyAnimeList
              </p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-[#fbbf24]">
                <Star className="h-4 w-4 fill-[#fbbf24]" />
                {anime.mal_score ? anime.mal_score.toFixed(2) : "N/A"}
              </p>
              {anime.rank && (
                <p className="text-[10px] text-[#8e8e96]">อันดับคะแนน #{anime.rank}</p>
              )}
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                AniList Score
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#3db4f2]">
                {anime.anilist_score ? `${anime.anilist_score}%` : "N/A"}
              </p>
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                ผู้ติดตาม (Members)
              </p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-white">
                <Users className="h-4 w-4 text-[#3db4f2]" />
                {formatCompactNumber(anime.members)}
              </p>
              {anime.popularity_rank && (
                <p className="text-[10px] text-[#8e8e96]">ความนิยม #{anime.popularity_rank}</p>
              )}
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                ถูกใจ (Favorites)
              </p>
              <p className="mt-1 flex items-center gap-1 text-lg font-extrabold text-rose-400">
                <Heart className="h-4 w-4 fill-rose-400/30" />
                {formatCompactNumber(anime.favorites)}
              </p>
            </div>

            <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8e8e96]">
                จำนวนตอน / ความยาว
              </p>
              <p className="mt-1 text-lg font-extrabold text-white">
                {anime.episodes ?? "?"} ตอน
              </p>
              <p className="text-[10px] text-[#8e8e96]">
                {anime.duration_minutes ? `ตอนละ ~${anime.duration_minutes} นาที` : "ไม่ระบุความยาว"}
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
              ข้อมูลจำเพาะ (Information)
            </h2>

            <dl className="space-y-3 text-xs">
              {anime.broadcast_day_th && (
                <div className="rounded-lg border border-[#3db4f2]/30 bg-[#12222d] p-2.5">
                  <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#7dd3fc]">
                    <Calendar className="h-3.5 w-3.5" />
                    ตารางออกอากาศ (เวลาไทย GMT+7)
                  </dt>
                  <dd className="mt-1 font-bold text-white">
                    ทุกวัน{DAY_LABELS_TH[anime.broadcast_day_th] ?? anime.broadcast_day_th}
                    {anime.broadcast_time_th ? ` เวลา ${anime.broadcast_time_th} น.` : ""}
                  </dd>
                </div>
              )}

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">รูปแบบ (Format)</dt>
                <dd className="text-right font-semibold text-white">{anime.format}</dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">สถานะ (Status)</dt>
                <dd className="text-right font-semibold text-white">{anime.status}</dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="text-[#8e8e96]">ซีซั่น (Season)</dt>
                <dd className="text-right font-semibold text-white">
                  {anime.season ? `${SEASON_LABELS[anime.season]} ` : ""}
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
                <dt className="text-[#8e8e96]">แหล่งต้นฉบับ (Source)</dt>
                <dd className="text-right font-semibold text-white">{anime.source_type}</dd>
              </div>

              <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                <dt className="shrink-0 text-[#8e8e96]">สตูดิโอ (Studios)</dt>
                <dd className="text-right font-semibold text-[#3db4f2]">
                  {anime.studios.length > 0 ? anime.studios.join(", ") : "ไม่ระบุ"}
                </dd>
              </div>

              {(anime.producers?.length ?? 0) > 0 && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="shrink-0 text-[#8e8e96]">ผู้ผลิต (Producers)</dt>
                  <dd className="text-right text-[#d4d4d8]">
                    {anime.producers!.slice(0, 6).join(", ")}
                  </dd>
                </div>
              )}

              {anime.rating && (
                <div className="flex justify-between gap-3 border-b border-[#232323] pb-2">
                  <dt className="shrink-0 text-[#8e8e96]">เรทผู้ชม (Rating)</dt>
                  <dd className="text-right font-semibold text-white">{anime.rating}</dd>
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

              {(anime.themes?.length ?? 0) > 0 && (
                <div className="pt-1">
                  <dt className="mb-1.5 text-[#8e8e96]">ธีมและแท็กเด่น</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {anime.themes!.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[#303030] bg-[#141414] px-2 py-0.5 text-[11px] text-[#d4d4d8]"
                      >
                        {tag}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Theme Songs Box (OP / ED) */}
          {anime.theme_songs &&
            (anime.theme_songs.openings.length > 0 || anime.theme_songs.endings.length > 0) && (
              <div className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5">
                <h2 className="mb-3 flex items-center gap-2 border-b border-[#292929] pb-2.5 text-sm font-extrabold text-white">
                  <Music className="h-4 w-4 text-[#3db4f2]" />
                  เพลงประกอบ (Theme Songs)
                </h2>
                <div className="space-y-3 text-xs">
                  {anime.theme_songs.openings.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3db4f2]">
                        Opening Theme (OP)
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
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        Ending Theme (ED)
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
        </aside>

        {/* RIGHT MAIN CONTENT COLUMN */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Full Synopsis & Background */}
          <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-white">
              <BookOpen className="h-4 w-4 text-[#3db4f2]" />
              เรื่องย่อฉบับเต็ม (Synopsis)
            </h2>
            <p className="whitespace-pre-line text-sm leading-7 text-[#d4d4dc]">
              {anime.synopsis || "ยังไม่มีเรื่องย่อสำหรับอนิเมะเรื่องนี้"}
            </p>

            {anime.background && (
              <div className="mt-5 rounded-lg border border-[#2a2a2a] bg-[#141414] p-4">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#3db4f2]">
                  <Award className="h-3.5 w-3.5" />
                  ข้อมูลเบื้องหลังและการผลิต (Background)
                </h3>
                <p className="whitespace-pre-line text-xs leading-6 text-[#b4b4bc]">
                  {anime.background}
                </p>
              </div>
            )}
          </section>

          {/* 2. Legal Streaming Platforms */}
          <section className="rounded-xl border border-[#3db4f2]/35 bg-[#131e26] p-5 sm:p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-white">
              <PlayCircle className="h-4 w-4 text-[#3db4f2]" />
              ช่องทางการรับชมถูกลิขสิทธิ์ (Legal Streams)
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
                My List — บันทึกการรับชมของคุณ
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
                      {s}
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
                  {existingWatchlist ? "อัปเดต List" : "เพิ่มลง List"}
                </button>
                {existingWatchlist && (
                  <button
                    type="button"
                    onClick={() => removeWatchlist(anime.id)}
                    title="ลบออกจาก My List"
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-[#333] bg-[#1e1e1e] text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* 4. Official Trailer */}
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

          {/* 5. Characters & Voice Actors */}
          {(anime.characters?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <Users className="h-4 w-4 text-[#3db4f2]" />
                ตัวละครและนักพากย์ (Characters & Voice Actors)
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {anime.characters!.map((ch, idx) => (
                  <div
                    key={`${ch.name}-${idx}`}
                    className="flex items-center justify-between gap-2 overflow-hidden rounded-lg border border-[#292929] bg-[#141414] p-2.5"
                  >
                    {/* Character Left */}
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
                        <p className="text-[10px] font-medium text-[#3db4f2]">{ch.role}</p>
                      </div>
                    </div>

                    {/* Voice Actor Right */}
                    {ch.voice_actor && (
                      <div className="flex min-w-0 items-center gap-2 text-right">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#d4d4d8]">
                            {ch.voice_actor}
                          </p>
                          <p className="text-[10px] text-[#8e8e96]">CV (Japanese)</p>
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

          {/* 6. Key Staff */}
          {(anime.staff?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
                <Sparkles className="h-4 w-4 text-[#3db4f2]" />
                ทีมงานสร้างหลัก (Key Staff)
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
                      <p className="truncate text-[11px] text-[#8e8e96]">{st.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 7. Related Anime */}
          {(anime.relations?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 text-base font-extrabold text-white">
                อนิเมะที่เกี่ยวข้อง / ภาคต่อ (Related Anime)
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
                        {rel.relation_type} • {rel.format}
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

          {/* 8. Recommendations */}
          {(anime.recommendations?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-[#2c2c2c] bg-[#181818] p-5 sm:p-6">
              <h2 className="mb-4 text-base font-extrabold text-white">
                อนิเมะแนะนำที่คล้ายกัน (Recommendations)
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
