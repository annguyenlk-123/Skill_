import * as React from "react";
import { cn } from "@/lib/utils";

const TONES = {
  surface: "bg-surface",
  main: "bg-main",
  "main-soft": "bg-main-soft",
  blue: "bg-blue text-white",
  "blue-soft": "bg-blue-soft",
  pink: "bg-pink",
  "pink-soft": "bg-pink-soft",
  lavender: "bg-lavender",
  "lavender-soft": "bg-lavender-soft",
  mint: "bg-mint",
  "mint-soft": "bg-mint-soft",
  muted: "bg-muted",
} as const;

export type CardTone = keyof typeof TONES;

export function Card({
  className,
  tone = "surface",
  ...props
}: React.ComponentProps<"div"> & { tone?: CardTone }) {
  return <div className={cn("brutal p-5 sm:p-6", TONES[tone], className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-lg font-extrabold", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

/** Maps a category colour token from the database to a soft card tone. */
export function toneFromColor(color: string | null | undefined): CardTone {
  switch (color) {
    case "blue":
      return "blue-soft";
    case "pink":
      return "pink-soft";
    case "lavender":
      return "lavender-soft";
    case "mint":
      return "mint-soft";
    default:
      return "main-soft";
  }
}
