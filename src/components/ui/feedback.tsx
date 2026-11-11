import * as React from "react";
import { CircleAlert, CircleCheck, Info, PlugZap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/types/domain";

const ALERT_TONES = {
  info: { className: "bg-blue-soft", icon: Info },
  success: { className: "bg-mint-soft", icon: CircleCheck },
  warning: { className: "bg-main-soft", icon: CircleAlert },
  error: { className: "bg-danger-soft", icon: CircleAlert },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof ALERT_TONES;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { className: toneClass, icon: Icon } = ALERT_TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-base border-2 border-border p-3.5 text-sm", toneClass, className)}
    >
      <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        {title ? <p className="font-extrabold">{title}</p> : null}
        {children ? <div className="font-medium">{children}</div> : null}
      </div>
    </div>
  );
}

/** Renders the outcome of a Server Action (success or error message). */
export function FormMessage({ state, className }: { state: ActionState; className?: string }) {
  if (!state.message) return null;
  return (
    <Alert tone={state.ok ? "success" : "error"} className={className}>
      {state.message}
    </Alert>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-base border-2 border-dashed border-border bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="brutal flex size-12 items-center justify-center bg-main [&_svg]:size-6" aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <p className="text-lg font-extrabold">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-base border-2 border-border/20 bg-muted", className)} />;
}

/** Generic page-level loading fallback used inside <Suspense>. */
export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
      <Skeleton className="h-56" />
    </div>
  );
}

/**
 * True when Supabase answered but the Skill-Barter tables do not exist yet
 * (PostgREST PGRST205 / Postgres 42P01), i.e. the migrations were not run.
 */
export function isMissingSchemaError(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? (error as { code: unknown }).code : null;
  return code === "PGRST205" || code === "PGRST202" || code === "42P01";
}

/** Shown when the project is connected but the database migrations have not been run. */
export function MigrationNotice() {
  return (
    <div className="brutal bg-main-soft p-6">
      <div className="flex items-start gap-4">
        <div className="brutal flex size-12 shrink-0 items-center justify-center bg-main">
          <PlugZap className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-3">
          <h2 className="text-xl">Đã kết nối Supabase, nhưng database còn trống</h2>
          <p className="text-sm font-medium">
            Các bảng của Skill-Barter chưa được tạo. Mở <strong>SQL Editor</strong> trong Supabase Dashboard và chạy
            lần lượt 3 file trong thư mục <code className="font-bold">supabase/migrations</code>, đúng thứ tự:
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm font-bold">
            <li>20261111000100_core_schema.sql</li>
            <li>20261111000200_functions.sql</li>
            <li>20261111000300_rls.sql</li>
          </ol>
          <p className="text-sm text-muted-foreground">Chạy xong, tải lại trang này.</p>
        </div>
      </div>
    </div>
  );
}

/** Shown instead of data when the Supabase environment variables are missing. */
export function SetupNotice() {
  return (
    <div className="brutal bg-main-soft p-6">
      <div className="flex items-start gap-4">
        <div className="brutal flex size-12 shrink-0 items-center justify-center bg-main">
          <PlugZap className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl">Chưa kết nối Supabase</h2>
          <p className="text-sm font-medium">
            Trang này cần dữ liệu thật từ Supabase. Hãy tạo file <code className="font-bold">.env.local</code> từ{" "}
            <code className="font-bold">.env.example</code>, điền URL và publishable key của dự án, chạy các
            migration trong <code className="font-bold">supabase/migrations</code>, rồi khởi động lại máy chủ.
          </p>
          <p className="text-sm text-muted-foreground">Hướng dẫn chi tiết nằm trong README.md.</p>
        </div>
      </div>
    </div>
  );
}
