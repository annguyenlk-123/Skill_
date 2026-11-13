import Link from "next/link";
import { CalendarClock, MapPin, Monitor, Users } from "lucide-react";
import { Avatar, Rating } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { toneFromColor } from "@/components/ui/card";
import { EXPERIENCE_LABELS, FORMAT_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MarketplaceListing } from "@/types/domain";

const HEADER_TONES = {
  "main-soft": "bg-main",
  "blue-soft": "bg-blue-soft",
  "pink-soft": "bg-pink",
  "lavender-soft": "bg-lavender",
  "mint-soft": "bg-mint",
} as const;

export type ListingCardData = Pick<
  MarketplaceListing,
  | "id"
  | "title"
  | "description"
  | "category_name"
  | "category_color"
  | "experience_level"
  | "format"
  | "teacher_name"
  | "university_short_name"
  | "university_name"
  | "avg_rating"
  | "review_count"
  | "completed_sessions"
  | "open_slots"
  | "next_slot_at"
  | "credits_per_hour"
>;

/**
 * Skill listing card used in the marketplace, the dashboard and (with `sample`)
 * on the landing page. `href={null}` renders a non-clickable preview.
 */
export function ListingCard({
  listing,
  href,
  sample = false,
}: {
  listing: ListingCardData;
  href: string | null;
  sample?: boolean;
}) {
  const tone = toneFromColor(listing.category_color) as keyof typeof HEADER_TONES;
  const body = (
    <>
      <div className={cn("flex items-center justify-between gap-2 border-b-2 border-border px-4 py-2.5", HEADER_TONES[tone])}>
        <span className="truncate text-xs font-extrabold tracking-wide uppercase">{listing.category_name}</span>
        <span className="shrink-0 rounded-full border-2 border-border bg-surface px-2 py-0.5 text-xs font-black">
          {listing.credits_per_hour} giờ kỹ năng / giờ
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="line-clamp-2 text-lg leading-snug">{listing.title}</h3>
        <p className="line-clamp-2 text-sm text-balance text-muted-foreground">{listing.description}</p>

        <div className="flex flex-wrap gap-1.5">
          <Badge>
            {listing.format === "online" ? <Monitor aria-hidden="true" /> : <MapPin aria-hidden="true" />}
            {FORMAT_LABELS[listing.format]}
          </Badge>
          <Badge>{EXPERIENCE_LABELS[listing.experience_level]}</Badge>
          {sample ? <Badge tone="muted">Dữ liệu mẫu</Badge> : null}
        </div>

        <div className="mt-auto flex items-center gap-2.5 border-t-2 border-dashed border-border/30 pt-3">
          <Avatar name={listing.teacher_name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold">{listing.teacher_name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {listing.university_short_name ?? listing.university_name ?? "Chưa cập nhật trường"}
            </p>
          </div>
          <Rating value={Number(listing.avg_rating)} count={listing.review_count} />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Users className="size-3.5" aria-hidden="true" />
            {listing.completed_sessions} buổi đã dạy
          </span>
          {listing.next_slot_at ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {formatDateTime(listing.next_slot_at)}
            </span>
          ) : (
            <span className="text-muted-foreground">Chưa có lịch trống</span>
          )}
        </div>
      </div>
    </>
  );

  const className = "brutal flex h-full flex-col overflow-hidden bg-surface";
  if (!href) return <article className={className}>{body}</article>;
  return (
    <Link href={href} className={cn(className, "brutal-press")}>
      {body}
    </Link>
  );
}
