import type { Metadata } from "next";
import { NewsArticleView } from "@/components/doanime/NewsArticleView";
import { getSyncedHeadlines } from "@/lib/doanimeApi";

interface NewsPageProps {
  params: { id: string };
}

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const id = Number(params.id);
  const item = getSyncedHeadlines().find((h) => Number(h.id) === id);
  if (!item) return { title: "ข่าวสารอนิเมะ | DoAnime" };

  const title = item.title_th || item.title;
  const description = (item.summary_th || item.summary || `อ่านข่าวอนิเมะภาษาไทย: ${title}`).slice(
    0,
    160
  );

  return {
    title: `${title} | DoAnime`,
    description,
    alternates: { canonical: `/news/${id}` },
    openGraph: {
      type: "article",
      locale: "th_TH",
      title,
      description,
      publishedTime: item.published_at || undefined,
      images: item.image_url ? [{ url: item.image_url, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: item.image_url ? [item.image_url] : undefined,
    },
  };
}

export default function NewsDetailPage({ params }: NewsPageProps) {
  const id = Number(params.id);
  const initialItem = getSyncedHeadlines().find((h) => Number(h.id) === id) ?? null;
  return <NewsArticleView newsId={id} initialItem={initialItem} />;
}
