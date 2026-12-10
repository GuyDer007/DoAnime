"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import { SEASONS_ORDER } from "@/lib/doanimeApi";
import { SEASON_LABELS_TH } from "@/lib/thaiLabels";
import type { ChartTab, SeasonName } from "@/types/doanime";

const MAX_YEAR = Math.max(2026, new Date().getFullYear());
const YEARS_1963_TO_NOW = Array.from({ length: MAX_YEAR - 1963 + 1 }, (_, i) => MAX_YEAR - i);

const CHART_TABS: { id: ChartTab; label: string }[] = [
  { id: "TV", label: "ทีวี (TV)" },
  { id: "Movies", label: "ภาพยนตร์" },
  { id: "OVAs", label: "OVA / พิเศษ" },
  { id: "All", label: "ทั้งหมด" },
  { id: "Streams", label: "มีสตรีมมิง" },
  { id: "Static", label: "มุมมองนิ่ง" },
];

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
        {/* Left: < Season Dropdown | Year Dropdown (1963 - Present) > */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="ซีซั่นก่อนหน้า"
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
            aria-label="เลือกซีซั่น"
            value={season}
            onChange={(e) => {
              ensureChart();
              setSeasonYear(year, e.target.value as SeasonName);
            }}
            className="h-8 rounded border border-[#303030] bg-[#141414] px-2.5 text-xs font-bold text-white focus:border-[#3db4f2] focus:outline-none"
          >
            {SEASONS_ORDER.map((s) => (
              <option key={s} value={s}>
                {SEASON_LABELS_TH[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="เลือกปี ค.ศ."
            value={year}
            onChange={(e) => {
              ensureChart();
              setSeasonYear(Number(e.target.value), season);
            }}
            className="h-8 rounded border border-[#303030] bg-[#141414] px-2.5 text-xs font-bold text-[#3db4f2] focus:border-[#3db4f2] focus:outline-none"
          >
            {YEARS_1963_TO_NOW.map((y) => (
              <option key={y} value={y}>
                {y === 1963 ? "1963 (ยุคบุกเบิก Tetsuwan Atom)" : y}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="ซีซั่นถัดไป"
            onClick={() => {
              ensureChart();
              stepSeason(1);
            }}
            disabled={year === MAX_YEAR && season === "fall"}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#303030] bg-[#141414] text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {CHART_TABS.map((tab) => {
            const active = view === "chart" && activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  ensureChart();
                  setActiveTab(tab.id);
                }}
                className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#3db4f2] text-[#0a1924]"
                    : "bg-[#141414] text-[#b4b4bc] hover:bg-[#262626] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
