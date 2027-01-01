/**
 * Central Google AdSense configuration. Server-side only: components read it and
 * hand the public IDs to the browser, so the variables need no NEXT_PUBLIC_ prefix.
 *
 * Everything is off until ADS_ENABLED=true AND the IDs are valid, so a missing or
 * mistyped value means an empty frame, never a broken ad. See .env.example.
 */
const isOn = (value: string | undefined) => value?.trim().toLowerCase() === "true";

const clientId = process.env.ADSENSE_CLIENT_ID?.trim() ?? "";
const displaySlot = process.env.DISPLAY_AD_SLOT?.trim() ?? "";
const inFeedSlot = process.env.IN_FEED_AD_SLOT?.trim() ?? "";

/** Publisher ID ("ca-pub-" + 16 digits), or null. Also used for site verification and ads.txt. */
export const ADSENSE_CLIENT_ID = /^ca-pub-\d{16}$/.test(clientId) ? clientId : null;

const ADS_ENABLED = isOn(process.env.ADS_ENABLED) && ADSENSE_CLIENT_ID !== null;

export interface AdUnitConfig {
  clientId: string;
  slot: string;
  /** In-feed units only: the data-ad-layout-key from the generated ad code. */
  layoutKey?: string;
}

function unit(enabled: string | undefined, slot: string, layoutKey?: string): AdUnitConfig | null {
  if (!ADS_ENABLED || !ADSENSE_CLIENT_ID || !isOn(enabled) || !/^\d+$/.test(slot)) return null;
  return { clientId: ADSENSE_CLIENT_ID, slot, layoutKey: layoutKey?.trim() || undefined };
}

const DISPLAY_AD = unit(process.env.DISPLAY_AD_ENABLED, displaySlot);
const IN_FEED_AD = unit(process.env.IN_FEED_AD_ENABLED, inFeedSlot, process.env.IN_FEED_AD_LAYOUT_KEY);

/** Who is looking at the page. Memberships do not exist yet, so nobody is VIP today. */
export interface AdViewer {
  isVip?: boolean;
}

/**
 * What an ad position shows: a real unit, or "placeholder" (an empty, labelled frame)
 * while ads are switched off and the site waits for AdSense approval.
 */
export type AdSlot = AdUnitConfig | "placeholder";

/** Null means "render nothing": a VIP viewer, or a position that is not configured. */
function resolve(unitConfig: AdUnitConfig | null, viewer: AdViewer): AdSlot | null {
  if (viewer.isVip) return null;
  return ADS_ENABLED ? unitConfig : "placeholder";
}

export const getDisplayAd = (viewer: AdViewer = {}) => resolve(DISPLAY_AD, viewer);
export const getInFeedAd = (viewer: AdViewer = {}) => resolve(IN_FEED_AD, viewer);
