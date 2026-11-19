import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatVnd, type VipPlan } from "@/lib/vip-plans";
import { Badge } from "@/components/ui/badge";

/** Small "Sắp ra mắt" pill, shown once per set of plans (dialog header, landing section). */
export function ComingSoonBadge({ className }: { className?: string }) {
  return (
    <Badge tone="main" className={className}>
      <Clock aria-hidden="true" />
      Sắp ra mắt
    </Badge>
  );
}

/**
 * Pricing card for one VIP plan, laid out like a classic pricing page:
 * name (+ tag) → price → action → feature list with line icons.
 * Display only: paid plans show a disabled "Sắp ra mắt" button and never link to a checkout.
 */
export function PlanCard({ plan, compact = false }: { plan: VipPlan; compact?: boolean }) {
  return (
    <article
      aria-label={`Gói ${plan.name}`}
      className={cn("brutal flex h-full flex-col bg-surface", compact ? "gap-4 p-4" : "gap-5 p-6")}
    >
      <header className="space-y-3">
        {/* Fixed-height row so prices line up across cards with and without a tag. */}
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
          <h3 className={compact ? "text-base" : "text-lg"}>{plan.name}</h3>
          {plan.tag ? <Badge tone={plan.price === 0 ? "mint" : "lavender"}>{plan.tag}</Badge> : null}
        </div>
        <p className={cn("flex items-baseline gap-x-1", compact ? "flex-nowrap whitespace-nowrap" : "flex-wrap")}>
          <span className={cn("font-black tabular-nums", compact ? "text-xl" : "text-3xl")}>{formatVnd(plan.price)}</span>
          {plan.period ? (
            <span className={cn("font-bold text-muted-foreground", compact ? "text-xs" : "text-sm")}>{plan.period}</span>
          ) : null}
        </p>
      </header>

      {compact ? null : plan.comingSoon ? (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="brutal inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 bg-muted text-sm font-bold text-muted-foreground shadow-none"
        >
          <Clock className="size-4" aria-hidden="true" />
          Sắp ra mắt
        </button>
      ) : (
        <p className="flex h-11 items-center justify-center rounded-base border-2 border-dashed border-border text-sm font-bold">
          Không cần đăng ký gói
        </p>
      )}

      {/* Feature list: a line icon per benefit, text one step smaller than the price. */}
      <ul className="flex-1 space-y-2.5 text-xs font-medium sm:text-[13px]/[18px]">
        {plan.benefits.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-2.5">
            <Icon className="size-4 shrink-0 sm:mt-px" strokeWidth={1.75} aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>

      {plan.note ? <p className="text-xs font-medium text-muted-foreground">{plan.note}</p> : null}
    </article>
  );
}
