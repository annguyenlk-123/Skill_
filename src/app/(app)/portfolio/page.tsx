import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { IdCard } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { loginHref } from "@/components/layout/guest";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/display";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Hồ sơ năng lực" };

/** "/portfolio" is a shortcut to the signed-in student's own public portfolio. */
async function OwnPortfolioRedirect() {
  const user = await getStudentViewer();
  if (!user) {
    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow="Hồ sơ năng lực"
          title="Hồ sơ năng lực"
          description="Giờ dạy, đánh giá và dự án đã hoàn thành được tổng hợp thành một trang để gửi cho doanh nghiệp."
        />
        <EmptyState
          icon={<IdCard />}
          title="Bạn chưa có hồ sơ năng lực"
          description="Đăng nhập để tạo và chia sẻ hồ sơ của bạn."
          action={<ButtonLink href={loginHref("/portfolio")}>Đăng nhập</ButtonLink>}
        />
      </div>
    );
  }
  redirect(`/portfolio/${user.id}`);
}

export default function PortfolioIndexPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OwnPortfolioRedirect />
    </Suspense>
  );
}
