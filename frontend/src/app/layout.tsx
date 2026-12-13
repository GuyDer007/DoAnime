import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";
import { DoAnimeProvider } from "@/context/DoAnimeContext";
import { TopNavbar } from "@/components/doanime/TopNavbar";
import { SeasonBar } from "@/components/doanime/SeasonBar";
import {
  ADSENSE_CLIENT_ID,
  GOOGLE_SITE_VERIFICATION,
  SITE_URL,
} from "@/lib/monetizationConfig";
import {
  fetchLiveHeadlines,
  fetchVerifiedSeasonLive,
  getCurrentSeasonYear,
  getSyncedHeadlines,
  getSyncedSeason,
  getSyncedUpdatedLabel,
} from "@/lib/doanimeApi";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DoAnime — ตารางอนิเมะรายซีซั่น ตารางฉายประจำสัปดาห์ และข่าวอนิเมะภาษาไทย",
    template: "%s",
  },
  description:
    "รวมตารางอนิเมะรายซีซั่นตั้งแต่ปี 1963 ถึงปัจจุบัน ตารางฉายประจำสัปดาห์เวลาไทย (GMT+7) ช่องทางรับชมถูกลิขสิทธิ์ (Netflix, Disney+, Bilibili, Crunchyroll, Muse, Ani-One) และข่าวอนิเมะแปลไทยอัปเดตทุกวัน",
  keywords: [
    "ตารางอนิเมะ",
    "อนิเมะซีซั่นนี้",
    "ตารางฉายอนิเมะประจำสัปดาห์",
    "ดูอนิเมะถูกลิขสิทธิ์",
    "ข่าวอนิเมะภาษาไทย",
    "DoAnime",
    "อนิเมะซับไทย",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: SITE_URL,
    siteName: "DoAnime",
    title: "DoAnime — ตารางอนิเมะรายซีซั่นและข่าวอนิเมะภาษาไทย",
    description:
      "ตารางอนิเมะรายซีซั่น ตารางออกอากาศประจำสัปดาห์เวลาไทย ช่องทางสตรีมมิงถูกลิขสิทธิ์ และข่าวสารวงการอนิเมะแปลไทยอัปเดตทุกวัน",
  },
  twitter: {
    card: "summary_large_image",
    title: "DoAnime — ตารางอนิเมะรายซีซั่นและข่าวอนิเมะภาษาไทย",
    description:
      "ตารางอนิเมะรายซีซั่น ตารางฉายประจำสัปดาห์เวลาไทย ช่องทางดูถูกลิขสิทธิ์ และข่าวอนิเมะแปลไทย",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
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
      <head>
        <Script
          id="gtm-script"
          strategy="beforeInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NKVX7FDF"
        />
        <Script id="gtm-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
      </head>
      <body className="min-h-screen bg-[#121212] font-sans text-[#e4e4e7]">
        {ADSENSE_CLIENT_ID && (
          <Script
            id="google-adsense-script"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        )}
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
          <footer className="mt-12 border-t border-[#242424] bg-[#141414] py-6 text-center text-xs text-[#71717a]">
            <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-3 px-4 sm:flex-row">
              <p>
                DoAnime — ตารางอนิเมะรายซีซั่นและช่องทางรับชมถูกลิขสิทธิ์ • MyAnimeList • AniList • Kitsu
              </p>
              <nav className="flex flex-wrap items-center justify-center gap-4 text-[#a1a1aa]">
                <Link href="/about" className="hover:text-white">
                  เกี่ยวกับเรา
                </Link>
                <Link href="/privacy" className="hover:text-white">
                  นโยบายความเป็นส่วนตัว
                </Link>
                <Link href="/contact" className="hover:text-white">
                  ติดต่อเรา / ลงโฆษณา
                </Link>
              </nav>
            </div>
          </footer>
        </DoAnimeProvider>
      </body>
    </html>
  );
}
