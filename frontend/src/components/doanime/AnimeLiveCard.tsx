"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Star,
  Tv,
  Users,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import {
  DAY_LABELS_TH,
  formatCompactNumber,
  isCurrentlyAiring,
} from "@/lib/doanimeApi";
import {
  hasThaiCharacters,
  translateGenre,
  translateSource,
  translateStatus,
  WATCHLIST_STATUS_TH,
} from "@/lib/thaiLabels";
import {
  getCachedThaiTranslation,
  translateTextsToThai,
} from "@/lib/translateClient";
import { getStreamingBrandTheme } from "@/lib/streamingTheme";
import type { AnimeItem } from "@/types/doanime";

interface AnimeLiveCardProps {
  anime: AnimeItem;
  staticMode?: boolean;
}

function formatCountdown(targetIso: string | null, nowMs: number): string | null {
  if (!targetIso || nowMs <= 0) return null;
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "กำลังฉาย";
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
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

  useEffect(() => {
    if (staticMode || !airingNow || !anime.next_airing_at) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [staticMode, airingNow, anime.next_airing_at]);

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
    void translateTextsToThai([raw]).then((res) => {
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
    <article className="flex flex-col overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] transition-colors hover:border-[#444444]">
      {/* Flat Clean Header */}
      <div className="border-b border-[#252525] bg-[#161616] px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <Link
              href={detailHref}
              className="line-clamp-1 block text-sm font-bold text-white hover:text-[#3db4f2]"
            >
              {anime.title}
            </Link>
            {anime.title_english && anime.title_english !== anime.title && (
              <p className="line-clamp-1 text-[11px] text-[#8e8e96]">{anime.title_english}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => (saved ? removeWatchlist(anime.id) : upsertWatchlist(anime))}
            title={
              saved
                ? `${WATCHLIST_STATUS_TH[saved.status]} — นำออก`
                : "เพิ่มเข้ารายการของฉัน"
            }
            className={`shrink-0 rounded p-1 transition-colors ${
              saved
                ? "bg-[#2a2a2a] text-[#3db4f2]"
                : "text-[#71717a] hover:bg-[#242424] hover:text-white"
            }`}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px] text-[#a1a1aa]">
          <span className="rounded bg-[#262626] px-1.5 py-0.5 font-semibold text-white">
            {anime.format}
          </span>
          <span className="rounded bg-[#222222] px-1.5 py-0.5 text-[#d4d4d8]">
            {translateStatus(anime.status)}
          </span>
          {anime.genres.slice(0, 3).map((g) => (
            <span key={g} className="rounded bg-[#202020] px-1.5 py-0.5 text-[#a1a1aa]">
              {translateGenre(g)}
            </span>
          ))}
        </div>
      </div>

      {/* Body: Poster + Readable Info */}
      <div className="flex flex-1 gap-3 p-3">
        <div className="relative h-[204px] w-[136px] shrink-0 overflow-hidden rounded border border-[#2a2a2a] bg-[#121212]">
          <Link href={detailHref} className="block h-full w-full focus:outline-none">
            {anime.image_url && !imgErr ? (
              <img
                src={anime.image_url}
                alt={anime.title}
                onError={() => setImgErr(true)}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-[#71717a]">
                <Tv className="h-6 w-6" />
                <span className="line-clamp-2 text-[10px]">{anime.title}</span>
              </div>
            )}
          </Link>

          {countdown && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-1 bg-[#121212]/90 px-1.5 py-1 text-[10px] font-semibold text-[#e4e4e7]">
              <Clock className="h-2.5 w-2.5 shrink-0 text-[#3db4f2]" />
              <span className="truncate">
                EP {anime.next_episode_number ?? "?"} • {countdown}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-[#121212]/90 px-2 py-1 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-0.5 text-[#fbbf24]">
              <Star className="h-2.5 w-2.5 fill-[#fbbf24]" />
              {anime.verified_score ? anime.verified_score.toFixed(2) : "-"}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[#a1a1aa]">
              <Users className="h-2.5 w-2.5" />
              {formatCompactNumber(anime.members)}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="space-y-1 border-b border-[#252525] pb-2 text-[11px] text-[#a1a1aa]">
            <p className="truncate font-semibold text-[#e4e4e7]">
              {anime.studios.join(", ") || "ไม่ระบุสตูดิโอ"}
            </p>
            <p className="truncate">
              {translateSource(anime.source_type)} •{" "}
              {anime.episodes ? `${anime.episodes} ตอน` : "? ตอน"}
              {anime.duration_minutes ? ` (${anime.duration_minutes} นาที)` : ""}
            </p>
            {airingNow && anime.broadcast_day_th && (
              <p className="text-[#d4d4d8]">
                วัน{DAY_LABELS_TH[anime.broadcast_day_th] ?? anime.broadcast_day_th}
                {anime.broadcast_time_th ? ` ${anime.broadcast_time_th} น.` : ""}
              </p>
            )}
          </div>

          <Link
            href={detailHref}
            className="mt-2 line-clamp-5 flex-1 text-xs leading-relaxed text-[#c4c4cc] hover:text-white"
          >
            {displaySynopsis || "ยังไม่มีเรื่องย่อ"}
          </Link>
        </div>
      </div>

      {/* Brand-Colored Flat Streaming Footer */}
      {anime.streaming_links.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#252525] bg-[#161616] px-3 py-2">
          {anime.streaming_links.map((sl) => {
            const brand = getStreamingBrandTheme(sl.platform_name);
            return (
              <a
                key={`${anime.id}-${sl.platform_name}`}
                href={sl.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${sl.platform_name} (${sl.audio_sub_lang})`}
                style={{
                  backgroundColor: brand.bg,
                  borderColor: brand.border,
                  color: brand.text,
                }}
                className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold transition-opacity hover:opacity-85"
              >
                {sl.platform_name}
                <ExternalLink className="h-2.5 w-2.5 opacity-80" />
              </a>
            );
          })}
        </div>
      )}
    </article>
  );
}
