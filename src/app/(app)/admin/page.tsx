import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminListings,
  getAdminOverview,
  getAdminTransactions,
  getAdminUsers,
  getBookingCases,
  getOpenListingReports,
} from "@/lib/data/admin";
import { adminSetSuspendedAction } from "@/lib/actions/admin";
import { CANCEL_REASON_LABELS, REPORT_REASON_LABELS, TX_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime, formatSessionRange, formatSigned } from "@/lib/format";
import { ActionButtonForm } from "@/components/forms/action-form";
import {
  AdjustCreditsForm,
  CloseReportForm,
  ModerateListingForm,
  ResolveBookingForm,
} from "@/components/forms/admin-forms";
import { PageHeader, StatCard } from "@/components/ui/display";
import { Badge, BookingStatusBadge, ListingStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Quản trị" };

const TABS = {
  cases: "Khiếu nại & tạm giữ",
  reports: "Báo cáo bài đăng",
  listings: "Bài đăng",
  users: "Người dùng",
  transactions: "Giao dịch",
} as const;
type Tab = keyof typeof TABS;

async function CasesTab() {
  const cases = await getBookingCases();
  if (cases.length === 0) {
    return <EmptyState icon={<ShieldCheck />} title="Không có khiếu nại nào cần xử lý" />;
  }
  return (
    <ul className="space-y-5">
      {cases.map(({ booking, reports }) => {
        const openReports = reports.filter((report) => report.status === "open");
        const isHold = booking.status === "cancelled";
        return (
          <li key={booking.id}>
            <Card className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <BookingStatusBadge status={booking.status} />
                  {isHold ? <Badge tone="main">Tạm giữ do hủy sát giờ</Badge> : null}
                  <Badge>{booking.credits} giờ kỹ năng</Badge>
                </div>
                <p className="text-lg font-extrabold">{booking.listing?.title ?? "Buổi học"}</p>
                <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline font-bold">Người dạy: </dt>
                    <dd className="inline">{booking.teacher?.full_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold">Người học: </dt>
                    <dd className="inline">{booking.learner?.full_name ?? "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="inline font-bold">Thời gian: </dt>
                    <dd className="inline">{formatSessionRange(booking.starts_at, booking.ends_at)}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="inline font-bold">Xác nhận hoàn thành: </dt>
                    <dd className="inline">
                      người dạy {booking.teacher_confirmed_at ? "đã xác nhận" : "chưa"}, người học{" "}
                      {booking.learner_confirmed_at ? "đã xác nhận" : "chưa"}
                    </dd>
                  </div>
                  {booking.cancel_reason ? (
                    <div className="sm:col-span-2">
                      <dt className="inline font-bold">Hủy: </dt>
                      <dd className="inline">
                        {CANCEL_REASON_LABELS[booking.cancel_reason]}
                        {booking.cancelled_at ? ` · ${formatDateTime(booking.cancelled_at)}` : ""}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {openReports.length === 0 ? (
                  <p className="rounded-base border-2 border-dashed border-border p-3 text-sm text-muted-foreground">
                    Chưa có khiếu nại nào được gửi cho buổi học này. Người dạy có thể tự nhận giờ kỹ năng sau 72 giờ kể từ
                    lúc hủy.
                  </p>
                ) : (
                  openReports.map((report) => (
                    <div key={report.id} className="rounded-base border-2 border-border bg-muted p-3 text-sm">
                      <p className="font-extrabold">
                        {REPORT_REASON_LABELS[report.reason]} ·{" "}
                        {report.reporter_id === booking.teacher_id ? "người dạy gửi" : "người học gửi"} ·{" "}
                        {formatDateTime(report.created_at)}
                      </p>
                      <p className="mt-1 whitespace-pre-line">{report.details}</p>
                    </div>
                  ))
                )}
                <Link href={`/sessions/${booking.id}`} className="inline-block text-sm font-bold underline underline-offset-4">
                  Mở trang buổi học
                </Link>
              </div>
              <div className="rounded-base border-2 border-border bg-main-soft p-4">
                <ResolveBookingForm bookingId={booking.id} />
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

async function ReportsTab() {
  const reports = await getOpenListingReports();
  if (reports.length === 0) {
    return <EmptyState icon={<ShieldCheck />} title="Không có báo cáo bài đăng nào đang mở" />;
  }
  return (
    <ul className="space-y-5">
      {reports.map((report) => (
        <li key={report.id}>
          <Card className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="danger">{REPORT_REASON_LABELS[report.reason]}</Badge>
                {report.listing ? <ListingStatusBadge status={report.listing.status} /> : null}
              </div>
              <p className="text-lg font-extrabold">{report.listing?.title ?? "Bài đăng đã bị xóa"}</p>
              <p className="text-muted-foreground">
                {report.reporter?.full_name ?? "Thành viên"} báo cáo lúc {formatDateTime(report.created_at)}
              </p>
              <p className="whitespace-pre-line">{report.details}</p>
              {report.listing ? (
                <div className="space-y-2 border-t-2 border-dashed border-border/30 pt-3">
                  <p className="font-bold">Xử lý bài đăng</p>
                  <ModerateListingForm listingId={report.listing.id} isRejected={report.listing.status === "rejected"} />
                </div>
              ) : null}
            </div>
            <div className="rounded-base border-2 border-border bg-muted p-4">
              <p className="mb-2 text-sm font-bold">Đóng báo cáo</p>
              <CloseReportForm reportId={report.id} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

async function ListingsTab() {
  const listings = await getAdminListings();
  if (listings.length === 0) return <EmptyState title="Chưa có bài đăng nào" />;
  return (
    <ul className="space-y-4">
      {listings.map((listing) => (
        <li key={listing.id}>
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ListingStatusBadge status={listing.status} />
                  <span className="text-xs text-muted-foreground">{formatDate(listing.created_at)}</span>
                </div>
                <p className="font-extrabold break-words">{listing.title}</p>
                <p className="text-sm text-muted-foreground">Người đăng: {listing.teacher?.full_name ?? "—"}</p>
              </div>
              {listing.status === "published" ? (
                <Link href={`/marketplace/${listing.id}`} className="text-sm font-bold underline underline-offset-4">
                  Xem trang công khai
                </Link>
              ) : null}
            </div>
            {listing.moderation_note ? (
              <p className="text-sm">
                <strong>Ghi chú kiểm duyệt:</strong> {listing.moderation_note}
              </p>
            ) : null}
            <ModerateListingForm listingId={listing.id} isRejected={listing.status === "rejected"} />
          </Card>
        </li>
      ))}
    </ul>
  );
}

async function UsersTab({ search, adminId }: { search?: string; adminId: string }) {
  const users = await getAdminUsers(search);
  return (
    <div className="space-y-5">
      <form method="get" className="flex max-w-lg gap-2" role="search">
        <input type="hidden" name="tab" value="users" />
        <Input type="search" name="q" defaultValue={search} placeholder="Tìm theo họ tên…" aria-label="Tìm người dùng" />
        <Button type="submit" variant="secondary">
          <Search aria-hidden="true" />
          Tìm
        </Button>
      </form>
      {users.length === 0 ? (
        <EmptyState title="Không tìm thấy người dùng" />
      ) : (
        <ul className="space-y-4">
          {users.map((user) => (
            <li key={user.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-extrabold">{user.full_name}</p>
                      {user.role === "admin" ? <Badge tone="lavender">Quản trị viên</Badge> : null}
                      {user.is_suspended ? <Badge tone="danger">Đang bị khóa</Badge> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Tham gia {formatDate(user.created_at)} · Số dư {user.account?.available ?? 0} · Tạm giữ{" "}
                      {user.account?.reserved ?? 0}
                    </p>
                  </div>
                  {user.id !== adminId ? (
                    <ActionButtonForm
                      action={adminSetSuspendedAction}
                      fields={{ id: user.id, suspended: user.is_suspended ? "false" : "true" }}
                      label={user.is_suspended ? "Mở khóa" : "Tạm khóa"}
                      variant={user.is_suspended ? "mint" : "danger"}
                      confirm={user.is_suspended ? undefined : `Tạm khóa tài khoản ${user.full_name}?`}
                    />
                  ) : null}
                </div>
                <details>
                  <summary className="cursor-pointer text-sm font-bold">Điều chỉnh giờ kỹ năng</summary>
                  <div className="pt-3">
                    <AdjustCreditsForm userId={user.id} />
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function TransactionsTab() {
  const transactions = await getAdminTransactions();
  if (transactions.length === 0) return <EmptyState title="Chưa có giao dịch nào" />;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b-2 border-border text-xs tracking-wide uppercase">
            <th scope="col" className="py-2 pr-3 font-extrabold">Thời gian</th>
            <th scope="col" className="py-2 pr-3 font-extrabold">Người dùng</th>
            <th scope="col" className="py-2 pr-3 font-extrabold">Loại</th>
            <th scope="col" className="py-2 pr-3 font-extrabold">Mô tả</th>
            <th scope="col" className="py-2 pr-3 text-right font-extrabold">Khả dụng</th>
            <th scope="col" className="py-2 text-right font-extrabold">Tạm giữ</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.id} className="border-b border-border/20 align-top last:border-0">
              <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">{formatDateTime(tx.created_at)}</td>
              <td className="py-2.5 pr-3 font-bold">{tx.user?.full_name ?? "—"}</td>
              <td className="py-2.5 pr-3">
                <Badge>{TX_TYPE_LABELS[tx.type]}</Badge>
              </td>
              <td className="py-2.5 pr-3">{tx.description}</td>
              <td className="py-2.5 pr-3 text-right font-black tabular-nums">
                {tx.amount === 0 ? "—" : formatSigned(tx.amount)}
              </td>
              <td className="py-2.5 text-right font-bold tabular-nums text-muted-foreground">
                {tx.reserved_delta === 0 ? "—" : formatSigned(tx.reserved_delta)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

async function AdminContent({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  // Redirects non-admins. Every admin RPC re-checks the role inside the database.
  const admin = await requireAdmin();
  const params = await searchParams;
  const tab: Tab = typeof params.tab === "string" && params.tab in TABS ? (params.tab as Tab) : "cases";
  const search = typeof params.q === "string" ? params.q : undefined;
  const overview = await getAdminOverview();

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Người dùng" value={overview.users} />
        <StatCard label="Bài đang hiển thị" value={overview.publishedListings} tone="bg-mint-soft" />
        <StatCard label="Buổi đang mở" value={overview.activeBookings} tone="bg-blue-soft" />
        <StatCard label="Buổi hoàn thành" value={overview.completedBookings} tone="bg-lavender-soft" />
        <StatCard label="Khiếu nại chờ xử lý" value={overview.openCases} tone={overview.openCases > 0 ? "bg-danger-soft" : "bg-surface"} />
        <StatCard label="Báo cáo bài đăng" value={overview.openReports} tone={overview.openReports > 0 ? "bg-main-soft" : "bg-surface"} />
      </div>

      <nav aria-label="Mục quản trị" className="flex flex-wrap gap-2">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link
            key={key}
            href={`/admin?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={cn(
              "rounded-full border-2 border-border px-4 py-1.5 text-sm font-bold",
              tab === key ? "bg-foreground text-background" : "bg-surface hover:bg-main",
            )}
          >
            {TABS[key]}
          </Link>
        ))}
      </nav>

      {tab === "cases" ? <CasesTab /> : null}
      {tab === "reports" ? <ReportsTab /> : null}
      {tab === "listings" ? <ListingsTab /> : null}
      {tab === "users" ? <UsersTab search={search} adminId={admin.id} /> : null}
      {tab === "transactions" ? <TransactionsTab /> : null}
    </div>
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Quản trị"
        title="Kiểm duyệt và giám sát"
        description="Giải quyết khiếu nại, kiểm duyệt bài đăng, quản lý người dùng và theo dõi sổ giao dịch giờ kỹ năng."
      />
      <Suspense fallback={<PageSkeleton cards={6} />}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
