"use client";

import * as React from "react";
import { AdFrame, type AdFormat } from "@/components/ads/ad-frame";
import type { AdUnitConfig } from "@/lib/ads";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const SCRIPT_URL = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
let scriptPromise: Promise<void> | null = null;

/**
 * Adds the AdSense script once per page load, however many ads ask for it. A plain
 * script tag is used because AdSense rejects the attributes next/script adds.
 */
function loadAdSense(clientId: string) {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `${SCRIPT_URL}?client=${clientId}`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("AdSense script blocked or unavailable"));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * One AdSense unit inside a Miceskill card. The ad is requested once, shortly before
 * it scrolls into view. When Google has no ad, or the script is blocked, the whole
 * card (including its wrapper) disappears instead of leaving an empty box. The frame
 * reserves the height, so the page barely moves when the ad arrives.
 */
export function AdUnit({
  ad,
  format,
  as: Wrapper = "div",
  className,
}: {
  ad: AdUnitConfig;
  format: AdFormat;
  as?: "div" | "li";
  className?: string;
}) {
  const insRef = React.useRef<HTMLModElement>(null);
  const requested = React.useRef(false);
  const [unavailable, setUnavailable] = React.useState(false);

  React.useEffect(() => {
    const ins = insRef.current;
    if (!ins) return;

    const readStatus = () => {
      if (ins.dataset.adStatus === "unfilled") setUnavailable(true);
    };
    const statusObserver = new MutationObserver(readStatus);
    statusObserver.observe(ins, { attributes: true, attributeFilter: ["data-ad-status"] });
    readStatus();

    const viewObserver = new IntersectionObserver(
      (entries) => {
        if (requested.current || !entries.some((entry) => entry.isIntersecting)) return;
        requested.current = true;
        viewObserver.disconnect();
        loadAdSense(ad.clientId)
          .then(() => {
            // The visitor may have left the page while the script was loading.
            if (ins.isConnected) (window.adsbygoogle ??= []).push({});
          })
          .catch(() => setUnavailable(true));
      },
      { rootMargin: "400px 0px" },
    );
    if (!requested.current) viewObserver.observe(ins);

    return () => {
      statusObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [ad.clientId]);

  if (unavailable) return null;

  return (
    <Wrapper className={className}>
      <AdFrame format={format}>
        <div className="w-full">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: "block" }}
            data-ad-client={ad.clientId}
            data-ad-slot={ad.slot}
            data-ad-format={format === "display" ? "auto" : "fluid"}
            // Keep the ad inside its card on phones instead of stretching to the screen edges.
            data-full-width-responsive={format === "display" ? "false" : undefined}
            data-ad-layout-key={ad.layoutKey}
          />
        </div>
      </AdFrame>
    </Wrapper>
  );
}
