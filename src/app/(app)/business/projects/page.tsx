import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BriefcaseBusiness, ChevronRight, Plus } from "lucide-react";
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
import { PageHeader } from "@/components/ui/display";
import { Badge, ProjectStatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Dự án của tôi" };

async function ProjectsContent() {
  await requireBusiness("/business/projects");
  const business = await getMyBusiness();
  if (!business) {
    return <Alert tone="error">Không tìm thấy hồ sơ doanh nghiệp của tài khoản này.</Alert>;
  }
  const projects = await getBusinessProjects(business.id);
  const counts = await getApplicationCounts(projects.map((project) => project.id));

  return (
    <div className="space-y-6">
      <VerificationNotice business={business} />

      {projects.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness />}
          title="Chưa có dự án nào"
          description="Dự án thực chiến là công việc ngắn, có thù lao, thường kéo dài 3 đến 7 ngày."
          action={
            business.status === "verified" ? (
              <ButtonLink href="/business/projects/new">
                <Plus aria-hidden="true" />
                Đăng dự án đầu tiên
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {projects.map((project) => {
            const entry = counts[project.id];
            const waiting = awaitingDecision(entry);
            return (
              <li key={project.id}>
                <Link
                  href={`/business/projects/${project.id}`}
                  className="brutal brutal-press flex items-center gap-3 bg-surface p-4 shadow-brutal-sm"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ProjectStatusBadge status={project.status} />
                      {waiting > 0 ? <Badge tone="pink">{waiting} đơn chờ xử lý</Badge> : null}
                    </div>
                    <p className="font-extrabold break-words">{project.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatVnd(project.compensation_vnd)} · {project.duration_days} ngày · Hạn nộp{" "}
                      {formatDate(project.application_deadline)} · Đã nhận {seatsTaken(entry)}/{project.positions}
                    </p>
                  </div>
                  <ChevronRight className="hidden size-5 shrink-0 sm:block" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function BusinessProjectsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Doanh nghiệp"
        title="Dự án của tôi"
        description="Đăng dự án, theo dõi ứng viên và xác nhận khi sinh viên hoàn thành công việc."
        action={
          <ButtonLink href="/business/projects/new">
            <Plus aria-hidden="true" />
            Đăng dự án mới
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <ProjectsContent />
      </Suspense>
    </div>
  );
}
