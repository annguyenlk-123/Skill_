const CARDS_PER_AD = 6;
const MAX_ADS = 4;

/** FNV-1a: a small, stable string hash. */
function hash(text: string) {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  }
  return value >>> 0;
}

/**
 * Card counts after which an in-feed ad goes: about every 6 cards, shifted by up to
 * one card so the rhythm feels natural. The shift depends only on `seed`, so the same
 * page always gives the same places (no hydration mismatch, nothing jumps around).
 * Lists shorter than 6 cards get no ad.
 */
export function inFeedAdPositions(cardCount: number, seed: string): number[] {
  const ads = Math.min(Math.floor(cardCount / CARDS_PER_AD), MAX_ADS);
  return Array.from({ length: ads }, (_, i) => {
    const shift = (hash(`${seed}:${i}`) % 3) - 1;
    return Math.min((i + 1) * CARDS_PER_AD + shift, cardCount);
  });
}

/**
 * Whether a wide ad may follow a list. Not under a nearly empty list (ads need real
 * content around them), and not within a row of the last in-feed ad.
 */
export function canShowAdAfterList(cardCount: number, adPositions: number[]): boolean {
  return cardCount >= 3 && cardCount - (adPositions.at(-1) ?? 0) >= 3;
}
