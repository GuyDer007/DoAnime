"use client";

import { useEffect, useState } from "react";
import {
  BookmarkCheck,
  Clock,
  ExternalLink,
  PlayCircle,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import { DAY_LABELS_TH, PLATFORM_COLORS, SEASON_LABELS } from "@/lib/doanimeApi";
import type { AnimeItem, WatchlistStatus } from "@/types/doanime";

interface AnimeDetailModalProps {
  anime: AnimeItem | null;
  onClose: () => void;
}

const STATUSES: WatchlistStatus[] = [
  "Watching",
  "Completed",
  "On-Hold",
  "Dropped",
  "Plan to Watch",
];

export function AnimeDetailModal({ anime, onClose }: AnimeDetailModalProps) {
  const { watchlist, upsertWatchlist, removeWatchlist } = useDoAnime();
  const [status, setStatus] = useState<WatchlistStatus>("Watching");
  const [ep, setEp] = useState(0);
  const [score, setScore] = useState(8);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!anime) return;
    const existing = watchlist[anime.id];
    setStatus(existing?.status ?? "Watching");
    setEp(existing?.episodes_watched ?? 0);
    setScore(existing?.user_score ?? 8);
    setSavedToast(false);
  }, [anime]);

  if (!anime) return null;
  const existing = watchlist[anime.id];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    upsertWatchlist(anime, { status, episodes_watched: ep, user_score: score });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#2f2f2f] bg-[#1e1e1e] p-4 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-lg border border-[#333] bg-[#141414] p-1.5 text-[#a1a1aa] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#2c2c2c] pb-4 sm:flex-row">
          {anime.image_url && (
            <img
              src={anime.image_url}
              alt={anime.title}
              className="h-48 w-32 shrink-0 rounded-lg border border-[#333] object-cover"
            />
          )}
          <div className="flex-1 space-y-2 pr-6">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded bg-[#3db4f2] px-2 py-0.5 font-bold text-[#0b1924]">
                {anime.format}
              </span>
              <span className="rounded border border-[#333] bg-[#141414] px-2 py-0.5 text-[#d4d4d8]">
                {anime.season ? `${SEASON_LABELS[anime.season]} ` : ""}
                {anime.season_year}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Verified DB
              </span>
            </div>

            <h2 className="text-xl font-extrabold text-white">{anime.title}</h2>
            {anime.title_english && (
              <p className="text-xs text-[#9e9e9e]">{anime.title_english}</p>
            )}

            {/* Verified MAL & AniList Score Box */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#2d2d2d] bg-[#141414] px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-[#fbbf24]">
                <Star className="h-3.5 w-3.5 fill-[#fbbf24]" />
                MAL: {anime.mal_score?.toFixed(2) ?? "N/A"}
              </span>
              <span className="text-[#444]">|</span>
              <span className="font-bold text-[#3db4f2]">
                AniList: {anime.anilist_score ? `${anime.anilist_score}%` : "N/A"}
              </span>
              <span className="text-[#444]">|</span>
              <span className="text-[#d4d4d8]">
                Studio: <strong className="text-white">{anime.studios.join(", ") || "Unknown"}</strong>
              </span>
              <span className="text-[#444]">|</span>
              <span className="text-[#d4d4d8]">
                Source: <strong className="text-white">{anime.source_type}</strong>
              </span>
            </div>

            {anime.broadcast_day_th && (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-[#3db4f2]">
                <Clock className="h-3.5 w-3.5" />
                ออกอากาศทุกวัน{DAY_LABELS_TH[anime.broadcast_day_th]} เวลา {anime.broadcast_time_th} น. (GMT+7)
              </p>
            )}

            {anime.synopsis && (
              <p className="text-xs leading-relaxed text-[#c4c4cc]">{anime.synopsis}</p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {anime.mal_url && (
                <a
                  href={anime.mal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-[#333] bg-[#141414] px-2.5 py-1 text-[11px] font-semibold text-[#abc4ed] hover:border-[#3db4f2]"
                >
                  MyAnimeList <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {anime.anilist_url && (
                <a
                  href={anime.anilist_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-[#333] bg-[#141414] px-2.5 py-1 text-[11px] font-semibold text-[#3db4f2] hover:border-[#3db4f2]"
                >
                  AniList <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Legal Streaming Platforms */}
        <section className="mt-4 rounded-lg border border-[#3db4f2]/35 bg-[#152028] p-4">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-white">
            <PlayCircle className="h-4 w-4 text-[#3db4f2]" />
            ช่องทางการรับชมถูกลิขสิทธิ์ (Legal Streams)
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                  className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs font-bold transition-colors ${cls}`}
                >
                  <div>
                    <p>{sl.platform_name}</p>
                    <p className="text-[10px] font-normal text-[#d4d4d8]">
                      {sl.audio_sub_lang} • {sl.region}
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </a>
              );
            })}
          </div>
        </section>

        {/* User Watchlist Editor */}
        <section className="mt-4 rounded-lg border border-[#2d2d2d] bg-[#161616] p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <BookmarkCheck className="h-4 w-4 text-[#3db4f2]" />
              My List — จัดการรายการติดตาม
            </h3>
            {savedToast && (
              <span className="text-xs font-bold text-emerald-400">✓ บันทึกแล้ว</span>
            )}
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <label className="text-[11px] text-[#9e9e9e]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as WatchlistStatus)}
                className="mt-1 h-9 w-full rounded border border-[#333] bg-[#121212] px-2.5 text-xs text-white"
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
                ตอนที่ดู (Max {anime.episodes ?? "?"})
              </label>
              <input
                type="number"
                min={0}
                max={anime.episodes ?? 999}
                value={ep}
                onChange={(e) => setEp(Number(e.target.value) || 0)}
                className="mt-1 h-9 w-full rounded border border-[#333] bg-[#121212] px-2.5 text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] text-[#9e9e9e]">คะแนน</label>
              <select
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded border border-[#333] bg-[#121212] px-2 text-xs text-white"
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
                className="h-9 flex-1 rounded bg-[#3db4f2] px-3 text-xs font-bold text-[#0a1924] hover:bg-[#5cc3f7]"
              >
                {existing ? "อัปเดต" : "เพิ่มลง List"}
              </button>
              {existing && (
                <button
                  type="button"
                  onClick={() => removeWatchlist(anime.id)}
                  className="flex h-9 w-9 items-center justify-center rounded border border-[#333] bg-[#1e1e1e] text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
