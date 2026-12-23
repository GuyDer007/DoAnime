/**
 * Centralized Monetization Configuration (Google AdSense + Shopee Affiliate TH)
 * Set these variables in `frontend/.env.local` or Vercel Environment Variables.
 */

export const ADSENSE_CLIENT_ID = (
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-5789944274683203"
).trim();

export const ADSENSE_SLOTS = {
  homeBanner: (process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME || "").trim(),
  animeDetail: (process.env.NEXT_PUBLIC_ADSENSE_SLOT_ANIME || "").trim(),
  newsArticle: (process.env.NEXT_PUBLIC_ADSENSE_SLOT_NEWS || "").trim(),
};

export const SHOPEE_AFFILIATE_ID = (
  process.env.NEXT_PUBLIC_SHOPEE_AFFILIATE_ID || "15379980508"
).trim();

export const SHOPEE_SUB_ID = (
  process.env.NEXT_PUBLIC_SHOPEE_SUB_ID || "doanime"
).trim();

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://do-anime-tan.vercel.app"
)
  .trim()
  .replace(/\/+$/, "");

export const GOOGLE_SITE_VERIFICATION = (
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || ""
).trim();

export const CONTACT_EMAIL = (
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@doanime.site"
).trim();

/**
 * Builds a Shopee Thailand search link, automatically wrapped with Shopee
 * Universal Affiliate redirect when `NEXT_PUBLIC_SHOPEE_AFFILIATE_ID` is set.
 */
export function buildShopeeAffiliateUrl(keyword: string, subSuffix?: string): string {
  const cleanKw = keyword.replace(/\s+/g, " ").trim();
  const originUrl = `https://shopee.co.th/search?keyword=${encodeURIComponent(cleanKw)}`;

  if (!SHOPEE_AFFILIATE_ID) {
    return originUrl;
  }

  const subId = subSuffix ? `${SHOPEE_SUB_ID}-${subSuffix}` : SHOPEE_SUB_ID;
  const params = new URLSearchParams({
    origin_link: originUrl,
    affiliate_id: SHOPEE_AFFILIATE_ID,
    sub_id: subId,
  });

  return `https://s.shopee.co.th/an_redir?${params.toString()}`;
}
