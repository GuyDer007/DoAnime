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
  return {
    title: `${item.title_th || item.title} | DoAnime`,
    description: (item.summary_th || item.summary || "").slice(0, 160),
  };
}

export default function NewsDetailPage({ params }: NewsPageProps) {
  const id = Number(params.id);
  const initialItem = getSyncedHeadlines().find((h) => Number(h.id) === id) ?? null;
  return <NewsArticleView newsId={id} initialItem={initialItem} />;
}
