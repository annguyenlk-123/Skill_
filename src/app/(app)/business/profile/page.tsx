import type { Metadata } from "next";
import { Suspense } from "react";
import { requireBusiness } from "@/lib/auth";
import { getMyBusiness } from "@/lib/data/business";
import { formatDate } from "@/lib/format";
import { BusinessProfileForm } from "@/components/forms/business-forms";
import { VerificationNotice } from "@/components/business/verification-notice";
import { PageHeader } from "@/components/ui/display";
import { BusinessStatusBadge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Hồ sơ doanh nghiệp" };

async function BusinessProfileContent({ searchParams }: Pick<PageProps<"/business/profile">, "searchParams">) {
  await requireBusiness("/business/profile");
  const [business, params] = await Promise.all([getMyBusiness(), searchParams]);
  if (!business) {
    return <Alert tone="error">Không tìm thấy hồ sơ doanh nghiệp của tài khoản này. Vui lòng liên hệ quản trị viên.</Alert>;
  }

  return (
    <div className="space-y-6">
      {params.welcome === "1" ? (
        <Alert tone="success" title="Tài khoản đã chuyển sang doanh nghiệp">
          Bước tiếp theo: điền thông tin bên dưới và gửi xác minh.
        </Alert>
      ) : null}
      <VerificationNotice business={business} showAction={false} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <BusinessProfileForm business={business} />
        </Card>

        <Card tone="main-soft" className="h-fit space-y-4">
          <div className="space-y-2">
            <CardTitle>Trạng thái xác minh</CardTitle>
            <BusinessStatusBadge status={business.status} />
          </div>
          <dl className="space-y-2 text-sm">
            {business.submitted_at ? (
              <div>
                <dt className="inline font-bold">Gửi hồ sơ: </dt>
                <dd className="inline">{formatDate(business.submitted_at)}</dd>
              </div>
            ) : null}
            {business.reviewed_at ? (
              <div>
                <dt className="inline font-bold">Kết quả ngày: </dt>
                <dd className="inline">{formatDate(business.reviewed_at)}</dd>
              </div>
            ) : null}
            {business.review_note ? (
              <div>
                <dt className="font-bold">Ghi chú của quản trị viên</dt>
                <dd>{business.review_note}</dd>
              </div>
            ) : null}
          </dl>
          <CardDescription>
            Quản trị viên đối chiếu tên doanh nghiệp, mã số thuế và website trước khi duyệt. Mã số thuế và thông tin liên
            hệ không hiển thị công khai.
          </CardDescription>
        </Card>
      </div>
    </div>
  );
}

export default function BusinessProfilePage({ searchParams }: PageProps<"/business/profile">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Doanh nghiệp"
        title="Hồ sơ doanh nghiệp"
        description="Thông tin này giúp sinh viên hiểu về doanh nghiệp và giúp quản trị viên xác minh tài khoản."
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <BusinessProfileContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
