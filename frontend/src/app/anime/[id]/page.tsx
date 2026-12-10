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

  const detail = await fetchAnimeDetail(animeId, null, {
    timeoutMs: 2500,
    revalidate: 1800,
  });

  if (!detail) {
    return { title: `Anime #${animeId} | DoAnime` };
  }

  return {
    title: `${detail.title} | DoAnime`,
    description: detail.synopsis?.slice(0, 160) || `ข้อมูลอนิเมะ ${detail.title} บน DoAnime`,
  };
}

export default async function AnimeDetailPage({ params }: AnimeDetailPageProps) {
  const animeId = Number(params.id);
  const initialAnime =
    Number.isFinite(animeId) && animeId > 0
      ? await fetchAnimeDetail(animeId, null, { timeoutMs: 3500, revalidate: 1800 })
      : null;

  return <AnimeDetailView animeId={animeId} initialAnime={initialAnime} />;
}
