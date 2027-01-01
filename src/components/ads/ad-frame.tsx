import { Megaphone } from "lucide-react";

export type AdFormat = "display" | "in-feed";

/** AdSense only allows "Quảng cáo" or "Liên kết được tài trợ" as the label: do not reword. */
const LABEL = "Quảng cáo";

/**
 * The Miceskill look around an ad. "display" is a soft pink panel like the hero;
 * "in-feed" has the same strip + body build as a skill card.
 */
export function AdFrame({ format, children }: { format: AdFormat; children: React.ReactNode }) {
  if (format === "display") {
    return (
      <aside aria-label="Quảng cáo" className="brutal dot-grid mx-auto max-w-6xl space-y-4 bg-main-soft p-4 sm:p-6">
        {/* Same type as the section labels ("Danh mục", "Cách hoạt động"). */}
        <p className="w-fit rounded-full border-2 border-border bg-surface px-3 py-1 text-xs font-extrabold tracking-widest uppercase">
          {LABEL}
        </p>
        <div className="flex min-h-[250px] flex-col justify-center overflow-hidden rounded-base bg-surface p-3">{children}</div>
      </aside>
    );
  }

  return (
    <aside aria-label="Quảng cáo" className="brutal flex h-full flex-col overflow-hidden bg-surface">
      {/* Same type and height as the category strip of a skill card. */}
      <div className="flex min-h-[46px] items-center border-b-2 border-border bg-main-soft px-4">
        <p className="text-xs font-extrabold tracking-wide uppercase">{LABEL}</p>
      </div>
      {/* Small padding: in-feed ads need at least 250px of width, and two-column tablets are tight. */}
      <div className="flex min-h-[200px] flex-1 flex-col justify-center p-2">{children}</div>
    </aside>
  );
}

/** Honest stand-in shown until AdSense is switched on: no made-up ad content. */
export function AdPlaceholder({ format }: { format: AdFormat }) {
  return (
    <AdFrame format={format}>
      <div className="flex flex-col items-center gap-3 p-4 text-center">
        <div className="brutal flex size-12 items-center justify-center bg-main" aria-hidden="true">
          <Megaphone className="size-6" />
        </div>
        <p className="text-sm text-muted-foreground">Chưa có quảng cáo</p>
      </div>
    </AdFrame>
  );
}
