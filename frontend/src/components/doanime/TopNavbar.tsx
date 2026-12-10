"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  CalendarDays,
  Compass,
  Newspaper,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import type { NavView } from "@/types/doanime";

export function TopNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    view,
    setView,
    searchQuery,
    setSearchQuery,
    syncLiveApi,
    syncing,
    watchlist,
  } = useDoAnime();

  const isHome = pathname === "/";
  const watchlistCount = Object.keys(watchlist).length;

  const navigateToView = (targetView: NavView) => {
    setView(targetView);
    if (!isHome) {
      router.push("/");
    }
  };

  const navItems: {
    id: NavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "browse", label: "Browse", icon: Compass },
    { id: "schedule", label: "Schedule", icon: CalendarDays },
    { id: "headlines", label: "Headlines", icon: Newspaper },
    { id: "mylist", label: `My List (${watchlistCount})`, icon: Bookmark },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#252525] bg-[#141414]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Left: DoAnime Logo + Verified DB Badge + Menu */}
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => navigateToView("chart")}
            className="flex items-center gap-2 focus:outline-none"
          >
            <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Do<span className="text-[#3db4f2]">Anime</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#3db4f2]/40 bg-[#3db4f2]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#3db4f2]">
              <ShieldCheck className="h-3 w-3" />
              Verified DB
            </span>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isHome && view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToView(item.id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#3db4f2]/20 text-[#3db4f2]"
                      : "text-[#c4c4cc] hover:bg-[#1f1f1f] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + Subtle Auto-Sync / Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isHome) {
                  setView("chart");
                  router.push("/");
                }
              }}
              placeholder="ค้นหาชื่ออนิเมะ / สตูดิโอ..."
              className="h-8 w-44 rounded-md border border-[#2a2a2a] bg-[#1c1c1c] pl-8 pr-2.5 text-xs text-white placeholder:text-[#777] focus:border-[#3db4f2] focus:outline-none lg:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => void syncLiveApi()}
            disabled={syncing}
            title="ระบบดึงข้อมูลอัตโนมัติให้แล้ว กดหากต้องการรีเฟรชข้อมูลล่าสุดทันที"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#303030] bg-[#1c1c1c] px-2.5 text-xs font-semibold text-[#d4d4d8] transition-colors hover:border-[#3db4f2] hover:text-[#3db4f2] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#3db4f2] ${syncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">
              {syncing ? "กำลังอัปเดต..." : "อัปเดตล่าสุด"}
            </span>
          </button>
        </div>

        {/* Mobile Nav + Search Row */}
        <div className="flex w-full flex-col gap-2 border-t border-[#222] pt-2 md:hidden">
          <nav className="flex w-full items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => navigateToView("chart")}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                isHome && view === "chart"
                  ? "bg-[#3db4f2]/20 text-[#3db4f2]"
                  : "text-[#bdbdbd]"
              }`}
            >
              Seasonal
            </button>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isHome && view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToView(item.id)}
                  className={`flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    active
                      ? "bg-[#3db4f2]/20 text-[#3db4f2]"
                      : "text-[#bdbdbd]"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="relative sm:hidden">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isHome) {
                  setView("chart");
                  router.push("/");
                }
              }}
              placeholder="ค้นหาชื่ออนิเมะ / สตูดิโอ..."
              className="h-8 w-full rounded-md border border-[#2a2a2a] bg-[#1c1c1c] pl-8 pr-2.5 text-xs text-white placeholder:text-[#777] focus:border-[#3db4f2] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
