import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { ApplicationStatus, BookingStatus, BusinessStatus, ListingStatus, ProjectStatus } from "@/types/domain";
import {
  APPLICATION_STATUS_LABELS,
  BOOKING_STATUS_LABELS,
  BUSINESS_STATUS_LABELS,
  LISTING_STATUS_LABELS,
  PROJECT_STATUS_LABELS,
} from "@/lib/constants";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border-2 border-border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        neutral: "bg-surface",
        main: "bg-main",
        blue: "bg-blue-soft",
        pink: "bg-pink-soft",
        lavender: "bg-lavender-soft",
        mint: "bg-mint-soft",
        danger: "bg-danger-soft",
        muted: "bg-muted text-muted-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

export function Badge({
  className,
  tone,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

const BOOKING_TONES: Record<BookingStatus, BadgeTone> = {
  pending: "main",
  confirmed: "blue",
  completed: "mint",
  cancelled: "muted",
  disputed: "danger",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={BOOKING_TONES[status]}>{BOOKING_STATUS_LABELS[status]}</Badge>;
}

const LISTING_TONES: Record<ListingStatus, BadgeTone> = {
  draft: "neutral",
  published: "mint",
  paused: "main",
  rejected: "danger",
  archived: "muted",
};

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return <Badge tone={LISTING_TONES[status]}>{LISTING_STATUS_LABELS[status]}</Badge>;
}

const BUSINESS_TONES: Record<BusinessStatus, BadgeTone> = {
  draft: "neutral",
  pending: "main",
  verified: "mint",
  rejected: "danger",
};

export function BusinessStatusBadge({ status }: { status: BusinessStatus }) {
  return <Badge tone={BUSINESS_TONES[status]}>{BUSINESS_STATUS_LABELS[status]}</Badge>;
}

const PROJECT_TONES: Record<ProjectStatus, BadgeTone> = {
  draft: "neutral",
  open: "mint",
  closed: "main",
  completed: "blue",
  removed: "danger",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={PROJECT_TONES[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>;
}

const APPLICATION_TONES: Record<ApplicationStatus, BadgeTone> = {
  pending: "main",
  shortlisted: "lavender",
  accepted: "mint",
  rejected: "muted",
  withdrawn: "muted",
  completed: "blue",
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={APPLICATION_TONES[status]}>{APPLICATION_STATUS_LABELS[status]}</Badge>;
}
