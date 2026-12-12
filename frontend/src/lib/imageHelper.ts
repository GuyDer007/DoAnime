export function resolveDisplayImage(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;

  // Proxy Anime News Network thumbnails through our own CDN-cached image route
  // so hotlink / cross-site browser blocks never prevent images from loading.
  if (trimmed.includes("animenewsnetwork.com")) {
    return `/api/image-proxy?url=${encodeURIComponent(trimmed)}`;
  }

  return trimmed;
}
