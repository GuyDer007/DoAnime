import type { Metadata } from "next";
import syncedSnapshot from "@/data/synced-anime.json";
import { AnimeDetailView } from "@/components/doanime/AnimeDetailView";
import { fetchAnimeDetail, getSeedCatalog } from "@/lib/doanimeApi";
import type { AnimeItem } from "@/types/doanime";

interface AnimeDetailPageProps {
  params: { id: string };
}

function findLocalAnimeById(animeId: number): AnimeItem | null {
  const seed = getSeedCatalog().find((a) => a.id === animeId);
  if (seed) return seed;

  const snap = syncedSnapshot as unknown as {
    seasons?: Record<string, AnimeItem[]>;
    schedule?: AnimeItem[];
  };
  for (const list of Object.values(snap.seasons || {})) {
    const hit = (list || []).find((a) => a.id === animeId);
    if (hit) return hit;
  }
  const schedHit = (snap.schedule || []).find((a) => a.id === animeId);
  return schedHit ?? null;
}

export async function generateMetadata({
  params,
}: AnimeDetailPageProps): Promise<Metadata> {
  const animeId = Number(params.id);
  if (!Number.isFinite(animeId) || animeId <= 0) {
    return { title: "ไม่พบอนิเมะ | DoAnime" };
  }

  const local = findLocalAnimeById(animeId);
  if (local) {
    const platforms = (local.streaming_links || [])
      .map((s) => s.platform_name)
      .slice(0, 4)
      .join(", ");
    const descBase =
      local.synopsis?.slice(0, 145) ||
      `ข้อมูลอนิเมะ ${local.title} เรื่องย่อ ตารางออกอากาศ คะแนน และช่องทางรับชมถูกลิขสิทธิ์`;
    const description = platforms ? `${descBase} • ดูถูกลิขสิทธิ์ที่ ${platforms}` : descBase;

    return {
      title: `${local.title} — เรื่องย่อและช่องทางดูถูกลิขสิทธิ์ | DoAnime`,
      description,
      alternates: { canonical: `/anime/${animeId}` },
      openGraph: {
        type: "video.tv_show",
        locale: "th_TH",
        title: `${local.title} | DoAnime`,
        description,
        images: local.image_url ? [{ url: local.image_url, alt: local.title }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title: `${local.title} | DoAnime`,
        description,
        images: local.image_url ? [local.image_url] : undefined,
      },
    };
  }

  return {
    title: `รายละเอียดอนิเมะ #${animeId} | DoAnime`,
    description: "ข้อมูลอนิเมะฉบับเต็ม เรื่องย่อภาษาไทย และช่องทางรับชมถูกลิขสิทธิ์บน DoAnime",
    alternates: { canonical: `/anime/${animeId}` },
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
