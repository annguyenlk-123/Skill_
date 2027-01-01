import { AdUnit } from "@/components/ads/ad-unit";
import { getDisplayAd, type AdViewer } from "@/lib/ads";

/** Full-width responsive display ad between two page sections. Renders nothing while ads are off. */
export function DisplayAdCard({ viewer }: { viewer?: AdViewer }) {
  const ad = getDisplayAd(viewer);
  if (!ad) return null;
  return (
    <AdUnit
      ad={ad}
      format="display"
      className="px-4 pb-16 sm:px-6 sm:pb-20"
      cardClassName="mx-auto max-w-6xl"
      slotClassName="min-h-[250px] p-3 sm:p-4"
    />
  );
}
