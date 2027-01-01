import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Bell,
  BookOpen,
  CalendarClock,
  CircleCheck,
  Cheese,
  GraduationCap,
  PartyPopper,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getMyBookings } from "@/lib/data/bookings";
import { getMarketplaceListings, getMyListings } from "@/lib/data/listings";
import { EMPTY_ACTIVITY_STATS, getActivityStats, getCreditAccount, getNotifications } from "@/lib/data/wallet";
import { markNotificationsReadAction } from "@/lib/actions/profile";
import { clearNotificationsAction, deleteNotificationAction } from "@/lib/actions/history";
import { ConfirmSubmitButton } from "@/components/forms/confirm-button";
import { formatDateTime, formatRating, formatSessionRange } from "@/lib/format";
import { GuestNotice, loginHref } from "@/components/layout/guest";
import { ListingCard } from "@/components/listings/listing-card";
import { StatCard } from "@/components/ui/display";
import { BookingStatusBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/domain";

export const metadata: Metadata = { title: "Bảng điều khiển" };

/** Transparent profile-completion checklist (each item is worth the same). */
function profileChecklist(profile: Profile | null, hasListing: boolean) {
  return [
    { label: "Chọn trường đại học", done: Boolean(profile?.university_id) },
    { label: "Thêm ngành và năm học", done: Boolean(profile?.major && profile.year_of_study) },
    { label: "Viết giới thiệu ngắn", done: Boolean(profile?.bio) },
    { label: "Thêm kỹ năng có thể dạy", done: Boolean(profile?.skills_to_teach.length) },
    { label: "Thêm kỹ năng muốn học", done: Boolean(profile?.skills_to_learn.length) },
    { label: "Đăng kỹ năng đầu tiên", done: hasListing },
  ];
}

async function DashboardContent() {
  const user = await getStudentViewer();
  const [account, stats, learning, teaching, notifications, myListings, popular] = await Promise.all([
    user ? getCreditAccount(user.id) : null,
    user ? getActivityStats(user.id) : EMPTY_ACTIVITY_STATS,
    user ? getMyBookings(user.id, "learner") : [],
    user ? getMyBookings(user.id, "teacher") : [],
    user ? getNotifications(user.id) : [],
    user ? getMyListings(user.id) : [],
    getMarketplaceListings({ sort: "popular", availableOnly: true }),
  ]);

  const upcoming = [...learning, ...teaching]
    .filter((booking) => booking.status === "pending" || booking.status === "confirmed")
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 5);
  const recommended = popular.filter((listing) => listing.teacher_id !== user?.id).slice(0, 3);
  const checklist = profileChecklist(user?.profile ?? null, myListings.length > 0);
  const completion = Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100);
  const unread = notifications.filter((notification) => !notification.read_at).length;
  const firstName = user ? user.profile.full_name.trim().split(/\s+/).at(-1) : "bạn";

  return (
    <div className="space-y-8">
      <header className="space-y-1.5">
        <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">Bảng điều khiển</p>
        <h1 className="text-3xl sm:text-4xl">
          Chào {firstName}
          {/* Sized in em so the drawing spans exactly from the baseline to the top of "Ch"
              (lucide icons keep 2/24 of padding on each side, hence 0.92em and the small drop). */}
          <PartyPopper className="ml-2 inline-block size-[0.92em] align-[-0.077em]" aria-hidden="true" />
        </h1>
        <p className="text-muted-foreground">Hôm nay bạn muốn dạy hay học điều gì?</p>
      </header>

      {user ? null : <GuestNotice next="/dashboard" />}

      {user?.profile.is_suspended ? (
        <Alert tone="error" title="Tài khoản đang bị tạm khóa">
          Bạn không thể đặt lịch hoặc đăng kỹ năng. Vui lòng liên hệ quản trị viên.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div className="brutal dot-grid relative flex flex-col justify-between gap-6 overflow-hidden bg-main p-6 shadow-brutal-lg">
          <div aria-hidden="true" className="absolute -right-5 -bottom-5 size-24 rounded-full border-2 border-border bg-leaf" />
          <div className="relative">
            <p className="flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase">
              <Cheese className="size-4" aria-hidden="true" />
              Cheese khả dụng
            </p>
            <p className="mt-2 text-6xl font-black tabular-nums">{account?.available ?? 0}</p>
            {account && account.reserved > 0 ? (
              <p className="mt-1 text-sm font-bold">+ {account.reserved} đang tạm giữ</p>
            ) : null}
          </div>
          <div className="relative flex flex-wrap gap-2">
            <ButtonLink href="/wallet" variant="secondary" size="sm">
              Xem ví
            </ButtonLink>
            <ButtonLink href="/marketplace" variant="secondary" size="sm">
              Tìm kỹ năng để học
            </ButtonLink>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Giờ đã dạy" value={stats.teachingHours} icon={<GraduationCap />} tone="bg-mint-soft" />
          <StatCard label="Giờ đã học" value={stats.learningHours} icon={<BookOpen />} tone="bg-blue-soft" />
          <StatCard label="Buổi hoàn thành" value={stats.completedSessions} icon={<CircleCheck />} tone="bg-lavender-soft" />
          <StatCard
            label="Đánh giá"
            value={stats.reviewCount > 0 ? formatRating(stats.avgRating) : "—"}
            hint={stats.reviewCount > 0 ? `${stats.reviewCount} đánh giá từ người học` : "Chưa có đánh giá"}
            icon={<Star />}
            tone="bg-pink-soft"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="size-5" aria-hidden="true" />
              Buổi học sắp tới
            </CardTitle>
            <Link href="/sessions" className="text-sm font-bold underline underline-offset-4">
              Xem tất cả
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              title="Chưa có buổi học nào sắp tới"
              description="Đặt một buổi học hoặc mở khung giờ dạy để bắt đầu."
              className="border-0 px-0 py-4"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <ButtonLink href="/marketplace" size="sm">
                    Khám phá kỹ năng
                  </ButtonLink>
                  <ButtonLink href="/teach" variant="secondary" size="sm">
                    Dạy kỹ năng
                  </ButtonLink>
                </div>
              }
            />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((booking) => {
                const teaches = booking.teacher_id === user?.id;
                return (
                  <li key={booking.id}>
                    <Link
                      href={`/sessions/${booking.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-base border-2 border-border bg-background px-3.5 py-3 transition-colors hover:bg-main-soft"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold">{booking.listing?.title ?? "Buổi học"}</p>
                        <p className="text-xs font-bold text-muted-foreground">
                          {teaches ? "Bạn dạy" : "Bạn học"} · {formatSessionRange(booking.starts_at, booking.ends_at)}
                        </p>
                      </div>
                      <BookingStatusBadge status={booking.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card tone={completion === 100 ? "mint-soft" : "surface"} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Hồ sơ hoàn thiện {completion}%</CardTitle>
              <Link href={user ? "/profile" : loginHref("/profile")} className="text-sm font-bold underline underline-offset-4">
                Cập nhật
              </Link>
            </div>
            <div
              className="h-4 overflow-hidden rounded-full border-2 border-border bg-surface"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Mức độ hoàn thiện hồ sơ"
            >
              <div className="h-full border-r-2 border-border bg-main" style={{ width: `${completion}%` }} />
            </div>
            <ul className="grid gap-1.5 text-sm font-medium sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {checklist.map((item) => (
                <li key={item.label} className={cn("flex items-center gap-2", item.done && "text-muted-foreground line-through")}>
                  <CircleCheck className={cn("size-4 shrink-0", !item.done && "opacity-25")} aria-hidden="true" />
                  {item.label}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <Bell className="size-5" aria-hidden="true" />
                Thông báo
                {unread > 0 ? (
                  <span className="rounded-full border-2 border-border bg-pink px-2 text-xs font-black">{unread}</span>
                ) : null}
              </CardTitle>
              <div className="flex flex-wrap justify-end gap-1">
                {unread > 0 ? (
                  <form action={markNotificationsReadAction}>
                    <Button type="submit" variant="ghost" size="sm">
                      Đánh dấu đã đọc
                    </Button>
                  </form>
                ) : null}
                {notifications.length > 0 ? (
                  <form action={clearNotificationsAction}>
                    <ConfirmSubmitButton variant="ghost" size="sm" confirmText="Xóa tất cả thông báo? Không thể khôi phục.">
                      <Trash2 aria-hidden="true" />
                      Xóa tất cả
                    </ConfirmSubmitButton>
                  </form>
                ) : null}
              </div>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có thông báo nào.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.map((notification) => {
                  const content = (
                    <>
                      <p className="flex items-center gap-2 text-sm font-extrabold">
                        {!notification.read_at ? (
                          <span className="size-2 shrink-0 rounded-full bg-blue" aria-label="Chưa đọc" />
                        ) : null}
                        {notification.title}
                      </p>
                      {notification.body ? <p className="text-sm text-muted-foreground">{notification.body}</p> : null}
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(notification.created_at)}</p>
                    </>
                  );
                  return (
                    <li
                      key={notification.id}
                      className="flex items-start gap-2 border-b-2 border-dashed border-border/30 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        {notification.link?.startsWith("/") ? (
                          <Link href={notification.link} className="block hover:underline">
                            {content}
                          </Link>
                        ) : (
                          content
                        )}
                      </div>
                      <form action={deleteNotificationAction}>
                        <input type="hidden" name="id" value={notification.id} />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Xóa thông báo "${notification.title}"`}
                          title="Xóa thông báo"
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <section className="space-y-4" aria-labelledby="recommended-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recommended-heading" className="text-xl">
            Kỹ năng đang có lịch trống
          </h2>
          <Link href="/marketplace" className="shrink-0 text-sm font-bold whitespace-nowrap underline underline-offset-4">
            Xem chợ kỹ năng
          </Link>
        </div>
        {recommended.length === 0 ? (
          <EmptyState
            title="Chưa có kỹ năng nào đang mở lịch"
            description="Cộng đồng đang lớn dần. Bạn có thể là người mở lịch dạy đầu tiên."
            action={<ButtonLink href="/teach/new">Đăng kỹ năng của bạn</ButtonLink>}
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {recommended.map((listing) => (
              <li key={listing.id}>
                <ListingCard listing={listing} href={`/marketplace/${listing.id}`} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton cards={4} />}>
      <DashboardContent />
    </Suspense>
  );
}
