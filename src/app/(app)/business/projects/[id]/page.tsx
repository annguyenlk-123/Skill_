import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CircleCheck, ExternalLink, UsersRound } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { getBusinessProject, getMyBusiness, getProjectApplicants, type Applicant } from "@/lib/data/business";
import { getCategories } from "@/lib/data/reference";
import { completeApplicationAction, setProjectStatusAction } from "@/lib/actions/business";
import { formatDate, formatDateTime, vietnamDateInputFromNow } from "@/lib/format";
import { matchedSkills } from "@/lib/matching";
import { ActionButtonForm } from "@/components/forms/action-form";
import { ApplicationDecisionForm, ProjectForm } from "@/components/forms/business-forms";
import { Avatar, PageHeader } from "@/components/ui/display";
import { ApplicationStatusBadge, Badge, ProjectStatusBadge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";
import type { Project } from "@/types/domain";

export const metadata: Metadata = { title: "Quản lý dự án" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


function ApplicantCard({ applicant, project, seatsLeft }: { applicant: Applicant; project: Project; seatsLeft: number }) {
  const student = applicant.student;
  const name = student?.full_name ?? "Sinh viên";
  const matches = matchedSkills(project.required_skills, student?.skills_to_teach ?? []);
  const canDecide = ["pending", "shortlisted"].includes(applicant.status) && ["open", "closed"].includes(project.status);

  return (
    <li className="rounded-base border-2 border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} />
          <div className="min-w-0">
            <p className="truncate font-extrabold">{name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {[student?.major, student?.university?.short_name ?? student?.university?.name].filter(Boolean).join(" · ") ||
                "Chưa cập nhật trường / ngành"}
            </p>
          </div>
        </div>
        <ApplicationStatusBadge status={applicant.status} />
      </div>

      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{applicant.cover_note}</p>

      <dl className="mt-3 space-y-1 text-sm">
        <div>
          <dt className="inline font-bold">Liên hệ: </dt>
          <dd className="inline break-words">{applicant.contact}</dd>
        </div>
        <div>
          <dt className="inline font-bold">Ứng tuyển lúc: </dt>
          <dd className="inline">{formatDateTime(applicant.created_at)}</dd>
        </div>
        {applicant.business_note ? (
          <div>
            <dt className="inline font-bold">Lời nhắn đã gửi: </dt>
            <dd className="inline">{applicant.business_note}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {matches.length > 0 ? (
          matches.map((skill) => (
            <Badge key={skill} tone="mint">
              Khớp: {skill}
            </Badge>
          ))
        ) : (
          <Badge tone="muted">Chưa khớp kỹ năng tự khai nào</Badge>
        )}
        {student ? (
          <Link
            href={`/portfolio/${student.id}`}
            className="inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap underline underline-offset-4"
          >
            Xem hồ sơ năng lực
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      {canDecide ? (
        <div className="mt-4 rounded-base border-2 border-border bg-muted p-3">
          <ApplicationDecisionForm applicationId={applicant.id} status={applicant.status} seatsLeft={seatsLeft} />
        </div>
      ) : null}

      {applicant.status === "accepted" && project.status !== "removed" ? (
        <div className="mt-4 rounded-base border-2 border-border bg-mint-soft p-3">
          <p className="mb-2 text-sm font-medium">
            Khi sinh viên đã bàn giao đủ sản phẩm, hãy xác nhận để dự án được ghi vào hồ sơ năng lực của bạn ấy.
          </p>
          <ActionButtonForm
            action={completeApplicationAction}
            fields={{ id: applicant.id }}
            label="Xác nhận hoàn thành"
            variant="mint"
            icon={<CircleCheck aria-hidden="true" />}
            confirm="Xác nhận sinh viên này đã hoàn thành dự án? Thao tác không thể hoàn tác."
          />
        </div>
      ) : null}
    </li>
  );
}

async function ProjectContent({ params, searchParams }: PageProps<"/business/projects/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  await requireBusiness(`/business/projects/${id}`);
  const business = await getMyBusiness();
  if (!business) notFound();
  const project = await getBusinessProject(business.id, id);
  if (!project) notFound();

  const [categories, applicants, query] = await Promise.all([getCategories(), getProjectApplicants(id), searchParams]);
  const locked = project.status === "removed";
  const taken = applicants.filter((a) => a.status === "accepted" || a.status === "completed").length;
  const seatsLeft = project.positions - taken;
  const visibleApplicants = applicants.filter((a) => a.status !== "withdrawn");
  const withdrawn = applicants.length - visibleApplicants.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/business/projects"
          className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Tất cả dự án
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ProjectStatusBadge status={project.status} />
          <Badge>
            Đã nhận {taken}/{project.positions}
          </Badge>
        </div>
      </div>

      {query.created === "1" ? (
        <Alert tone="success" title={project.status === "open" ? "Dự án đã được đăng" : "Đã lưu bản nháp"}>
          {project.status === "open"
            ? "Sinh viên đã có thể thấy và ứng tuyển dự án này. Bạn sẽ nhận thông báo khi có ứng viên."
            : "Bấm “Mở tuyển” khi bạn sẵn sàng nhận đơn."}
        </Alert>
      ) : null}

      {locked ? (
        <Alert tone="error" title="Dự án đã bị quản trị viên gỡ">
          {project.moderation_note ?? "Bạn không thể chỉnh sửa cho đến khi quản trị viên khôi phục dự án."}
        </Alert>
      ) : (
        <div className="flex flex-wrap gap-2">
          {project.status === "draft" || project.status === "closed" ? (
            <ActionButtonForm
              action={setProjectStatusAction}
              fields={{ id: project.id, intent: "open" }}
              label="Mở tuyển"
              variant="mint"
            />
          ) : null}
          {project.status === "open" ? (
            <ActionButtonForm
              action={setProjectStatusAction}
              fields={{ id: project.id, intent: "close" }}
              label="Đóng tuyển"
            />
          ) : null}
          {project.status === "open" || project.status === "closed" ? (
            <ActionButtonForm
              action={setProjectStatusAction}
              fields={{ id: project.id, intent: "complete" }}
              label="Đánh dấu dự án hoàn thành"
              variant="ghost"
              confirm="Đánh dấu dự án đã hoàn thành? Dự án sẽ ngừng nhận đơn. Hãy xác nhận hoàn thành cho từng sinh viên trước."
            />
          ) : null}
          {project.status === "open" ? (
            <Link
              href={`/internships/${project.id}`}
              className="inline-flex h-9 items-center gap-1 px-2 text-sm font-bold underline underline-offset-4"
            >
              Xem trang công khai
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="space-y-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <UsersRound className="size-5" aria-hidden="true" />
              Ứng viên ({visibleApplicants.length})
            </CardTitle>
            <CardDescription>
              Còn {Math.max(seatsLeft, 0)} vị trí · Hạn nộp đơn {formatDate(project.application_deadline)}
              {withdrawn > 0 ? ` · ${withdrawn} đơn đã rút` : ""}
            </CardDescription>
          </div>
          {visibleApplicants.length === 0 ? (
            <EmptyState
              title="Chưa có ứng viên"
              description={
                project.status === "open"
                  ? "Đơn ứng tuyển sẽ hiện ở đây. Bạn cũng có thể chủ động tìm sinh viên phù hợp."
                  : "Mở tuyển để sinh viên có thể ứng tuyển."
              }
            />
          ) : (
            <ul className="space-y-3">
              {visibleApplicants.map((applicant) => (
                <ApplicantCard key={applicant.id} applicant={applicant} project={project} seatsLeft={seatsLeft} />
              ))}
            </ul>
          )}
        </Card>

        <Card className="h-fit">
          <CardTitle className="mb-4">Nội dung dự án</CardTitle>
          <fieldset disabled={locked || project.status === "completed"} className="min-w-0">
            <ProjectForm categories={categories} project={project} minDeadline={vietnamDateInputFromNow(1)} />
          </fieldset>
        </Card>
      </div>
    </div>
  );
}

export default function BusinessProjectPage(props: PageProps<"/business/projects/[id]">) {
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Doanh nghiệp" title="Quản lý dự án" />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <ProjectContent {...props} />
      </Suspense>
    </div>
  );
}
