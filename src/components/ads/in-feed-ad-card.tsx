import { AdPlaceholder } from "@/components/ads/ad-frame";
import { AdUnit } from "@/components/ads/ad-unit";
import type { AdSlot } from "@/lib/ads";

/**
 * In-feed ad as one item of the skill grid. Built like a skill card, but labelled as
 * an ad and with no link, hover effect or member details of its own.
 */
export function InFeedAdCard({ ad }: { ad: AdSlot }) {
  if (ad === "placeholder") {
    return (
      <li>
        <AdPlaceholder format="in-feed" />
      </li>
    );
  }
  return <AdUnit ad={ad} format="in-feed" as="li" />;
}
