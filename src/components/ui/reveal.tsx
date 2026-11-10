import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Subtle fade-and-rise as a block scrolls into view.
 * Pure CSS (scroll-driven animation, see `.reveal` in globals.css): content is
 * visible by default, so it can never get stuck hidden when JavaScript or the
 * animation feature is unavailable, and it respects prefers-reduced-motion.
 */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("reveal", className)}>{children}</div>;
}
