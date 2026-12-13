"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Languages,
  Newspaper,
} from "lucide-react";
import { useDoAnime } from "@/context/DoAnimeContext";
import { AdSenseUnit } from "@/components/doanime/AdSenseUnit";
import { resolveDisplayImage } from "@/lib/imageHelper";
import { ADSENSE_SLOTS } from "@/lib/monetizationConfig";
import { hasThaiCharacters } from "@/lib/thaiLabels";
import type { HeadlineItem } from "@/types/doanime";

interface NewsArticleViewProps {
  newsId: number;
  initialItem?: HeadlineItem | null;
}

function formatThaiDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function splitParagraphs(text?: string | null): string[] {
  if (!text) return [];
  return text
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function NewsArticleView({ newsId, initialItem }: NewsArticleViewProps) {
  const router = useRouter();
  const { headlines, canGoBack } = useDoAnime();

  const matched =
    initialItem ?? headlines.find((h) => Number(h.id) === newsId) ?? null;

  const [titleEn, setTitleEn] = useState<string>(matched?.title ?? "");
  const [titleTh, setTitleTh] = useState<string>(matched?.title_th ?? matched?.title ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(matched?.image_url ?? null);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const [paragraphsEn, setParagraphsEn] = useState<string[]>(() =>
    splitParagraphs(matched?.content || matched?.summary)
  );
  const [paragraphsTh, setParagraphsTh] = useState<string[]>(() =>
    splitParagraphs(matched?.content_th || matched?.summary_th)
  );
  const [loadingBody, setLoadingBody] = useState<boolean>(
    Boolean(matched && !matched.content_th)
  );
  const [showOriginalEn, setShowOriginalEn] = useState<boolean>(false);

  const fetchedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!matched) return;
    setTitleEn(matched.title);
    setTitleTh(matched.title_th || matched.title);
    setImageUrl(matched.image_url);

    const existingTh = splitParagraphs(matched.content_th);
    const existingEn = splitParagraphs(matched.content || matched.summary);
    const hasRealThai =
      existingTh.length > 0 &&
      hasThaiCharacters(matched.content_th) &&
      hasThaiCharacters(matched.title_th);
    if (hasRealThai) {
      setParagraphsTh(existingTh);
      setParagraphsEn(existingEn);
      setLoadingBody(false);
      return;
    }

    if (fetchedRef.current) return;
    fetchedRef.current = true;

    let cancelled = false;
    setLoadingBody(true);

    void fetch("/api/news/article", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: matched.source_url || "",
        title: matched.title,
        summary: matched.summary || "",
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.title_th) setTitleTh(data.title_th);
        if (data.image_url && !matched.image_url) setImageUrl(data.image_url);
        if (Array.isArray(data.paragraphs) && data.paragraphs.length > 0) {
          setParagraphsEn(data.paragraphs);
        }
        if (Array.isArray(data.paragraphs_th) && data.paragraphs_th.length > 0) {
          setParagraphsTh(data.paragraphs_th);
        }
      })
      .catch(() => {
        // Keep fallback summary
      })
      .finally(() => {
        if (!cancelled) setLoadingBody(false);
      });

    return () => {
      cancelled = true;
    };
  }, [matched]);

  const handleGoBack = () => {
    if (canGoBack && typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/?view=headlines");
  };

  if (!matched) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#2a2a2a] bg-[#181818] p-10 text-center">
        <Newspaper className="mx-auto h-10 w-10 text-[#52525b]" />
        <h1 className="mt-3 text-lg font-bold text-white">ไม่พบข่าวสารนี้</h1>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#3db4f2] px-4 py-2 text-xs font-bold text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            ย้อนกลับ
          </button>
          <Link
            href="/?view=headlines"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#303030] bg-[#1e1e1e] px-4 py-2 text-xs font-semibold text-white"
          >
            ดูข่าวทั้งหมด
          </Link>
        </div>
      </div>
    );
  }

  const displayedTitle = showOriginalEn ? titleEn : titleTh || titleEn;
  const displayedParagraphs =
    showOriginalEn || paragraphsTh.length === 0 ? paragraphsEn : paragraphsTh;
  const canToggleLang =
    !hasThaiCharacters(titleEn) && hasThaiCharacters(titleTh);
  const otherNews = headlines.filter((h) => Number(h.id) !== newsId).slice(0, 6);

  const resolvedImage = resolveDisplayImage(imageUrl);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#303030] bg-[#1c1c1c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#262626]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            ย้อนกลับ
          </button>
          <Link
            href="/?view=headlines"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2a2a] bg-[#161616] px-3 py-1.5 text-xs font-semibold text-[#a1a1aa] hover:bg-[#222222] hover:text-white"
          >
            ข่าวทั้งหมด
          </Link>
        </div>

        {canToggleLang && (
          <button
            type="button"
            onClick={() => setShowOriginalEn((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2e2e2e] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#d4d4d8] hover:bg-[#242424] hover:text-white"
          >
            <Languages className="h-3.5 w-3.5" />
            {showOriginalEn ? "อ่านฉบับแปลไทย" : "ดูต้นฉบับ EN"}
          </button>
        )}
      </div>

      {/* Article Container */}
      <article className="overflow-hidden rounded-xl border border-[#2a2a2a] bg-[#181818]">
        {resolvedImage && !imgFailed && (
          <div className="max-h-[420px] w-full overflow-hidden border-b border-[#262626] bg-[#121212]">
            <img
              src={resolvedImage}
              alt={displayedTitle}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full max-h-[420px] w-full object-cover"
            />
          </div>
        )}

        <div className="space-y-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8e8e96]">
            <span className="rounded bg-[#262626] px-2.5 py-0.5 font-semibold text-[#e4e4e7]">
              {matched.category}
            </span>
            <span>{matched.source_name}</span>
            {matched.published_at && (
              <span className="inline-flex items-center gap-1">
                • <Calendar className="h-3 w-3" />
                {formatThaiDate(matched.published_at)}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold leading-snug text-white sm:text-2xl">
              {displayedTitle}
            </h1>
            {!showOriginalEn && titleEn && titleEn !== displayedTitle && (
              <p className="text-xs text-[#8e8e96]">{titleEn}</p>
            )}
          </div>

          <div className="border-t border-[#262626] pt-5">
            {loadingBody ? (
              <div aria-busy="true" className="space-y-3 animate-pulse">
                <div className="h-4 w-full rounded bg-[#242428]" />
                <div className="h-4 w-11/12 rounded bg-[#242428]" />
                <div className="h-4 w-4/5 rounded bg-[#242428]" />
                <div className="h-4 w-full rounded bg-[#242428]" />
                <div className="h-4 w-3/4 rounded bg-[#242428]" />
              </div>
            ) : displayedParagraphs.length > 0 ? (
              <div className="space-y-4 text-sm leading-8 text-[#d4d4dc]">
                {displayedParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            ) : (
              <p className="text-sm leading-7 text-[#a1a1aa]">
                {matched.summary_th || matched.summary || "ไม่มีเนื้อหาเพิ่มเติม"}
              </p>
            )}
          </div>

          {/* Subtle Source Attribution at Bottom */}
          {matched.source_url && (
            <div className="border-t border-[#262626] pt-4 text-xs text-[#71717a]">
              <a
                href={matched.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#a1a1aa]"
              >
                ที่มา: {matched.source_name} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </article>

      {/* Optional Responsive Google AdSense Unit (renders only when configured) */}
      <AdSenseUnit slot={ADSENSE_SLOTS.newsArticle} format="auto" />

      {/* Related / Other Latest News */}
      {otherNews.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-white">ข่าวอื่นๆ ที่น่าสนใจ</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {otherNews.map((item) => (
              <Link
                key={`${item.id}-${item.title}`}
                href={`/news/${item.id}`}
                className="flex flex-col rounded-lg border border-[#2a2a2a] bg-[#181818] p-3.5 transition-colors hover:border-[#444444]"
              >
                <span className="text-[10px] text-[#8e8e96]">{item.source_name}</span>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-white">
                  {item.title_th || item.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
