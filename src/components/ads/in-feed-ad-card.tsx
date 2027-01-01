import { AdUnit } from "@/components/ads/ad-unit";
import type { AdUnitConfig } from "@/lib/ads";

/**
 * In-feed ad as one item of the skill grid. Same frame as a skill card, but with a
 * grey label strip and no link, hover effect or member details of its own.
 */
export function InFeedAdCard({ ad }: { ad: AdUnitConfig }) {
  return (
    <AdUnit
      ad={ad}
      format="in-feed"
      as="li"
      cardClassName="h-full"
      // Small padding: in-feed ads need at least 250px of width, and two-column tablets are tight.
      slotClassName="min-h-[200px] p-2"
    />
  );
}
