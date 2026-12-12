"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import { STREAMING_PLATFORMS } from "@/lib/doanimeApi";
import type { AnimeItem } from "@/types/doanime";

export type TriState = "neutral" | "include" | "exclude";
export type FormatFilter = "All" | "TV" | "ONA" | "OVA" | "Movie" | "Special";
export type SortOption = "popularity" | "score" | "title" | "episodes" | "airing";

export interface AnimeFilterState {
  format: FormatFilter;
  sortBy: SortOption;
  tagStates: Record<string, TriState>;
  onlyThaiAvailable: boolean;
  platform: string;
}

export const FORMAT_OPTIONS: { id: FormatFilter; label: string }[] = [
  { id: "All", label: "ทั้งหมด" },
  { id: "TV", label: "TV" },
  { id: "ONA", label: "ONA" },
  { id: "OVA", label: "OVA" },
  { id: "Movie", label: "Movie" },
  { id: "Special", label: "Special" },
];

export const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: "popularity", label: "ความนิยม (มาก → น้อย)" },
  { id: "score", label: "คะแนนสูงสุด" },
  { id: "title", label: "ชื่อเรื่อง (A → Z)" },
  { id: "episodes", label: "จำนวนตอน (มาก → น้อย)" },
  { id: "airing", label: "ใกล้ฉายตอนถัดไป" },
];

interface FilterItem {
  key: string;
  label: string;
}

const GENRES: FilterItem[] = [
  { key: "action", label: "Action" },
  { key: "adventure", label: "Adventure" },
  { key: "avant garde", label: "Avant Garde" },
  { key: "award winning", label: "Award Winning" },
  { key: "boys love", label: "Boys Love" },
  { key: "comedy", label: "Comedy" },
  { key: "drama", label: "Drama" },
  { key: "fantasy", label: "Fantasy" },
  { key: "girls love", label: "Girls Love" },
  { key: "gourmet", label: "Gourmet" },
  { key: "horror", label: "Horror" },
  { key: "mystery", label: "Mystery" },
  { key: "romance", label: "Romance" },
  { key: "sci-fi", label: "Sci-Fi" },
  { key: "slice of life", label: "Slice of Life" },
  { key: "sports", label: "Sports" },
  { key: "supernatural", label: "Supernatural" },
  { key: "suspense", label: "Suspense" },
];

const EXPLICIT_GENRES: FilterItem[] = [
  { key: "ecchi", label: "Ecchi" },
  { key: "erotica", label: "Erotica" },
  { key: "hentai", label: "Hentai" },
];

const THEMES: FilterItem[] = [
  { key: "adult cast", label: "Adult Cast" },
  { key: "anthropomorphic", label: "Anthropomorphic" },
  { key: "cgdct", label: "CGDCT" },
  { key: "childcare", label: "Childcare" },
  { key: "combat sports", label: "Combat Sports" },
  { key: "crossdressing", label: "Crossdressing" },
  { key: "delinquents", label: "Delinquents" },
  { key: "detective", label: "Detective" },
  { key: "educational", label: "Educational" },
  { key: "gag humor", label: "Gag Humor" },
  { key: "gore", label: "Gore" },
  { key: "harem", label: "Harem" },
  { key: "high stakes game", label: "High Stakes Game" },
  { key: "historical", label: "Historical" },
  { key: "idols (female)", label: "Idols (Female)" },
  { key: "idols (male)", label: "Idols (Male)" },
  { key: "isekai", label: "Isekai" },
  { key: "iyashikei", label: "Iyashikei" },
  { key: "love polygon", label: "Love Polygon" },
  { key: "love status quo", label: "Love Status Quo" },
  { key: "magical sex shift", label: "Magical Sex Shift" },
  { key: "mahou shoujo", label: "Mahou Shoujo" },
  { key: "martial arts", label: "Martial Arts" },
  { key: "mecha", label: "Mecha" },
  { key: "medical", label: "Medical" },
  { key: "military", label: "Military" },
  { key: "music", label: "Music" },
  { key: "mythology", label: "Mythology" },
  { key: "organized crime", label: "Organized Crime" },
  { key: "otaku culture", label: "Otaku Culture" },
  { key: "parody", label: "Parody" },
  { key: "performing arts", label: "Performing Arts" },
  { key: "pets", label: "Pets" },
  { key: "psychological", label: "Psychological" },
  { key: "racing", label: "Racing" },
  { key: "reincarnation", label: "Reincarnation" },
  { key: "reverse harem", label: "Reverse Harem" },
  { key: "samurai", label: "Samurai" },
  { key: "school", label: "School" },
  { key: "showbiz", label: "Showbiz" },
  { key: "space", label: "Space" },
  { key: "strategy game", label: "Strategy Game" },
  { key: "super power", label: "Super Power" },
  { key: "survival", label: "Survival" },
  { key: "team sports", label: "Team Sports" },
  { key: "time travel", label: "Time Travel" },
  { key: "urban fantasy", label: "Urban Fantasy" },
  { key: "vampire", label: "Vampire" },
  { key: "video game", label: "Video Game" },
  { key: "villainess", label: "Villainess" },
  { key: "visual arts", label: "Visual Arts" },
  { key: "workplace", label: "Workplace" },
];

const DEMOGRAPHICS: FilterItem[] = [
  { key: "josei", label: "Josei" },
  { key: "kids", label: "Kids" },
  { key: "seinen", label: "Seinen" },
  { key: "shoujo", label: "Shoujo" },
  { key: "shounen", label: "Shounen" },
];

export function createDefaultFilterState(): AnimeFilterState {
  return {
    format: "All",
    sortBy: "popularity",
    tagStates: {
      kids: "exclude",
      erotica: "exclude",
      hentai: "exclude",
    },
    onlyThaiAvailable: false,
    platform: "All",
  };
}

function cycleTriState(current?: TriState): TriState {
  if (!current || current === "neutral") return "include";
  if (current === "include") return "exclude";
  return "neutral";
}

function getAnimeTagSet(anime: AnimeItem): Set<string> {
  const set = new Set<string>();
  for (const g of anime.genres || []) set.add(g.trim().toLowerCase());
  for (const t of anime.themes || []) set.add(t.trim().toLowerCase());
  for (const d of anime.demographics || []) set.add(d.trim().toLowerCase());
  for (const td of anime.tags_detailed || []) {
    if (td?.name) set.add(td.name.trim().toLowerCase());
  }

  // Normalize common AniList <-> MAL aliases so filters match reliably across both sources
  if (set.has("thriller")) set.add("suspense");
  if (set.has("super power") || set.has("superhero")) set.add("super power");
  if (set.has("female idols")) set.add("idols (female)");
  if (set.has("male idols")) set.add("idols (male)");
  if (set.has("cute girls doing cute things")) set.add("cgdct");
  if (set.has("gender bending")) set.add("magical sex shift");
  if (set.has("food") || set.has("cooking")) set.add("gourmet");
  if (set.has("yakuza") || set.has("mafia") || set.has("crime")) set.add("organized crime");
  if (set.has("drawing") || set.has("art") || set.has("painting")) set.add("visual arts");

  const r = (anime.rating || "").toUpperCase();
  if (r.startsWith("PG - CHILDREN") || r.startsWith("G - ALL AGES")) {
    if (set.has("kids") || set.has("educational")) set.add("kids");
  }
  if (r.startsWith("RX")) {
    set.add("hentai");
    set.add("erotica");
  }

  return set;
}

export function applyAnimeFiltersAndSort(
  items: AnimeItem[],
  state: AnimeFilterState
): AnimeItem[] {
  const included: string[] = [];
  const excluded: string[] = [];

  for (const [k, v] of Object.entries(state.tagStates)) {
    if (v === "include") included.push(k.toLowerCase());
    else if (v === "exclude") excluded.push(k.toLowerCase());
  }

  let list = items;

  if (state.format !== "All") {
    list = list.filter((a) => a.format === state.format);
  }

  if (state.onlyThaiAvailable) {
    list = list.filter((a) =>
      a.streaming_links.some(
        (sl) => sl.region === "TH" || sl.audio_sub_lang.includes("ไทย")
      )
    );
  }

  if (state.platform !== "All") {
    const pLow = state.platform.toLowerCase();
    list = list.filter((a) =>
      a.streaming_links.some((sl) => sl.platform_name.toLowerCase() === pLow)
    );
  }

  if (included.length > 0 || excluded.length > 0) {
    list = list.filter((anime) => {
      const tags = getAnimeTagSet(anime);
      for (const inc of included) {
        if (!tags.has(inc)) return false;
      }
      for (const exc of excluded) {
        if (tags.has(exc)) return false;
      }
      return true;
    });
  }

  const sorted = [...list];
  if (state.sortBy === "score") {
    sorted.sort(
      (a, b) =>
        (b.verified_score ?? b.mal_score ?? (b.anilist_score ? b.anilist_score / 10 : 0)) -
          (a.verified_score ?? a.mal_score ?? (a.anilist_score ? a.anilist_score / 10 : 0)) ||
        (b.members || 0) - (a.members || 0)
    );
  } else if (state.sortBy === "title") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (state.sortBy === "episodes") {
    sorted.sort((a, b) => (b.episodes || 0) - (a.episodes || 0));
  } else if (state.sortBy === "airing") {
    sorted.sort((a, b) => {
      const tA = a.next_airing_at ? Date.parse(a.next_airing_at) : Number.MAX_SAFE_INTEGER;
      const tB = b.next_airing_at ? Date.parse(b.next_airing_at) : Number.MAX_SAFE_INTEGER;
      if (tA !== tB) return tA - tB;
      return (b.members || 0) - (a.members || 0);
    });
  } else {
    sorted.sort((a, b) => (b.members || 0) - (a.members || 0));
  }

  return sorted;
}

function TriCheckbox({
  state,
  label,
  onClick,
}: {
  state: TriState;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 py-0.5 text-left text-xs text-[#d4d4d8] transition-colors hover:text-white"
    >
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border text-[11px] font-bold ${
          state === "include"
            ? "border-[#22c55e] bg-[#161616] text-[#22c55e]"
            : state === "exclude"
            ? "border-[#ef4444] bg-[#161616] text-[#ef4444]"
            : "border-[#52525b] bg-[#161616]"
        }`}
      >
        {state === "include" && <Check className="h-3 w-3 stroke-[3]" />}
        {state === "exclude" && <X className="h-3 w-3 stroke-[3]" />}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

interface AnimeFilterPanelProps {
  state: AnimeFilterState;
  onChange: (next: AnimeFilterState) => void;
}

export function AnimeFilterPanel({ state, onChange }: AnimeFilterPanelProps) {
  const [open, setOpen] = useState<boolean>(false);

  const setTag = (key: string, nextVal: TriState) => {
    const nextTags = { ...state.tagStates };
    if (nextVal === "neutral") delete nextTags[key];
    else nextTags[key] = nextVal;
    onChange({ ...state, tagStates: nextTags });
  };

  const toggleTag = (key: string) => {
    setTag(key, cycleTriState(state.tagStates[key]));
  };

  // Sync quick R18+ toggle with erotica + hentai
  const r18State: TriState =
    state.tagStates.hentai === "include" || state.tagStates.erotica === "include"
      ? "include"
      : state.tagStates.hentai === "exclude" || state.tagStates.erotica === "exclude"
      ? "exclude"
      : "neutral";

  const toggleR18 = () => {
    const nextVal = cycleTriState(r18State);
    const nextTags = { ...state.tagStates };
    if (nextVal === "neutral") {
      delete nextTags.hentai;
      delete nextTags.erotica;
    } else {
      nextTags.hentai = nextVal;
      nextTags.erotica = nextVal;
    }
    onChange({ ...state, tagStates: nextTags });
  };

  const kidsState: TriState = state.tagStates.kids ?? "neutral";

  const clearAll = () => {
    onChange({
      ...state,
      format: "All",
      tagStates: {},
      onlyThaiAvailable: false,
      platform: "All",
    });
  };

  const activeFilterCount =
    Object.values(state.tagStates).filter((v) => v !== "neutral").length +
    (state.format !== "All" ? 1 : 0) +
    (state.onlyThaiAvailable ? 1 : 0) +
    (state.platform !== "All" ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#161616]">
      {/* Top Bar: Format Pills (Left) + Sort, Filter Toggle & Quick Toggles (Right) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        {/* Format Buttons */}
        <div className="flex flex-wrap items-center gap-1">
          {FORMAT_OPTIONS.map((opt) => {
            const active = state.format === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...state, format: opt.id })}
                className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#303030] text-white"
                    : "bg-[#1e1e1e] text-[#a1a1aa] hover:bg-[#262626] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Sort + Filter + Quick Checkboxes */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[#a1a1aa]">
            <span>จัดเรียง</span>
            <select
              aria-label="จัดเรียงอนิเมะ"
              value={state.sortBy}
              onChange={(e) =>
                onChange({ ...state, sortBy: e.target.value as SortOption })
              }
              className="h-7 rounded border border-[#2e2e2e] bg-[#1e1e1e] px-2 text-xs font-semibold text-white focus:border-[#52525b] focus:outline-none"
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors ${
              open
                ? "border-[#52525b] bg-[#262626] text-white"
                : "border-[#2e2e2e] bg-[#1e1e1e] text-[#d4d4d8] hover:bg-[#262626] hover:text-white"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>ตัวกรอง</span>
            {activeFilterCount > 0 && (
              <span className="rounded bg-[#303030] px-1.5 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <div className="flex flex-wrap items-center gap-3 border-l border-[#2a2a2a] pl-3">
            <TriCheckbox
              state={kidsState}
              label="Kids"
              onClick={() => toggleTag("kids")}
            />
            <TriCheckbox
              state={r18State}
              label="R18+"
              onClick={toggleR18}
            />
            <button
              type="button"
              onClick={() =>
                onChange({ ...state, onlyThaiAvailable: !state.onlyThaiAvailable })
              }
              className="flex items-center gap-2 text-xs text-[#d4d4d8] hover:text-white"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                  state.onlyThaiAvailable
                    ? "border-[#22c55e] bg-[#161616] text-[#22c55e]"
                    : "border-[#52525b] bg-[#161616]"
                }`}
              >
                {state.onlyThaiAvailable && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span>ดูในไทยได้</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Full Filter Matrix */}
      {open && (
        <div className="space-y-5 border-t border-[#262626] bg-[#1e1e1e] px-4 py-4">
          {/* Instructions + Clear All + Close */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#d4d4d8]">
              <span className="inline-flex items-center gap-1">
                คลิก 1 ครั้งเพื่อเลือก
                <Check className="h-3.5 w-3.5 text-[#22c55e]" />
                และคลิก 2 ครั้งเพื่อไม่เอา
                <X className="h-3.5 w-3.5 text-[#ef4444]" />
              </span>
              <button
                type="button"
                onClick={clearAll}
                className="font-semibold text-[#3db4f2] hover:underline"
              >
                ล้างทั้งหมด
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิดตัวกรอง"
              className="rounded p-1 text-[#a1a1aa] hover:bg-[#2a2a2a] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 1. Genres */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#a1a1aa]">แนวเรื่อง (Genres)</h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {GENRES.map((g) => (
                <TriCheckbox
                  key={g.key}
                  state={state.tagStates[g.key] ?? "neutral"}
                  label={g.label}
                  onClick={() => toggleTag(g.key)}
                />
              ))}
            </div>
          </div>

          {/* 2. Explicit Genres */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#a1a1aa]">แนวเฉพาะทาง (Explicit Genres)</h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {EXPLICIT_GENRES.map((g) => (
                <TriCheckbox
                  key={g.key}
                  state={state.tagStates[g.key] ?? "neutral"}
                  label={g.label}
                  onClick={() => toggleTag(g.key)}
                />
              ))}
            </div>
          </div>

          {/* 3. Themes */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#a1a1aa]">ธีม (Themes)</h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {THEMES.map((t) => (
                <TriCheckbox
                  key={t.key}
                  state={state.tagStates[t.key] ?? "neutral"}
                  label={t.label}
                  onClick={() => toggleTag(t.key)}
                />
              ))}
            </div>
          </div>

          {/* 4. Demographics */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#a1a1aa]">กลุ่มเป้าหมาย (Demographics)</h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {DEMOGRAPHICS.map((d) => (
                <TriCheckbox
                  key={d.key}
                  state={state.tagStates[d.key] ?? "neutral"}
                  label={d.label}
                  onClick={() => toggleTag(d.key)}
                />
              ))}
            </div>
          </div>

          {/* 5. Streaming Platforms */}
          <div className="border-t border-[#2a2a2a] pt-3">
            <h3 className="mb-2 text-xs font-bold text-[#a1a1aa]">แพลตฟอร์มสตรีมมิง</h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChange({ ...state, platform: "All" })}
                className={`rounded border px-2.5 py-1 text-xs font-semibold ${
                  state.platform === "All"
                    ? "border-[#3db4f2] bg-[#3db4f2] text-[#111111]"
                    : "border-[#303030] bg-[#161616] text-[#a1a1aa] hover:text-white"
                }`}
              >
                ทั้งหมด
              </button>
              {STREAMING_PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChange({ ...state, platform: p })}
                  className={`rounded border px-2.5 py-1 text-xs font-semibold ${
                    state.platform === p
                      ? "border-[#3db4f2] bg-[#3db4f2] text-[#111111]"
                      : "border-[#303030] bg-[#161616] text-[#a1a1aa] hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
