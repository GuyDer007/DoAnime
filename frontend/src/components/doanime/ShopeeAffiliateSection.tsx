"use client";

import { BookOpen, ExternalLink, Package, ShoppingBag, Sparkles } from "lucide-react";
import { buildShopeeAffiliateUrl } from "@/lib/monetizationConfig";

interface ShopeeAffiliateSectionProps {
  title: string;
  titleEnglish?: string | null;
  sourceType?: string | null;
}

/**
 * Strips season/part suffixes (e.g. "Season 2", "Part 2", "2nd Season") so Shopee
 * search returns broader, more accurate manga/novel/figure listings for the franchise.
 */
function cleanFranchiseKeyword(raw: string): string {
  return raw
    .replace(/\b(?:season|part|cour)\s*\d+\b/gi, "")
    .replace(/\b\d+(?:st|nd|rd|th)\s+season\b/gi, "")
    .replace(/:\s*(?:the\s+)?final\s+season.*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function ShopeeAffiliateSection({
  title,
  titleEnglish,
  sourceType,
}: ShopeeAffiliateSectionProps) {
  const baseTitle = cleanFranchiseKeyword(titleEnglish || title) || title;
  const isLightNovel = /novel/i.test(sourceType || "");

  const items = [
    {
      id: "book",
      icon: BookOpen,
      label: isLightNovel ? "ไลท์โนเวล / มังงะ" : "หนังสือมังงะ",
      desc: isLightNovel
        ? `ค้นหานิยายและมังงะเรื่อง ${baseTitle}`
        : `ค้นหามังงะและรวมเล่มเรื่อง ${baseTitle}`,
      url: buildShopeeAffiliateUrl(
        `${baseTitle} ${isLightNovel ? "นิยาย" : "มังงะ"}`,
        "book"
      ),
    },
    {
      id: "figure",
      icon: Sparkles,
      label: "ฟิกเกอร์ & โมเดล",
      desc: `ฟิกเกอร์ Nendoroid และโมเดล ${baseTitle}`,
      url: buildShopeeAffiliateUrl(`${baseTitle} ฟิกเกอร์`, "figure"),
    },
    {
      id: "merch",
      icon: Package,
      label: "ของสะสม & เสื้อผ้า",
      desc: `พวงกุญแจ สแตนดี้ โปสเตอร์ และเสื้อ ${baseTitle}`,
      url: buildShopeeAffiliateUrl(`${baseTitle} ของสะสม`, "merch"),
    },
  ];

  return (
    <section className="rounded-xl border border-[#2a2a2a] bg-[#181818] p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-white">
          <ShoppingBag className="h-4 w-4 text-[#EE4D2D]" />
          มังงะ ฟิกเกอร์ และของสะสมที่เกี่ยวข้อง
        </h2>
        <span className="rounded bg-[#EE4D2D] px-2 py-0.5 text-[10px] font-bold text-white">
          Shopee TH
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="flex flex-col justify-between rounded-lg border border-[#2d2d2d] bg-[#141414] p-3.5 transition-colors hover:border-[#EE4D2D]"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Icon className="h-4 w-4 shrink-0 text-[#EE4D2D]" />
                  <span>{item.label}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#a1a1aa]">
                  {item.desc}
                </p>
              </div>
              <span className="mt-3 inline-flex w-fit items-center gap-1 rounded bg-[#EE4D2D] px-2.5 py-1 text-[11px] font-semibold text-white">
                ดูบน Shopee
                <ExternalLink className="h-3 w-3 opacity-90" />
              </span>
            </a>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-[#71717a]">
        * ลิงก์แนะนำสินค้าจาก Shopee Thailand (Affiliate) — เมื่อสั่งซื้อผ่านลิงก์นี้ เว็บไซต์อาจได้รับค่าคอมมิชชันเล็กน้อยโดยไม่มีค่าใช้จ่ายเพิ่มเติมสำหรับคุณ
      </p>
    </section>
  );
}
