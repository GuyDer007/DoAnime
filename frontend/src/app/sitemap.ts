import type { MetadataRoute } from "next";
import syncedSnapshot from "@/data/synced-anime.json";
import { SITE_URL } from "@/lib/monetizationConfig";
import { getSeedCatalog } from "@/lib/doanimeApi";

interface SyncedLite {
  id: number;
  published_at?: string;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const snap = syncedSnapshot as unknown as {
    meta?: { updated_at?: string };
    seasons?: Record<string, SyncedLite[]>;
    schedule?: SyncedLite[];
    headlines?: SyncedLite[];
  };
  const lastSync = snap.meta?.updated_at ? new Date(snap.meta.updated_at) : now;

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: lastSync,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: lastSync,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: lastSync,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: lastSync,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Add all unique synced + seed anime detail pages
  const animeIds = new Set<number>();
  for (const list of Object.values(snap.seasons || {})) {
    for (const a of list || []) {
      if (a?.id) animeIds.add(Number(a.id));
    }
  }
  for (const a of snap.schedule || []) {
    if (a?.id) animeIds.add(Number(a.id));
  }
  for (const a of getSeedCatalog()) {
    if (a?.id) animeIds.add(Number(a.id));
  }

  for (const id of Array.from(animeIds)) {
    entries.push({
      url: `${SITE_URL}/anime/${id}`,
      lastModified: lastSync,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Add all latest Thai news articles
  const newsIds = new Set<number>();
  for (const h of snap.headlines || []) {
    if (!h?.id || newsIds.has(Number(h.id))) continue;
    newsIds.add(Number(h.id));
    entries.push({
      url: `${SITE_URL}/news/${h.id}`,
      lastModified: h.published_at ? new Date(h.published_at) : lastSync,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
