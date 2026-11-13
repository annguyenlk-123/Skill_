import type { Metadata } from "next";
import { Suspense } from "react";
import { requireBusiness } from "@/lib/auth";
import { getMyBusiness } from "@/lib/data/business";
import { getCategories } from "@/lib/data/reference";
import { vietnamDateInputFromNow } from "@/lib/format";
import { ProjectForm } from "@/components/forms/business-forms";
import { VerificationNotice } from "@/components/business/verification-notice";
import { PageHeader } from "@/components/ui/display";
import { Card } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đăng dự án mới" };


async function NewProjectContent() {
  const user = await requireBusiness("/business/projects/new");
  const [business, categories] = await Promise.all([getMyBusiness(), getCategories()]);
  if (!business) {
    return <Alert tone="error">Không tìm thấy hồ sơ doanh nghiệp của tài khoản này.</Alert>;
  }
  if (user.profile.is_suspended) {
    return <Alert tone="error">Tài khoản của bạn đang bị tạm khóa nên không thể đăng dự án.</Alert>;
  }
  if (business.status !== "verified") {
    return <VerificationNotice business={business} />;
  }
  return (
    <Card>
      <ProjectForm categories={categories} minDeadline={vietnamDateInputFromNow(1)} />
    </Card>
  );
}

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Doanh nghiệp"
        title="Đăng dự án mới"
        description="Một công việc ngắn, rõ đầu ra, có thù lao. Sinh viên ứng tuyển bằng hồ sơ năng lực đã được kiểm chứng."
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <NewProjectContent />
      </Suspense>
    </div>
  );
}
