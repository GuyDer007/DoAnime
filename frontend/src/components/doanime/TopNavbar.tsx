"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  CalendarDays,
  Compass,
  Newspaper,
  RefreshCw,
  Search,
} from "lucide-react";
import { DoAnimeLogo } from "@/components/doanime/DoAnimeLogo";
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
      router.push(targetView === "chart" ? "/" : `/?view=${targetView}`);
    }
  };

  const navItems: {
    id: NavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "browse", label: "ยุคสมัย", icon: Compass },
    { id: "schedule", label: "ตารางฉาย", icon: CalendarDays },
    { id: "headlines", label: "ข่าวสาร", icon: Newspaper },
    { id: "mylist", label: `รายการของฉัน (${watchlistCount})`, icon: Bookmark },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#262626] bg-[#141414]">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Left: Clean Flat Logo + Menu */}
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => navigateToView("chart")}
            className="flex items-center focus:outline-none"
          >
            <DoAnimeLogo size={28} />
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
                      ? "bg-[#262626] text-white"
                      : "text-[#a1a1aa] hover:bg-[#1e1e1e] hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + Subtle Refresh Icon */}
        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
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
              placeholder="ค้นหาอนิเมะ..."
              className="h-8 w-44 rounded-md border border-[#2c2c2c] bg-[#1a1a1a] pl-8 pr-2.5 text-xs text-white placeholder:text-[#71717a] focus:border-[#52525b] focus:outline-none lg:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => void syncLiveApi()}
            disabled={syncing}
            aria-label="รีเฟรช"
            title="รีเฟรชข้อมูล"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#2c2c2c] bg-[#1a1a1a] text-[#a1a1aa] transition-colors hover:bg-[#242424] hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Mobile Nav + Search Row */}
        <div className="flex w-full flex-col gap-2 border-t border-[#222222] pt-2 md:hidden">
          <nav className="flex w-full items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => navigateToView("chart")}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                isHome && view === "chart"
                  ? "bg-[#262626] text-white"
                  : "text-[#a1a1aa]"
              }`}
            >
              ซีซั่น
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
                    active ? "bg-[#262626] text-white" : "text-[#a1a1aa]"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="relative sm:hidden">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]" />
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
              placeholder="ค้นหาอนิเมะ..."
              className="h-8 w-full rounded-md border border-[#2c2c2c] bg-[#1a1a1a] pl-8 pr-2.5 text-xs text-white placeholder:text-[#71717a] focus:border-[#52525b] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
