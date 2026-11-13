import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BriefcaseBusiness, ChevronRight, CircleCheck, Inbox, Plus, UserCheck } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import {
  awaitingDecision,
  getApplicationCounts,
  getBusinessProjects,
  getMyBusiness,
  seatsTaken,
} from "@/lib/data/business";
import { formatDate, formatVnd } from "@/lib/format";
import { VerificationNotice } from "@/components/business/verification-notice";
import { StatCard } from "@/components/ui/display";
import { BusinessStatusBadge, ProjectStatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Bảng điều khiển doanh nghiệp" };

async function BusinessDashboardContent() {
  const user = await requireBusiness("/business");
  const business = await getMyBusiness();
  if (!business) {
    return <Alert tone="error">Không tìm thấy hồ sơ doanh nghiệp của tài khoản này. Vui lòng liên hệ quản trị viên.</Alert>;
  }

  const projects = await getBusinessProjects(business.id);
  const counts = await getApplicationCounts(projects.map((project) => project.id));
  const totals = Object.values(counts).reduce<{ waiting: number; accepted: number; completed: number }>(
    (sum, entry) => ({
      waiting: sum.waiting + awaitingDecision(entry),
      accepted: sum.accepted + (entry.accepted ?? 0),
      completed: sum.completed + (entry.completed ?? 0),
    }),
    { waiting: 0, accepted: 0, completed: 0 },
  );
  const openProjects = projects.filter((project) => project.status === "open").length;
  const recent = projects.filter((project) => project.status !== "removed").slice(0, 5);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">Doanh nghiệp</p>
          <h1 className="text-3xl sm:text-4xl">{business.company_name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <BusinessStatusBadge status={business.status} />
            <span>Người liên hệ: {user.profile.full_name}</span>
          </div>
        </div>
        {business.status === "verified" ? (
          <ButtonLink href="/business/projects/new">
            <Plus aria-hidden="true" />
            Đăng dự án mới
          </ButtonLink>
        ) : null}
      </header>

      {user.profile.is_suspended ? (
        <Alert tone="error" title="Tài khoản đang bị tạm khóa">
          Bạn không thể đăng dự án hoặc xử lý đơn ứng tuyển. Vui lòng liên hệ quản trị viên.
        </Alert>
      ) : null}

      <VerificationNotice business={business} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Đang tuyển" value={openProjects} icon={<BriefcaseBusiness />} tone="bg-main-soft" />
        <StatCard label="Đơn chờ xử lý" value={totals.waiting} icon={<Inbox />} tone="bg-pink-soft" />
        <StatCard label="Đang làm việc" value={totals.accepted} icon={<UserCheck />} tone="bg-blue-soft" />
        <StatCard label="Đã hoàn thành" value={totals.completed} icon={<CircleCheck />} tone="bg-mint-soft" />
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <BriefcaseBusiness className="size-5" aria-hidden="true" />
            Dự án gần đây
          </CardTitle>
          <Link href="/business/projects" className="shrink-0 text-sm font-bold whitespace-nowrap underline underline-offset-4">
            Xem tất cả
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness />}
            title="Chưa có dự án nào"
            description="Đăng một dự án ngắn từ 3 đến 7 ngày để tìm sinh viên phù hợp."
            action={
              business.status === "verified" ? <ButtonLink href="/business/projects/new">Đăng dự án đầu tiên</ButtonLink> : undefined
            }
          />
        ) : (
          <ul className="space-y-3">
            {recent.map((project) => {
              const entry = counts[project.id];
              const waiting = awaitingDecision(entry);
              return (
                <li key={project.id}>
                  <Link
                    href={`/business/projects/${project.id}`}
                    className="brutal brutal-press flex items-center gap-3 bg-surface p-4 shadow-brutal-sm"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-extrabold">{project.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatVnd(project.compensation_vnd)} · {project.duration_days} ngày · Hạn nộp{" "}
                        {formatDate(project.application_deadline)}
                      </p>
                      <p className="text-sm font-bold">
                        Đã nhận {seatsTaken(entry)}/{project.positions}
                        {waiting > 0 ? ` · ${waiting} đơn chờ xử lý` : ""}
                      </p>
                    </div>
                    <ProjectStatusBadge status={project.status} />
                    <ChevronRight className="hidden size-5 shrink-0 sm:block" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function BusinessDashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton cards={4} />}>
      <BusinessDashboardContent />
    </Suspense>
  );
}
