import * as React from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { formatRating } from "@/lib/format";

export function Logo({
  className,
  markClassName,
  href = "/",
}: {
  className?: string;
  /** Size of the square mark, so it can match neighbouring buttons (default 36px). */
  markClassName?: string;
  href?: string;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-black tracking-tight", className)}>
      {/* Mascot logo (square image in /public) inside the original square brutal box. */}
      <span
        className={cn(
          "brutal flex size-9 shrink-0 items-center justify-center overflow-hidden bg-surface shadow-brutal-sm",
          markClassName,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-128.png" alt="" width={36} height={36} className="size-full object-cover" />
      </span>
      {/* On very narrow phones only the mark shows, so header actions never overflow. */}
      <span className="text-lg whitespace-nowrap max-[359px]:sr-only">Miceskill</span>
    </Link>
  );
}

const AVATAR_COLORS = ["bg-main", "bg-pink", "bg-lavender", "bg-mint", "bg-blue-soft"];

/** Initials avatar with a deterministic colour (photo upload arrives in a later phase). */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const color = AVATAR_COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  const sizes = { sm: "size-8 text-xs", md: "size-11 text-sm", lg: "size-16 text-xl" };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-border font-black",
        color,
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Rating({
  value,
  count,
  className,
}: {
  value: number;
  count?: number;
  className?: string;
}) {
  const hasReviews = count === undefined || count > 0;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-bold", className)}>
      <Star className={cn("size-4", hasReviews ? "fill-main" : "fill-none")} aria-hidden="true" />
      {hasReviews ? (
        <>
          <span>{formatRating(value)}</span>
          {count !== undefined ? <span className="font-medium text-muted-foreground">({count})</span> : null}
        </>
      ) : (
        <span className="font-medium text-muted-foreground">Chưa có đánh giá</span>
      )}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} trên 5 sao`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn("size-4", i < value ? "fill-main" : "fill-none text-muted-foreground")} />
      ))}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {eyebrow ? (
          <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description ? <p className="max-w-2xl text-xs text-muted-foreground sm:text-sm">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "bg-surface",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: string;
}) {
  return (
    <div className={cn("brutal flex flex-col gap-2 p-4", tone)}>
      {/* Icon sits above the label so the label always gets the full card width. */}
      {icon ? (
        <span
          className="flex size-9 items-center justify-center rounded-base border-2 border-border bg-surface [&_svg]:size-5"
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      <p className="text-xs font-extrabold tracking-wide whitespace-nowrap uppercase">{label}</p>
      <p className="text-3xl font-black tabular-nums">{value}</p>
      {hint ? <p className="text-xs font-medium text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
