import { Check, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatVnd, type VipPlan } from "@/lib/vip-plans";
import { Badge } from "@/components/ui/badge";

/** Small "Sắp ra mắt" pill used on every paid plan. */
export function ComingSoonBadge({ className }: { className?: string }) {
  return (
    <Badge tone="main" className={className}>
      <Clock aria-hidden="true" />
      Sắp ra mắt
    </Badge>
  );
}

/**
 * Pricing card for one VIP plan. Display only: paid plans show a disabled
 * "Sắp ra mắt" button and never link to a checkout.
 */
export function PlanCard({ plan, compact = false }: { plan: VipPlan; compact?: boolean }) {
  return (
    <article
      aria-label={`Gói ${plan.name}`}
      className={cn(
        "brutal flex h-full flex-col",
        compact ? "gap-3 p-4 shadow-brutal-sm" : "gap-5 p-6",
        "bg-surface",
        plan.featured && !compact && "shadow-brutal-lg",
      )}
    >
      <header className="space-y-2">
        <h3 className={compact ? "text-base" : "text-xl"}>{plan.name}</h3>
        {/* Badges always sit on their own row under the name, so they line up across cards. */}
        <div className="flex flex-wrap gap-1.5">
          {plan.tag ? <Badge tone={plan.price === 0 ? "mint" : "lavender"}>{plan.tag}</Badge> : null}
          {plan.comingSoon ? <ComingSoonBadge /> : null}
        </div>
        <p className="flex flex-wrap items-baseline gap-x-1">
          <span className={cn("font-black tabular-nums", compact ? "text-2xl" : "text-4xl")}>{formatVnd(plan.price)}</span>
          {plan.period ? <span className="text-sm font-bold text-muted-foreground">{plan.period}</span> : null}
        </p>
        {plan.priceNote ? <p className="text-xs font-bold text-muted-foreground">{plan.priceNote}</p> : null}
      </header>

      <ul className="flex-1 space-y-2 text-sm">
        {plan.benefits.map((benefit) => (
          <li key={benefit} className="flex gap-2">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-border bg-leaf"
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className="font-medium">{benefit}</span>
          </li>
        ))}
      </ul>

      {plan.note ? <p className="text-xs font-medium text-muted-foreground">{plan.note}</p> : null}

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
        <p className="rounded-base border-2 border-dashed border-border px-3 py-2.5 text-center text-sm font-bold">
          Miễn phí, không cần đăng ký gói
        </p>
      )}
    </article>
  );
}
