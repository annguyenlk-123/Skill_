import type { Metadata } from "next";
import { Suspense } from "react";
import { requireStudent } from "@/lib/auth";
import { getCategories } from "@/lib/data/reference";
import { ListingForm } from "@/components/forms/listing-forms";
import { PageHeader } from "@/components/ui/display";
import { Card } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đăng kỹ năng mới" };

async function NewListingContent() {
  const user = await requireStudent("/teach/new");
  const categories = await getCategories();
  if (user.profile.is_suspended) {
    return <Alert tone="error">Tài khoản của bạn đang bị tạm khóa nên không thể đăng kỹ năng.</Alert>;
  }
  return (
    <Card>
      <ListingForm categories={categories} />
    </Card>
  );
}

export default function NewListingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Dạy kỹ năng"
        title="Đăng kỹ năng mới"
        description="Sau khi đăng, bạn sẽ mở các khung giờ rảnh để người học đặt lịch."
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <NewListingContent />
      </Suspense>
    </div>
  );
}
