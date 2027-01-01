import { AdPlaceholder } from "@/components/ads/ad-frame";
import { AdUnit } from "@/components/ads/ad-unit";
import { getDisplayAd, type AdViewer } from "@/lib/ads";

/** Full-width responsive display ad. `className` sets the spacing around it. */
export function DisplayAdCard({ viewer, className }: { viewer?: AdViewer; className?: string }) {
  const ad = getDisplayAd(viewer);
  if (!ad) return null;
  if (ad === "placeholder") {
    return (
      <div className={className}>
        <AdPlaceholder format="display" />
      </div>
    );
  }
  return <AdUnit ad={ad} format="display" className={className} />;
}
