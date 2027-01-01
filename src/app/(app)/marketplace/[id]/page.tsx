import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarX, CircleCheck, MapPin, Monitor, Users } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { getListingReviews, getMarketplaceListing, getOpenSlots } from "@/lib/data/listings";
import { getCreditAccount } from "@/lib/data/wallet";
import { EXPERIENCE_LABELS, FORMAT_LABELS, FREE_CANCEL_HOURS } from "@/lib/constants";
import { formatDate, formatSessionRange } from "@/lib/format";
import { BookingForm, ReportListingForm } from "@/components/forms/booking-forms";
import { loginHref } from "@/components/layout/guest";
import { Avatar, Rating, Stars } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle, toneFromColor } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton, SetupNotice } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Chi tiết kỹ năng" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ListingContent({ params }: Pick<PageProps<"/marketplace/[id]">, "params">) {
  if (!isSupabaseConfigured()) return <SetupNotice />;

  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const listing = await getMarketplaceListing(id);
  if (!listing) notFound();

  const [slots, reviews, user] = await Promise.all([getOpenSlots(id), getListingReviews(id), getCurrentUser()]);
  const account = user ? await getCreditAccount(user.id) : null;
  const isOwner = user?.id === listing.teacher_id;

  return (
    <div className="space-y-6">
      <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Quay lại chợ kỹ năng
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card tone={toneFromColor(listing.category_color)} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">{listing.category_name}</Badge>
              <Badge tone="neutral">
                {listing.format === "online" ? <Monitor aria-hidden="true" /> : <MapPin aria-hidden="true" />}
                {FORMAT_LABELS[listing.format]}
              </Badge>
              <Badge tone="neutral">{EXPERIENCE_LABELS[listing.experience_level]}</Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl">{listing.title}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
              <Rating value={Number(listing.avg_rating)} count={listing.review_count} />
              <span className="inline-flex items-center gap-1">
                <Users className="size-4" aria-hidden="true" />
                {listing.completed_sessions} buổi đã hoàn thành
              </span>
              <span>{listing.credits_per_hour} Cheese / giờ học</span>
            </div>
            {listing.format !== "online" && listing.location ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-bold">
                <MapPin className="size-4" aria-hidden="true" />
                {listing.location}
              </p>
            ) : null}
          </Card>

          <Card className="space-y-3">
            <CardTitle>Giới thiệu</CardTitle>
            <p className="text-sm leading-relaxed whitespace-pre-line">{listing.description}</p>
          </Card>

          <Card className="space-y-3">
            <CardTitle>Bạn sẽ học được gì</CardTitle>
            <ul className="space-y-2">
              {listing.learning_outcomes.map((outcome) => (
                <li key={outcome} className="flex gap-2 text-sm font-medium">
                  <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {outcome}
                </li>
              ))}
            </ul>
          </Card>

          {listing.teaching_method || listing.prerequisites ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {listing.teaching_method ? (
                <Card className="space-y-3">
                  <CardTitle>Cách dạy</CardTitle>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{listing.teaching_method}</p>
                </Card>
              ) : null}
              {listing.prerequisites ? (
                <Card className="space-y-3">
                  <CardTitle>Cần biết trước</CardTitle>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{listing.prerequisites}</p>
                </Card>
              ) : null}
            </div>
          ) : null}

          <Card className="space-y-4">
            <CardTitle>Người dạy</CardTitle>
            <div className="flex items-start gap-4">
              <Avatar name={listing.teacher_name} size="lg" />
              <div className="space-y-1">
                <p className="text-lg font-extrabold">{listing.teacher_name}</p>
                <p className="text-sm text-muted-foreground">
                  {[listing.teacher_major, listing.university_name].filter(Boolean).join(" · ") ||
                    "Chưa cập nhật trường và ngành học"}
                </p>
                {listing.teacher_bio ? <p className="pt-1 text-sm leading-relaxed">{listing.teacher_bio}</p> : null}
              </div>
            </div>
          </Card>

          <Card className="space-y-4">
            <CardTitle>Đánh giá từ người học ({listing.review_count})</CardTitle>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Chưa có đánh giá nào. Đánh giá chỉ được gửi sau khi buổi học hoàn thành.
              </p>
            ) : (
              <ul className="space-y-4">
                {reviews.map((review) => (
                  <li key={review.id} className="space-y-1.5 border-b-2 border-dashed border-border/30 pb-4 last:border-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar name={review.reviewer?.full_name ?? "Thành viên"} size="sm" />
                        <span className="text-sm font-extrabold">{review.reviewer?.full_name ?? "Thành viên"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Stars value={review.rating} />
                        <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
                      </div>
                    </div>
                    {review.comment ? <p className="text-sm leading-relaxed">{review.comment}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-4" id="dat-lich">
            <CardTitle>Đặt lịch học</CardTitle>
            {isOwner ? (
              <>
                <Alert tone="info">Đây là bài đăng của bạn.</Alert>
                <ButtonLink href={`/teach/${listing.id}`} variant="secondary" block>
                  Quản lý bài đăng và khung giờ
                </ButtonLink>
              </>
            ) : slots.length === 0 ? (
              <EmptyState
                icon={<CalendarX />}
                title="Chưa có lịch trống"
                description="Người dạy chưa mở khung giờ mới. Hãy quay lại sau hoặc xem kỹ năng khác."
                className="border-0 px-0 py-4"
              />
            ) : !user ? (
              <>
                <p className="text-sm font-medium">
                  Có {slots.length} khung giờ đang trống. Đăng nhập để đặt lịch — tài khoản mới được tặng 2 Cheese.
                </p>
                <ButtonLink href={loginHref(`/marketplace/${listing.id}`)} block>
                  Đăng nhập để đặt lịch
                </ButtonLink>
                <ButtonLink href="/register" variant="secondary" block>
                  Tạo tài khoản
                </ButtonLink>
              </>
            ) : (
              <>
                <p className="text-sm font-bold">
                  Số dư của bạn: <span className="bg-main px-1.5">{account?.available ?? 0} Cheese</span>
                </p>
                <BookingForm
                  available={account?.available ?? 0}
                  slots={slots.map((slot) => ({
                    id: slot.id,
                    label: formatSessionRange(slot.starts_at, slot.ends_at),
                    durationHours: slot.duration_hours,
                  }))}
                />
              </>
            )}
            <p className="text-xs text-muted-foreground">
              Hủy trước giờ học ít nhất {FREE_CANCEL_HOURS} tiếng: hoàn 100%. Người dạy từ chối hoặc hủy: hoàn 100%.
            </p>
          </Card>

          {user && !isOwner ? (
            <details className="brutal bg-surface p-4">
              <summary className="cursor-pointer text-sm font-bold">Báo cáo bài đăng này</summary>
              <div className="pt-4">
                <ReportListingForm listingId={listing.id} />
              </div>
            </details>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export default function ListingPage({ params }: PageProps<"/marketplace/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ListingContent params={params} />
    </Suspense>
  );
}
