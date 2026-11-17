"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { VIP_AUDIENCES, type VipAudience } from "@/lib/vip-plans";
import { ComingSoonBadge, PlanCard } from "@/components/vip/plan-card";

/**
 * Star button that opens a floating preview of the VIP plans.
 *
 * Uses the native <dialog> element: it traps focus, closes on Escape and returns
 * focus to the star button. Clicking the backdrop (outside the panel) closes it too.
 */
export function VipPreviewButton({ className }: { className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [audience, setAudience] = useState<VipAudience>("student");
  const titleId = useId();
  const tabsId = useId();

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  const current = VIP_AUDIENCES.find((item) => item.id === audience) ?? VIP_AUDIENCES[0];

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Xem trước gói VIP (sắp ra mắt)"
        aria-haspopup="dialog"
        title="Gói VIP — sắp ra mắt"
        className={cn(
          "brutal brutal-press flex size-9 shrink-0 cursor-pointer items-center justify-center bg-surface shadow-brutal-sm",
          className,
        )}
      >
        <Star className="size-4.5 fill-main" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        // A click whose target is the <dialog> itself landed on the backdrop, outside the panel.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="brutal m-auto max-h-[min(88dvh,46rem)] w-[min(44rem,calc(100%-2rem))] overflow-hidden rounded-lg bg-background p-0 text-foreground shadow-brutal-lg backdrop:bg-foreground/40"
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex items-start justify-between gap-3 border-b-2 border-border bg-main-soft p-4 sm:p-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={titleId} className="text-xl sm:text-2xl">
                  Miceskill VIP
                </h2>
                <ComingSoonBadge />
              </div>
              <p className="text-sm text-muted-foreground">
                Xem trước các gói trả phí. Chưa mở đăng ký và chưa nhận thanh toán.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Đóng"
              className="brutal brutal-press flex size-9 shrink-0 cursor-pointer items-center justify-center bg-surface shadow-brutal-sm"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <div role="tablist" aria-label="Nhóm gói" className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-surface p-1.5">
              {VIP_AUDIENCES.map((item) => {
                const selected = item.id === audience;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`${tabsId}-${item.id}-tab`}
                    aria-selected={selected}
                    aria-controls={`${tabsId}-panel`}
                    onClick={() => setAudience(item.id)}
                    className={cn(
                      "cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                      selected ? "bg-main" : "hover:bg-muted",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <ul
              id={`${tabsId}-panel`}
              role="tabpanel"
              aria-labelledby={`${tabsId}-${audience}-tab`}
              className="grid gap-3 sm:grid-cols-3"
            >
              {current.plans.map((plan) => (
                <li key={plan.id}>
                  <PlanCard plan={plan} compact />
                </li>
              ))}
            </ul>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-border bg-surface p-4 sm:px-5">
            <p className="text-xs font-medium text-muted-foreground">Hãy theo dõi để không bỏ lỡ ngày ra mắt chính thức.</p>
            <Link
              href="/vip"
              onClick={close}
              className="brutal brutal-press inline-flex h-9 items-center gap-2 bg-main px-3.5 text-sm font-bold shadow-brutal-sm"
            >
              Xem chi tiết các gói
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </footer>
        </div>
      </dialog>
    </>
  );
}
