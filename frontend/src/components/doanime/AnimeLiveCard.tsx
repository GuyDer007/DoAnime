"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  ShieldCheck,
  Star,
  Tv,
  Users,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  DAY_LABELS_TH,
  formatCompactNumber,
  isCurrentlyAiring,
  PLATFORM_COLORS,
} from "@/lib/doanimeApi";
import {
  hasThaiCharacters,
  translateGenre,
  translateRatingBadge,
  translateSource,
  translateStatus,
  WATCHLIST_STATUS_TH,
} from "@/lib/thaiLabels";
import {
  getCachedThaiTranslation,
  translateTextsToThai,
} from "@/lib/translateClient";
import type { AnimeItem } from "@/types/doanime";

interface AnimeLiveCardProps {
  anime: AnimeItem;
  staticMode?: boolean;
}

function formatCountdown(targetIso: string | null, nowMs: number): string | null {
  if (!targetIso || nowMs <= 0) return null;
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "กำลังออกอากาศ!";
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
}

export function AnimeLiveCard({ anime, staticMode = false }: AnimeLiveCardProps) {
  const { watchlist, upsertWatchlist, removeWatchlist } = useDoAnime();
  const [imgErr, setImgErr] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [translatedSynopsis, setTranslatedSynopsis] = useState<string | null>(() =>
    getCachedThaiTranslation(anime.synopsis)
  );

  const saved = watchlist[anime.id];
  const detailHref = `/anime/${anime.id}`;
  const airingNow = isCurrentlyAiring(anime);

  // Hydration-safe countdown ticker (ONLY for genuinely airing anime)
  useEffect(() => {
    if (staticMode || !airingNow || !anime.next_airing_at) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [staticMode, airingNow, anime.next_airing_at]);

  // Translate short English synopsis to Thai lazily in background
  useEffect(() => {
    const raw = anime.synopsis?.trim();
    if (!raw || hasThaiCharacters(raw)) {
      setTranslatedSynopsis(raw || null);
      return;
    }
    const cached = getCachedThaiTranslation(raw);
    if (cached) {
      setTranslatedSynopsis(cached);
      return;
    }
    let cancelled = false;
    const snippet = raw.slice(0, 340);
    void translateTextsToThai([snippet]).then((res) => {
      if (!cancelled && res[0]) setTranslatedSynopsis(res[0]);
    });
    return () => {
      cancelled = true;
    };
  }, [anime.id, anime.synopsis]);

  const countdown =
    !staticMode && airingNow ? formatCountdown(anime.next_airing_at, nowMs) : null;
  const displaySynopsis = translatedSynopsis || anime.synopsis;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#2c2c2c] bg-[#1e1e1e] shadow-md shadow-black/30 transition-all hover:border-[#3db4f2]/75">
      {/* Header: Title + Subtitle + Genres + Bookmark */}
      <div className="border-b border-[#2a2a2a] bg-[#181818] px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <Link
              href={detailHref}
              className="line-clamp-1 block text-sm font-bold text-[#3db4f2] transition-colors hover:text-[#66c7f7] hover:underline"
            >
              {anime.title}
            </Link>
            {anime.title_english && anime.title_english !== anime.title && (
              <p className="line-clamp-1 text-[10px] text-[#8e8e96]">{anime.title_english}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => (saved ? removeWatchlist(anime.id) : upsertWatchlist(anime))}
            title={
              saved
                ? `อยู่ในรายการของฉัน (${WATCHLIST_STATUS_TH[saved.status]}) — กดเพื่อนำออก`
                : "เพิ่มเข้ารายการของฉัน"
            }
            className={`shrink-0 rounded p-1 transition-colors ${
              saved
                ? "bg-[#3db4f2]/20 text-[#3db4f2] hover:bg-rose-500/20 hover:text-rose-300"
                : "text-[#8e8e96] hover:bg-[#2a2a2a] hover:text-white"
            }`}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] text-[#a1a1aa]">
          <span className="rounded bg-[#282828] px-1.5 py-0.5 font-bold text-white">
            {anime.format}
          </span>
          {airingNow ? (
            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              กำลังฉาย
            </span>
          ) : (
            <span className="rounded border border-[#2f2f2f] bg-[#161616] px-1.5 py-0.5 text-[#8e8e96]">
              {translateStatus(anime.status)}
            </span>
          )}
          {anime.genres.slice(0, 3).map((g) => (
            <span key={g} className="rounded border border-[#2f2f2f] px-1.5 py-0.5">
              {translateGenre(g)}
            </span>
          ))}
          {anime.rating && (
            <span className="rounded border border-[#2f2f2f] bg-[#141414] px-1.5 py-0.5 text-[#8e8e96]">
              {translateRatingBadge(anime.rating)}
            </span>
          )}
        </div>
      </div>

      {/* Split Body: Poster Left + Rich Metadata/Synopsis Right */}
      <div className="flex flex-1 gap-3 p-3">
        <div className="relative h-[212px] w-[140px] shrink-0 overflow-hidden rounded border border-[#2f2f2f] bg-[#121212]">
          <Link href={detailHref} className="block h-full w-full focus:outline-none">
            {anime.image_url && !imgErr ? (
              <img
                src={anime.image_url}
                alt={anime.title}
                onError={() => setImgErr(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-[#777]">
                <Tv className="h-6 w-6" />
                <span className="line-clamp-2 text-[10px]">{anime.title}</span>
              </div>
            )}
          </Link>

          {countdown && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-1 bg-black/85 px-1.5 py-1 text-[10px] font-bold tracking-tight text-[#3db4f2] backdrop-blur-sm">
              <Clock className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">
                EP {anime.next_episode_number ?? "?"} • {countdown}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/85 px-2 py-1 text-[10px] font-bold backdrop-blur-sm">
            <span className="inline-flex items-center gap-0.5 text-[#fbbf24]" title="MyAnimeList">
              <Star className="h-2.5 w-2.5 fill-[#fbbf24]" />
              MAL {anime.mal_score ? anime.mal_score.toFixed(2) : "-"}
            </span>
            <span className="text-[#3db4f2]" title="AniList">
              AL {anime.anilist_score ? `${anime.anilist_score}%` : "-"}
            </span>
          </div>
        </div>

        {/* Info & Synopsis Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="space-y-1 border-b border-[#2a2a2a] pb-2 text-[11px]">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-semibold text-[#3db4f2]">
                {anime.studios.join(", ") || "ไม่ระบุสตูดิโอ"}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                {anime.verified_score?.toFixed(2) ?? "-"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#a1a1aa]">
              <span>
                ต้นฉบับ: <strong className="text-[#e4e4e7]">{translateSource(anime.source_type)}</strong>
              </span>
              <span>•</span>
              <span>
                {anime.episodes ? `${anime.episodes} ตอน` : "? ตอน"}
                {anime.duration_minutes ? ` × ${anime.duration_minutes} นาที` : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#9e9e9e]">
              {anime.members > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3 text-[#3db4f2]" />
                  {formatCompactNumber(anime.members)}
                </span>
              )}
              {anime.rank && <span>• อันดับ #{anime.rank}</span>}
              {anime.aired_string && (
                <span className="truncate">• {anime.aired_string}</span>
              )}
            </div>

            {airingNow && anime.broadcast_day_th && (
              <p className="text-[11px] font-medium text-[#d4e7f7]">
                ออกอากาศ: วัน{DAY_LABELS_TH[anime.broadcast_day_th] ?? anime.broadcast_day_th}{" "}
                {anime.broadcast_time_th ? `${anime.broadcast_time_th} น. ` : ""}(GMT+7)
              </p>
            )}
          </div>

          <p className="mt-2 line-clamp-4 flex-1 text-[11px] leading-relaxed text-[#c4c4cc]">
            {displaySynopsis || "ยังไม่มีเรื่องย่อสำหรับอนิเมะเรื่องนี้"}
          </p>

          <Link
            href={detailHref}
            className="mt-2 inline-flex items-center gap-1 self-start text-[11px] font-bold text-[#3db4f2] transition-colors hover:text-[#66c7f7] hover:underline"
          >
            ดูรายละเอียดครบถ้วน
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Card Footer: Legal Streaming Platform Links */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[#292929] bg-[#171717] px-3 py-2">
        {anime.streaming_links.length === 0 ? (
          <span className="text-[11px] text-[#777]">ไม่มีลิงก์สตรีมมิง</span>
        ) : (
          anime.streaming_links.map((sl) => {
            const cls =
              PLATFORM_COLORS[sl.platform_name] ??
              "border-[#3db4f2]/40 bg-[#3db4f2]/15 text-[#3db4f2] hover:bg-[#3db4f2]/30";
            return (
              <a
                key={`${anime.id}-${sl.platform_name}`}
                href={sl.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${sl.platform_name} (${sl.audio_sub_lang})`}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold transition-colors ${cls}`}
              >
                {sl.platform_name}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            );
          })
        )}
      </div>
    </article>
  );
}
