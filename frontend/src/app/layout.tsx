import type { Metadata } from "next";
import "./globals.css";
import { DoAnimeProvider } from "@/context/DoAnimeContext";
import { TopNavbar } from "@/components/doanime/TopNavbar";
import { SeasonBar } from "@/components/doanime/SeasonBar";
import {
  fetchLiveHeadlines,
  fetchVerifiedSeasonLive,
  getCurrentSeasonYear,
} from "@/lib/doanimeApi";

export const metadata: Metadata = {
  title: "DoAnime — ตารางออกอากาศอนิเมะรายซีซั่น (1963 – ปัจจุบัน) | Verified DB",
  description:
    "เว็บแอปพลิเคชันตารางออกอากาศอนิเมะรายซีซั่น เชื่อมต่อฐานข้อมูลรับรองจาก MyAnimeList (Jikan v4), AniList GraphQL และ Kitsu ตั้งแต่ปี 1963 ถึงปัจจุบัน",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { year, season } = getCurrentSeasonYear();

  const [seasonResult, initialHeadlines] = await Promise.all([
    fetchVerifiedSeasonLive(year, season, {
      timeoutMs: 2200,
      revalidate: 1800,
    }),
    fetchLiveHeadlines({
      timeoutMs: 1800,
      revalidate: 1800,
    }),
  ]);

  return (
    <html lang="th" className="dark">
      <body className="min-h-screen bg-[#121212] font-sans text-[#e4e4e7]">
        <DoAnimeProvider
          initialYear={year}
          initialSeason={season}
          initialSeasonAnime={seasonResult.items}
          initialHeadlines={initialHeadlines}
          initialSourceLabel={seasonResult.sourceLabel}
          initialIsLive={seasonResult.isLive}
        >
          <TopNavbar />
          <SeasonBar />
          <main className="mx-auto max-w-[1360px] px-3 py-5 sm:px-5">
            {children}
          </main>
          <footer className="mt-12 border-t border-[#242424] bg-[#141414] py-5 text-center text-xs text-[#7c7c85]">
            DoAnime • ตารางออกอากาศอนิเมะรายซีซั่น (1963 – ปัจจุบัน) • ข้อมูลจาก MyAnimeList, AniList และ Kitsu
          </footer>
        </DoAnimeProvider>
      </body>
    </html>
  );
}
