"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  ShieldCheck,
  Star,
  Tv,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import { DAY_LABELS_TH, PLATFORM_COLORS } from "@/lib/doanimeApi";
import type { AnimeItem } from "@/types/doanime";

interface AnimeLiveCardProps {
  anime: AnimeItem;
  staticMode?: boolean;
  onSelect: (anime: AnimeItem) => void;
}

function formatCountdown(targetIso: string | null, nowMs: number): string | null {
  if (!targetIso) return null;
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return "Airing Now!";
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
}

export function AnimeLiveCard({ anime, staticMode = false, onSelect }: AnimeLiveCardProps) {
  const { watchlist, upsertWatchlist } = useDoAnime();
  const [imgErr, setImgErr] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const saved = watchlist[anime.id];

  useEffect(() => {
    if (staticMode || !anime.next_airing_at) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [staticMode, anime.next_airing_at]);

  const countdown = !staticMode ? formatCountdown(anime.next_airing_at, nowMs) : null;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-[#2c2c2c] bg-[#1e1e1e] shadow-md shadow-black/30 transition-colors hover:border-[#3db4f2]/70">
      {/* LiveChart-style Header: Title + Genres + Bookmark */}
      <div className="border-b border-[#2a2a2a] bg-[#181818] px-3 py-2">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelect(anime)}
            className="line-clamp-1 text-left text-sm font-bold text-[#3db4f2] hover:underline"
          >
            {anime.title}
          </button>
          <button
            type="button"
            onClick={() => (saved ? onSelect(anime) : upsertWatchlist(anime))}
            title={saved ? `In My List (${saved.status})` : "เพิ่มเข้า My List"}
            className={`shrink-0 rounded p-1 transition-colors ${
              saved
                ? "bg-[#3db4f2]/20 text-[#3db4f2]"
                : "text-[#8e8e96] hover:bg-[#2a2a2a] hover:text-white"
            }`}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-[#a1a1aa]">
          <span className="rounded bg-[#282828] px-1.5 py-0.5 font-bold text-white">
            {anime.format}
          </span>
          {anime.genres.slice(0, 3).map((g) => (
            <span key={g} className="rounded border border-[#2f2f2f] px-1.5 py-0.5">
              {g}
            </span>
          ))}
        </div>
      </div>

      {/* LiveChart-style Split Body: Poster Left + Metadata/Synopsis Right */}
      <div className="flex flex-1 gap-3 p-3">
        {/* Poster Column with Live Countdown & Verified Scores */}
        <div className="relative h-[200px] w-[134px] shrink-0 overflow-hidden rounded border border-[#2f2f2f] bg-[#121212]">
          <button
            type="button"
            onClick={() => onSelect(anime)}
            className="h-full w-full focus:outline-none"
          >
            {anime.image_url && !imgErr ? (
              <img
                src={anime.image_url}
                alt={anime.title}
                onError={() => setImgErr(true)}
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-[#777]">
                <Tv className="h-6 w-6" />
                <span className="line-clamp-2 text-[10px]">{anime.title}</span>
              </div>
            )}
          </button>

          {/* Top Live Countdown Overlay */}
          {countdown && (
            <div className="absolute inset-x-0 top-0 flex items-center justify-center gap-1 bg-black/85 px-1.5 py-1 text-[10px] font-bold tracking-tight text-[#3db4f2] backdrop-blur-sm">
              <Clock className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">
                EP {anime.next_episode_number ?? "?"} • {countdown}
              </span>
            </div>
          )}

          {/* Bottom Verified MAL & AniList Score Bar */}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/85 px-2 py-1 text-[10px] font-bold backdrop-blur-sm">
            <span className="inline-flex items-center gap-0.5 text-[#fbbf24]" title="Verified MyAnimeList Score">
              <Star className="h-2.5 w-2.5 fill-[#fbbf24]" />
              MAL {anime.mal_score ? anime.mal_score.toFixed(2) : "-"}
            </span>
            <span className="text-[#3db4f2]" title="Verified AniList Score">
              AL {anime.anilist_score ? `${anime.anilist_score}%` : "-"}
            </span>
          </div>
        </div>

        {/* Info & Synopsis Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="space-y-1 border-b border-[#2a2a2a] pb-2 text-[11px]">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-semibold text-[#3db4f2]">
                {anime.studios[0] || "Unknown Studio"}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                {anime.verified_score?.toFixed(2) ?? "-"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#a1a1aa]">
              <span>
                Source: <strong className="text-[#e4e4e7]">{anime.source_type}</strong>
              </span>
              <span>•</span>
              <span>
                {anime.episodes ? `${anime.episodes} eps` : "? eps"}
                {anime.duration_minutes ? ` × ${anime.duration_minutes}m` : ""}
              </span>
            </div>

            {anime.broadcast_day_th && (
              <p className="text-[11px] font-medium text-[#d4e7f7]">
                ออกอากาศ: วัน{DAY_LABELS_TH[anime.broadcast_day_th] ?? anime.broadcast_day_th}{" "}
                {anime.broadcast_time_th ?? ""} น. (GMT+7)
              </p>
            )}
          </div>

          <p className="mt-2 line-clamp-5 text-[11px] leading-relaxed text-[#bdbdc5]">
            {anime.synopsis || "ยังไม่มีเรื่องย่อสำหรับอนิเมะเรื่องนี้"}
          </p>
        </div>
      </div>

      {/* Card Footer: Legal Streaming Platform Links (target="_blank") */}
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
