"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import { SEASON_LABELS, SEASONS_ORDER } from "@/lib/doanimeApi";
import type { ChartTab, SeasonName } from "@/types/doanime";

const YEARS_1963_TO_2026 = Array.from({ length: 2026 - 1963 + 1 }, (_, i) => 2026 - i);
const CHART_TABS: ChartTab[] = ["TV", "Movies", "OVAs", "All", "Streams", "Static"];

export function SeasonBar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    year,
    season,
    setSeasonYear,
    stepSeason,
    activeTab,
    setActiveTab,
    view,
    setView,
  } = useDoAnime();

  // Hide the seasonal toolbar on dedicated anime detail pages for a clean cinematic header
  if (pathname?.startsWith("/anime/")) {
    return null;
  }

  const ensureChart = () => {
    if (view !== "chart") setView("chart");
    if (pathname !== "/") router.push("/");
  };

  return (
    <div className="border-b border-[#292929] bg-[#1c1c1c]">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-2.5 px-3 py-2.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: < Season Dropdown | Year Dropdown (1963 - 2026) > */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Previous Season"
            onClick={() => {
              ensureChart();
              stepSeason(-1);
            }}
            disabled={year === 1963 && season === "winter"}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#303030] bg-[#141414] text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            aria-label="Select Season"
            value={season}
            onChange={(e) => {
              ensureChart();
              setSeasonYear(year, e.target.value as SeasonName);
            }}
            className="h-8 rounded border border-[#303030] bg-[#141414] px-2.5 text-xs font-bold text-white focus:border-[#3db4f2] focus:outline-none"
          >
            {SEASONS_ORDER.map((s) => (
              <option key={s} value={s}>
                {SEASON_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Select Year (1963 to Present)"
            value={year}
            onChange={(e) => {
              ensureChart();
              setSeasonYear(Number(e.target.value), season);
            }}
            className="h-8 rounded border border-[#303030] bg-[#141414] px-2.5 text-xs font-bold text-[#3db4f2] focus:border-[#3db4f2] focus:outline-none"
          >
            {YEARS_1963_TO_2026.map((y) => (
              <option key={y} value={y}>
                {y === 1963 ? "1963 (Tetsuwan Atom Era)" : y}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Next Season"
            onClick={() => {
              ensureChart();
              stepSeason(1);
            }}
            disabled={year === 2026 && season === "fall"}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#303030] bg-[#141414] text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="ml-1 hidden text-xs font-semibold text-[#9e9e9e] sm:inline">
            {SEASON_LABELS[season]} {year} Anime
          </span>
        </div>

        {/* Right: Filter Tabs (TV, Movies, OVAs, All, Streams, Static) */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {CHART_TABS.map((tab) => {
            const active = view === "chart" && activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  ensureChart();
                  setActiveTab(tab);
                }}
                className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#3db4f2] text-[#0a1924]"
                    : "bg-[#141414] text-[#b4b4bc] hover:bg-[#262626] hover:text-white"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
