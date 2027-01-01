import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarClock, ChevronRight, Trash2 } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getMyBookings } from "@/lib/data/bookings";
import { clearBookingHistoryAction, hideBookingAction } from "@/lib/actions/history";
import { isBookingFinished } from "@/lib/booking-state";
import { ConfirmSubmitButton } from "@/components/forms/confirm-button";
import { formatSessionRange } from "@/lib/format";
import { GuestNotice } from "@/components/layout/guest";
import { Avatar, PageHeader } from "@/components/ui/display";
import { BookingStatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import type { BookingWithRelations } from "@/types/domain";

export const metadata: Metadata = { title: "Buổi học" };

const TABS = { learning: "Tôi học", teaching: "Tôi dạy" } as const;
type Tab = keyof typeof TABS;

function BookingRow({ booking, tab }: { booking: BookingWithRelations; tab: Tab }) {
  const other = tab === "learning" ? booking.teacher : booking.learner;
  const otherName = other?.full_name ?? "Thành viên";
  return (
    <Link
      href={`/sessions/${booking.id}`}
      className="brutal brutal-press flex items-center gap-3 bg-surface p-4 shadow-brutal-sm"
    >
      <Avatar name={otherName} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate font-extrabold">{booking.listing?.title ?? "Buổi học"}</p>
        <p className="truncate text-sm text-muted-foreground">
          {tab === "learning" ? "Người dạy" : "Người học"}: {otherName}
        </p>
        <p className="text-sm font-bold">{formatSessionRange(booking.starts_at, booking.ends_at)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <BookingStatusBadge status={booking.status} />
        <span className="text-xs font-bold text-muted-foreground">{booking.credits} Cheese</span>
      </div>
      <ChevronRight className="hidden size-5 shrink-0 sm:block" aria-hidden="true" />
    </Link>
  );
}

async function SessionsContent({ searchParams }: Pick<PageProps<"/sessions">, "searchParams">) {
  const user = await getStudentViewer();
  const params = await searchParams;
  const tab: Tab = params.tab === "teaching" ? "teaching" : "learning";
  const bookings = user ? await getMyBookings(user.id, tab === "learning" ? "learner" : "teacher") : [];

  const active = bookings
    .filter((booking) => ["pending", "confirmed", "disputed"].includes(booking.status))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = bookings.filter((booking) => ["completed", "cancelled"].includes(booking.status));

  return (
    <div className="space-y-6">
      {user ? null : <GuestNotice next="/sessions" />}
      <div role="tablist" aria-label="Vai trò" className="inline-flex rounded-base border-2 border-border bg-surface p-1 shadow-brutal-sm">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link
            key={key}
            href={key === "learning" ? "/sessions" : "/sessions?tab=teaching"}
            role="tab"
            aria-selected={tab === key}
            className={cn("rounded-md px-5 py-2 text-sm font-extrabold", tab === key ? "bg-main" : "hover:bg-muted")}
          >
            {TABS[key]}
          </Link>
        ))}
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={<CalendarClock />}
          title={tab === "learning" ? "Bạn chưa đặt buổi học nào" : "Chưa có ai đặt lịch học với bạn"}
          description={
            tab === "learning"
              ? "Khám phá chợ kỹ năng và đặt buổi học đầu tiên bằng 2 Cheese được tặng."
              : "Đăng kỹ năng và mở khung giờ để người học có thể đặt lịch."
          }
          action={
            tab === "learning" ? (
              <ButtonLink href="/marketplace">Khám phá kỹ năng</ButtonLink>
            ) : (
              <ButtonLink href="/teach">Quản lý bài đăng</ButtonLink>
            )
          }
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="active-heading">
            <h2 id="active-heading" className="text-xl">
              Đang diễn ra ({active.length})
            </h2>
            {active.length === 0 ? (
              <p className="text-sm text-muted-foreground">Không có buổi học nào đang chờ.</p>
            ) : (
              <ul className="space-y-3">
                {active.map((booking) => (
                  <li key={booking.id}>
                    <BookingRow booking={booking} tab={tab} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {past.length > 0 ? (
            <section className="space-y-3" aria-labelledby="past-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="past-heading" className="text-xl">
                  Lịch sử ({past.length})
                </h2>
                {past.some(isBookingFinished) ? (
                  <form action={clearBookingHistoryAction}>
                    <input type="hidden" name="role" value={tab === "learning" ? "learner" : "teacher"} />
                    <ConfirmSubmitButton
                      variant="secondary"
                      size="sm"
                      confirmText="Xóa toàn bộ lịch sử buổi học khỏi danh sách của bạn? Cheese và đánh giá không bị ảnh hưởng."
                    >
                      <Trash2 aria-hidden="true" />
                      Xóa lịch sử
                    </ConfirmSubmitButton>
                  </form>
                ) : null}
              </div>
              <ul className="space-y-3">
                {past.map((booking) => (
                  <li key={booking.id} className="flex items-stretch gap-2">
                    <div className="min-w-0 flex-1">
                      <BookingRow booking={booking} tab={tab} />
                    </div>
                    {isBookingFinished(booking) ? (
                      <form action={hideBookingAction} className="flex">
                        <input type="hidden" name="id" value={booking.id} />
                        <ConfirmSubmitButton
                          variant="secondary"
                          className="h-auto w-11 shrink-0 px-0 shadow-brutal-sm"
                          aria-label={`Xóa "${booking.listing?.title ?? "buổi học"}" khỏi lịch sử`}
                          title="Xóa khỏi lịch sử"
                          confirmText="Xóa buổi học này khỏi lịch sử của bạn?"
                        >
                          <Trash2 aria-hidden="true" />
                        </ConfirmSubmitButton>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function SessionsPage({ searchParams }: PageProps<"/sessions">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Buổi học"
        title="Lịch học và dạy của bạn"
        description="Theo dõi yêu cầu đặt lịch, xác nhận hoàn thành và đánh giá sau mỗi buổi."
      />
      <Suspense fallback={<PageSkeleton />}>
        <SessionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
