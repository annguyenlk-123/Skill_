import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireStudent } from "@/lib/auth";
import { PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Hồ sơ năng lực" };

/** "/portfolio" is a shortcut to the signed-in student's own public portfolio. */
async function OwnPortfolioRedirect(): Promise<never> {
  const user = await requireStudent("/portfolio");
  redirect(`/portfolio/${user.id}`);
}

export default function PortfolioIndexPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OwnPortfolioRedirect />
    </Suspense>
  );
}
