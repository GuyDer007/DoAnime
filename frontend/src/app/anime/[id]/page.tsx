import type { Metadata } from "next";
import { AnimeDetailView } from "@/components/doanime/AnimeDetailView";
import { fetchAnimeDetail, getSeedCatalog } from "@/lib/doanimeApi";

interface AnimeDetailPageProps {
  params: { id: string };
}

export async function generateMetadata({
  params,
}: AnimeDetailPageProps): Promise<Metadata> {
  const animeId = Number(params.id);
  if (!Number.isFinite(animeId) || animeId <= 0) {
    return { title: "ไม่พบอนิเมะ | DoAnime" };
  }

  const seed = getSeedCatalog().find((a) => a.id === animeId);
  if (seed) {
    return {
      title: `${seed.title} | DoAnime`,
      description: seed.synopsis?.slice(0, 160) || `ข้อมูลอนิเมะ ${seed.title} บน DoAnime`,
    };
  }

  return {
    title: `รายละเอียดอนิเมะ #${animeId} | DoAnime`,
    description: "ข้อมูลอนิเมะฉบับเต็มจาก MyAnimeList, AniList และ Kitsu บน DoAnime",
  };
}

export default async function AnimeDetailPage({ params }: AnimeDetailPageProps) {
  const animeId = Number(params.id);
  // Fast server check (1.6s max) so navigation never feels stuck; client hydrates instantly from cache or live API
  const initialAnime =
    Number.isFinite(animeId) && animeId > 0
      ? await fetchAnimeDetail(animeId, null, { timeoutMs: 1600, revalidate: 1800 })
      : null;

  return <AnimeDetailView animeId={animeId} initialAnime={initialAnime} />;
}
