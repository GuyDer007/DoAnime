import type { Metadata } from "next";
import "./globals.css";
import { DoAnimeProvider } from "@/context/DoAnimeContext";
import { TopNavbar } from "@/components/doanime/TopNavbar";
import { SeasonBar } from "@/components/doanime/SeasonBar";
import {
  fetchLiveHeadlines,
  fetchVerifiedSeasonLive,
  getCurrentSeasonYear,
  getSyncedHeadlines,
  getSyncedSeason,
  getSyncedUpdatedLabel,
} from "@/lib/doanimeApi";

export const metadata: Metadata = {
  title: "DoAnime — ตารางอนิเมะรายซีซั่น",
  description:
    "ตารางออกอากาศอนิเมะรายซีซั่น ตั้งแต่ปี 1963 ถึงปัจจุบัน พร้อมข้อมูลครบถ้วนจาก MyAnimeList, AniList และ Kitsu",
  icons: {
    icon: "/logo.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { year, season } = getCurrentSeasonYear();

  const syncedCurrent = getSyncedSeason(year, season);
  const syncedHeadlines = getSyncedHeadlines();
  const hasSyncedSnapshot = syncedCurrent.length > 0;

  let initialSeasonAnime = syncedCurrent;
  let initialHeadlines = syncedHeadlines;
  let initialSourceLabel = getSyncedUpdatedLabel() || "MyAnimeList • AniList";
  let initialIsLive = hasSyncedSnapshot;

  // Only fetch over network during SSR if daily snapshot does not yet contain this season
  if (!hasSyncedSnapshot) {
    const [seasonResult, liveHeadlines] = await Promise.all([
      fetchVerifiedSeasonLive(year, season, {
        timeoutMs: 2000,
        revalidate: 1800,
      }),
      fetchLiveHeadlines({
        timeoutMs: 1800,
        revalidate: 1800,
      }),
    ]);
    initialSeasonAnime = seasonResult.items;
    initialHeadlines = liveHeadlines;
    initialSourceLabel = seasonResult.sourceLabel;
    initialIsLive = seasonResult.isLive;
  }

  return (
    <html lang="th" className="dark">
      <body className="min-h-screen bg-[#121212] font-sans text-[#e4e4e7]">
        <DoAnimeProvider
          initialYear={year}
          initialSeason={season}
          initialSeasonAnime={initialSeasonAnime}
          initialHeadlines={initialHeadlines}
          initialSourceLabel={initialSourceLabel}
          initialIsLive={initialIsLive}
        >
          <TopNavbar />
          <SeasonBar />
          <main className="mx-auto max-w-[1360px] px-3 py-5 sm:px-5">
            {children}
          </main>
          <footer className="mt-12 border-t border-[#242424] bg-[#141414] py-4 text-center text-xs text-[#71717a]">
            DoAnime • MyAnimeList • AniList • Kitsu
          </footer>
        </DoAnimeProvider>
      </body>
    </html>
  );
}
