"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT_ID } from "@/lib/monetizationConfig";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSenseUnitProps {
  slot: string;
  format?: "auto" | "horizontal" | "rectangle" | "fluid";
  className?: string;
}

/**
 * Flat, non-intrusive Google AdSense responsive ad unit.
 * Renders nothing until both `NEXT_PUBLIC_ADSENSE_CLIENT_ID` and `slot` are configured,
 * so the site remains 100% clean before approval.
 */
export function AdSenseUnit({
  slot,
  format = "auto",
  className = "",
}: AdSenseUnitProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slot || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors when adblockers or SSR are active
    }
  }, [slot]);

  if (!ADSENSE_CLIENT_ID || !slot) {
    return null;
  }

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#262626] bg-[#161616] p-2 text-center ${className}`}
    >
      <p className="mb-1 text-[10px] tracking-wide text-[#71717a]">โฆษณา</p>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
