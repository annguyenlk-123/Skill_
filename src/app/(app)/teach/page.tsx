import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GraduationCap, Inbox, Pencil, Plus } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getMyListings } from "@/lib/data/listings";
import { getMyBookings } from "@/lib/data/bookings";
import { setListingStatusAction } from "@/lib/actions/listings";
import { EXPERIENCE_LABELS, FORMAT_LABELS } from "@/lib/constants";
import { formatSessionRange } from "@/lib/format";
import { ActionButtonForm } from "@/components/forms/action-form";
import { GuestNotice } from "@/components/layout/guest";
import { Avatar, PageHeader } from "@/components/ui/display";
import { Badge, ListingStatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Dạy kỹ năng" };

async function TeachContent() {
  const user = await getStudentViewer();
  const [listings, teaching] = user
    ? await Promise.all([getMyListings(user.id), getMyBookings(user.id, "teacher")])
    : [[], []];
  const pending = teaching.filter((booking) => booking.status === "pending");

  return (
    <div className="space-y-8">
      {user ? null : <GuestNotice next="/teach" />}
      <section className="space-y-4" aria-labelledby="requests-heading">
        <h2 id="requests-heading" className="text-xl">
          Yêu cầu đang chờ bạn ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState
            icon={<Inbox />}
            title="Chưa có yêu cầu mới"
            description="Khi có bạn đặt lịch học, yêu cầu sẽ hiện ở đây để bạn nhận lời hoặc từ chối."
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {pending.map((booking) => (
              <li key={booking.id}>
                <Card tone="main-soft" className="flex h-full flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={booking.learner?.full_name ?? "Người học"} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">{booking.learner?.full_name ?? "Người học"}</p>
                      <p className="truncate text-xs text-muted-foreground">{booking.listing?.title}</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold">{formatSessionRange(booking.starts_at, booking.ends_at)}</p>
                  <ButtonLink href={`/sessions/${booking.id}`} size="sm" className="mt-auto self-start">
                    Xem và phản hồi
                  </ButtonLink>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="listings-heading">
        <h2 id="listings-heading" className="text-xl">
          Bài đăng của bạn ({listings.length})
        </h2>
        {listings.length === 0 ? (
          <EmptyState
            icon={<GraduationCap />}
            title="Bạn chưa đăng kỹ năng nào"
            description="Ai cũng có điều để dạy: Canva, Excel, tiếng Anh, một môn đại cương… Đăng kỹ năng đầu tiên để bắt đầu nhận Cheese."
            action={
              <ButtonLink href="/teach/new">
                <Plus aria-hidden="true" />
                Đăng kỹ năng đầu tiên
              </ButtonLink>
            }
          />
        ) : (
          <ul className="space-y-4">
            {listings.map((listing) => (
              <li key={listing.id}>
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <ListingStatusBadge status={listing.status} />
                        <Badge>{FORMAT_LABELS[listing.format]}</Badge>
                        <Badge>{EXPERIENCE_LABELS[listing.experience_level]}</Badge>
                      </div>
                      <CardTitle className="break-words">{listing.title}</CardTitle>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {listing.status === "published" ? (
                        <Link
                          href={`/marketplace/${listing.id}`}
                          className="self-center text-sm font-bold underline underline-offset-4"
                        >
                          Xem trang công khai
                        </Link>
                      ) : null}
                      <ButtonLink href={`/teach/${listing.id}`} variant="secondary" size="sm">
                        <Pencil aria-hidden="true" />
                        Sửa và mở lịch
                      </ButtonLink>
                    </div>
                  </div>

                  {listing.status === "rejected" ? (
                    <Alert tone="error" title="Bài đăng đã bị quản trị viên gỡ">
                      {listing.moderation_note ?? "Vui lòng liên hệ quản trị viên để biết thêm chi tiết."}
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
                        label="Xóa"
                        variant="ghost"
                        confirm="Xóa bài đăng này? Các buổi học đã đặt vẫn được giữ nguyên."
                      />
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function TeachPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dạy kỹ năng"
        title="Chia sẻ điều bạn giỏi"
        description="Mỗi giờ dạy hoàn thành mang về 1 Cheese. Đăng kỹ năng, mở khung giờ và nhận yêu cầu đặt lịch."
        action={
          <ButtonLink href="/teach/new">
            <Plus aria-hidden="true" />
            Đăng kỹ năng mới
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageSkeleton />}>
        <TeachContent />
      </Suspense>
    </div>
  );
}
