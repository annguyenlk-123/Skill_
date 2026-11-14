"use client";

import * as React from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** "https://site.vn/portfolio/00bf8ac6-3754-…" -> "site.vn/portfolio/00bf8ac6…" */
function shorten(url: string) {
  const withoutProtocol = url.replace(/^https?:\/\//, "");
  const match = withoutProtocol.match(/^(.*\/)([^/]+)$/);
  if (!match) return withoutProtocol;
  const [, path, id] = match;
  return id.length > 10 ? `${path}${id.slice(0, 8)}…` : withoutProtocol;
}

/** Shortened, read-only share link with a one-click copy button. */
export function ShareLink({ url, label = "Liên kết chia sẻ" }: { url: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard blocked (e.g. insecure context): fall back to a prompt the user can copy from.
      window.prompt("Sao chép liên kết:", url);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold">{label}:</span>
      <span
        className="inline-flex min-w-0 items-center gap-1.5 rounded-base border-2 border-border bg-surface px-3 py-1.5 text-sm font-medium"
        title={url}
      >
        <Link2 className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{shorten(url)}</span>
      </span>
      <Button type="button" variant="secondary" size="sm" className="shadow-brutal-sm" onClick={copy} aria-live="polite">
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Đã sao chép" : "Sao chép"}
      </Button>
    </div>
  );
}
