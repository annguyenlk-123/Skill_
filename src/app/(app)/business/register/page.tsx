import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { ConvertBusinessForm } from "@/components/forms/business-forms";
import { PageHeader } from "@/components/ui/display";
import { Card } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Chuyển sang tài khoản doanh nghiệp" };

async function ConvertContent() {
  const user = await requireUser("/business/register");
  if (user.profile.role === "business") redirect("/business");

  return (
    <div className="space-y-6">
      <Alert tone="warning" title="Chỉ dành cho tài khoản mới">
        Bạn chỉ chuyển được khi tài khoản chưa đăng kỹ năng, chưa đặt buổi học và chưa ứng tuyển dự án nào. Sau khi
        chuyển, tài khoản không còn giờ kỹ năng và không thể chuyển ngược lại.
      </Alert>
      <Card>
        <ConvertBusinessForm />
      </Card>
    </div>
  );
}

export default function BusinessRegisterPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Doanh nghiệp"
        title="Chuyển sang tài khoản doanh nghiệp"
        description="Dùng tài khoản đang đăng nhập (ví dụ tài khoản Google) để đăng dự án thực chiến cho sinh viên."
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <ConvertContent />
      </Suspense>
    </div>
  );
}
