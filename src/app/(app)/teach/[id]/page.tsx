import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getListingSlots, getMyListing } from "@/lib/data/listings";
import { getCategories } from "@/lib/data/reference";
import { deleteSlotAction, setListingStatusAction } from "@/lib/actions/listings";
import { TIME_ZONE } from "@/lib/constants";
import { formatSessionRange } from "@/lib/format";
import { ActionButtonForm } from "@/components/forms/action-form";
import { AddSlotForm, ListingForm } from "@/components/forms/listing-forms";
import { PageHeader } from "@/components/ui/display";
import { Badge, ListingStatusBadge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Sửa bài đăng" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Current Vietnam time as a `datetime-local` min value ("2026-11-20T19:00"). */
function vietnamNowForInput() {
  return new Date().toLocaleString("sv-SE", { timeZone: TIME_ZONE }).slice(0, 16).replace(" ", "T");
}

async function EditListingContent({ params, searchParams }: PageProps<"/teach/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const user = await requireStudent(`/teach/${id}`);
  const listing = await getMyListing(user.id, id);
  if (!listing) notFound();

  const [categories, slots, query] = await Promise.all([getCategories(), getListingSlots(id), searchParams]);
  const locked = listing.status === "rejected";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/teach" className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Tất cả bài đăng
        </Link>
        <ListingStatusBadge status={listing.status} />
      </div>

      {query.created === "1" ? (
        <Alert tone="success" title="Đã tạo bài đăng">
          Bước tiếp theo: mở ít nhất một khung giờ bên dưới để người học có thể đặt lịch.
        </Alert>
      ) : null}

      {locked ? (
        <Alert tone="error" title="Bài đăng đã bị quản trị viên gỡ">
          {listing.moderation_note ?? "Bạn không thể chỉnh sửa cho đến khi quản trị viên khôi phục bài đăng."}
        </Alert>
      ) : (
        <div className="flex flex-wrap gap-2">
          {listing.status !== "published" ? (
            <ActionButtonForm
              action={setListingStatusAction}
              fields={{ id: listing.id, intent: "publish" }}
              label="Hiển thị công khai"
              variant="mint"
            />
          ) : (
            <ActionButtonForm
              action={setListingStatusAction}
              fields={{ id: listing.id, intent: "pause" }}
              label="Tạm dừng nhận lịch"
            />
          )}
          <ActionButtonForm
            action={setListingStatusAction}
            fields={{ id: listing.id, intent: "delete" }}
            label="Xóa bài đăng"
            variant="ghost"
            confirm="Xóa bài đăng này? Các buổi học đã đặt vẫn được giữ nguyên."
          />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card>
          <fieldset disabled={locked} className="min-w-0">
            <ListingForm categories={categories} listing={listing} />
          </fieldset>
        </Card>

        <div className="space-y-6">
          <Card tone="lavender-soft" className="space-y-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <CalendarPlus className="size-5" aria-hidden="true" />
                Mở khung giờ
              </CardTitle>
              <CardDescription>Mỗi khung giờ là một buổi học 1, 2 hoặc 3 giờ mà người học có thể đặt.</CardDescription>
            </div>
            <fieldset disabled={locked} className="min-w-0">
              <AddSlotForm listingId={listing.id} minDateTime={vietnamNowForInput()} />
            </fieldset>
          </Card>

          <Card className="space-y-4">
            <CardTitle>Khung giờ sắp tới ({slots.length})</CardTitle>
            {slots.length === 0 ? (
              <EmptyState
                title="Chưa có khung giờ nào"
                description="Người học chỉ đặt được lịch khi bạn mở khung giờ."
                className="border-0 px-0 py-2"
              />
            ) : (
              <ul className="space-y-3">
                {slots.map((slot) => (
                  <li
                    key={slot.id}
                    className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-dashed border-border/30 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold">{formatSessionRange(slot.starts_at, slot.ends_at)}</p>
                      <Badge tone={slot.is_booked ? "blue" : "mint"}>{slot.is_booked ? "Đã có người đặt" : "Còn trống"}</Badge>
                    </div>
                    {slot.is_booked ? null : (
                      <ActionButtonForm
                        action={deleteSlotAction}
                        fields={{ id: slot.id }}
                        label="Xóa"
                        variant="ghost"
                        confirm="Xóa khung giờ này?"
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function EditListingPage(props: PageProps<"/teach/[id]">) {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Dạy kỹ năng" title="Sửa bài đăng và mở lịch" />
      <Suspense fallback={<PageSkeleton />}>
        <EditListingContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
