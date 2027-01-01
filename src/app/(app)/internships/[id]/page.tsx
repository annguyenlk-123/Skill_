import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Banknote, CalendarClock, Clock, ExternalLink, Flag, MapPin, UsersRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getBusinessContact, getMyApplication, getProject } from "@/lib/data/projects";
import { withdrawApplicationAction } from "@/lib/actions/projects";
import { WORK_FORMAT_LABELS } from "@/lib/constants";
import { isProjectAcceptingApplications } from "@/lib/booking-state";
import { formatDate, formatVnd } from "@/lib/format";
import { matchedSkills } from "@/lib/matching";
import { ActionButtonForm } from "@/components/forms/action-form";
import { ApplyForm, ReportProjectForm } from "@/components/forms/project-forms";
import { Avatar } from "@/components/ui/display";
import { ApplicationStatusBadge, Badge, ProjectStatusBadge } from "@/components/ui/badge";
import { loginHref } from "@/components/layout/guest";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";
import type { CurrentUser, ProjectApplication, ProjectWithBusiness } from "@/types/domain";

export const metadata: Metadata = { title: "Chi tiết dự án" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ApplicationPanel({
  project,
  user,
  application,
  accepting,
}: {
  project: ProjectWithBusiness;
  user: CurrentUser | null;
  application: ProjectApplication | null;
  accepting: boolean;
}) {
  if (!user) {
    return (
      <div className="space-y-3">
        <CardDescription>Đăng nhập bằng tài khoản sinh viên để ứng tuyển dự án này.</CardDescription>
        <ButtonLink href={loginHref(`/internships/${project.id}`)} block>
          Đăng nhập để ứng tuyển
        </ButtonLink>
      </div>
    );
  }
  if (user.profile.role === "business") {
    return <CardDescription>Tài khoản doanh nghiệp không thể ứng tuyển dự án.</CardDescription>;
  }

  if (application && application.status !== "withdrawn") {
    const contact = ["accepted", "completed"].includes(application.status)
      ? await getBusinessContact(application.id)
      : null;
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">Đơn của bạn:</span>
          <ApplicationStatusBadge status={application.status} />
        </div>
        {application.business_note ? (
          <p className="text-sm">
            <strong>Lời nhắn từ doanh nghiệp:</strong> {application.business_note}
          </p>
        ) : null}
        {contact ? (
          <div className="rounded-base border-2 border-border bg-mint-soft p-3 text-sm">
            <p className="font-extrabold">Liên hệ doanh nghiệp</p>
            {contact.contact_email ? <p className="break-words">Email: {contact.contact_email}</p> : null}
            {contact.contact_phone ? <p>Điện thoại / Zalo: {contact.contact_phone}</p> : null}
          </div>
        ) : null}
        {["pending", "shortlisted", "accepted"].includes(application.status) ? (
          <ActionButtonForm
            action={withdrawApplicationAction}
            fields={{ id: application.id }}
            label="Rút đơn"
            variant="secondary"
            confirm="Rút đơn ứng tuyển khỏi dự án này?"
          />
        ) : null}
        <Link href="/internships/applications" className="text-sm font-bold underline underline-offset-4">
          Xem tất cả đơn của tôi
        </Link>
      </div>
    );
  }

  if (!accepting) {
    return <CardDescription>Dự án này hiện không nhận thêm đơn ứng tuyển.</CardDescription>;
  }
  if (user.profile.is_suspended) {
    return <Alert tone="error">Tài khoản của bạn đang bị tạm khóa nên không thể ứng tuyển.</Alert>;
  }
  return (
    <div className="space-y-3">
      <CardDescription>
        Doanh nghiệp sẽ xem{" "}
        <Link href={`/portfolio/${user.id}`} className="font-bold text-foreground underline underline-offset-4">
          hồ sơ năng lực
        </Link>{" "}
        của bạn cùng với đơn này.
      </CardDescription>
      <ApplyForm projectId={project.id} defaultContact={user.email} />
    </div>
  );
}

async function ProjectContent({ params }: Pick<PageProps<"/internships/[id]">, "params">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const [project, user] = await Promise.all([getProject(id), getCurrentUser().catch(() => null)]);
  if (!project || project.status === "draft") notFound();

  const application = user && user.profile.role !== "business" ? await getMyApplication(user.id, id) : null;
  const accepting = isProjectAcceptingApplications(project) && project.business?.status === "verified";
  const company = project.business?.company_name ?? "Doanh nghiệp";
  const matched = user?.profile.role === "student" ? matchedSkills(project.required_skills, user.profile.skills_to_teach) : [];

  return (
    <div className="space-y-6">
      <Link href="/internships" className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Tất cả dự án
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card className="space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {accepting ? <Badge tone="mint">Đang tuyển</Badge> : <ProjectStatusBadge status={project.status === "open" ? "closed" : project.status} />}
                <Badge>{WORK_FORMAT_LABELS[project.work_format]}</Badge>
              </div>
              <h1 className="text-3xl sm:text-4xl">{project.title}</h1>
              <div className="flex items-center gap-2.5">
                <Avatar name={company} size="sm" />
                <p className="text-sm font-bold">
                  {company}
                  {project.business?.industry ? (
                    <span className="font-medium text-muted-foreground"> · {project.business.industry}</span>
                  ) : null}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Banknote, label: "Thù lao", value: formatVnd(project.compensation_vnd) },
                { icon: Clock, label: "Thời lượng", value: `${project.duration_days} ngày` },
                { icon: UsersRound, label: "Số vị trí", value: String(project.positions) },
                { icon: CalendarClock, label: "Hạn nộp đơn", value: formatDate(project.application_deadline) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-base border-2 border-border bg-muted p-3">
                  <dt className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide uppercase">
                    <Icon className="size-3.5" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="mt-1 text-sm font-black break-words tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>

            <section className="space-y-2">
              <h2 className="text-lg">Mô tả công việc</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line">{project.description}</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg">Sản phẩm cần bàn giao</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line">{project.deliverables}</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg">Kỹ năng yêu cầu</h2>
              <div className="flex flex-wrap gap-1.5">
                {project.required_skills.map((skill) => (
                  <Badge key={skill} tone={matched.includes(skill) ? "mint" : "neutral"}>
                    {skill}
                  </Badge>
                ))}
              </div>
              {matched.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tô xanh: kỹ năng trùng với những gì bạn khai trong hồ sơ ({matched.length}/{project.required_skills.length}).
                </p>
              ) : null}
            </section>

            {project.location ? (
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <MapPin className="size-4" aria-hidden="true" />
                {project.location}
              </p>
            ) : null}
          </Card>

          <details className="brutal group bg-surface shadow-brutal-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
              <Flag className="size-4" aria-hidden="true" />
              Báo cáo dự án này
            </summary>
            <div className="px-5 pb-5">
              {user ? (
                <ReportProjectForm projectId={project.id} />
              ) : (
                <Link href={loginHref(`/internships/${project.id}`)} className="text-sm font-bold underline underline-offset-4">
                  Đăng nhập để gửi báo cáo
                </Link>
              )}
            </div>
          </details>
        </div>

        <div className="space-y-6">
          <Card tone="main-soft" className="space-y-4">
            <CardTitle>Ứng tuyển</CardTitle>
            <ApplicationPanel project={project} user={user} application={application} accepting={accepting} />
          </Card>

          <Card className="space-y-3">
            <CardTitle>Về doanh nghiệp</CardTitle>
            <div className="flex items-center gap-2.5">
              <Avatar name={company} />
              <div className="min-w-0">
                <p className="truncate font-extrabold">{company}</p>
                {project.business?.status === "verified" ? <Badge tone="mint">Đã xác minh</Badge> : null}
              </div>
            </div>
            {project.business?.description ? (
              <p className="text-sm leading-relaxed whitespace-pre-line">{project.business.description}</p>
            ) : null}
            {project.business?.website ? (
              <a
                href={project.business.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-1 text-sm font-bold break-all underline underline-offset-4"
              >
                {project.business.website}
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : null}
          </Card>

          <Alert tone="info" title="Thanh toán ngoài nền tảng">
            Thù lao do doanh nghiệp và sinh viên tự thỏa thuận và thanh toán trực tiếp. Miceskill không giữ hay chuyển
            tiền, và không thu phí.
          </Alert>
        </div>
      </div>
    </div>
  );
}

export default function ProjectPage({ params }: PageProps<"/internships/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton cards={0} />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}
