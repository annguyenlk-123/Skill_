import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inbox } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getBusinessContact, getMyApplications, type BusinessContact, type MyApplication } from "@/lib/data/projects";
import { withdrawApplicationAction } from "@/lib/actions/projects";
import { formatDate, formatVnd } from "@/lib/format";
import { ActionButtonForm } from "@/components/forms/action-form";
import { GuestNotice } from "@/components/layout/guest";
import { PageHeader } from "@/components/ui/display";
import { ApplicationStatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đơn ứng tuyển của tôi" };

function ApplicationCard({ application, contact }: { application: MyApplication; contact: BusinessContact | null }) {
  const project = application.project;
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-lg font-extrabold break-words">
            {project ? (
              <Link href={`/internships/${project.id}`} className="hover:underline">
                {project.title}
              </Link>
            ) : (
              "Dự án không còn hiển thị"
            )}
          </p>
          <p className="text-sm text-muted-foreground">
            {[
              project?.business?.company_name,
              project ? formatVnd(project.compensation_vnd) : null,
              project ? `${project.duration_days} ngày` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <ApplicationStatusBadge status={application.status} />
      </div>

      <dl className="space-y-1 text-sm">
        <div>
          <dt className="inline font-bold">Ngày nộp: </dt>
          <dd className="inline">{formatDate(application.created_at)}</dd>
        </div>
        {application.business_note ? (
          <div>
            <dt className="inline font-bold">Lời nhắn từ doanh nghiệp: </dt>
            <dd className="inline">{application.business_note}</dd>
          </div>
        ) : null}
        {application.completed_at ? (
          <div>
            <dt className="inline font-bold">Hoàn thành: </dt>
            <dd className="inline">{formatDate(application.completed_at)} · đã ghi vào hồ sơ năng lực</dd>
          </div>
        ) : null}
      </dl>

      {contact ? (
        <div className="rounded-base border-2 border-border bg-mint-soft p-3 text-sm">
          <p className="font-extrabold">Liên hệ doanh nghiệp để bắt đầu</p>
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
    </Card>
  );
}

async function ApplicationsContent() {
  const user = await getStudentViewer();
  if (!user) return <GuestNotice next="/internships/applications" />;
  const applications = await getMyApplications(user.id);

  if (applications.length === 0) {
    return (
      <EmptyState
        icon={<Inbox />}
        title="Bạn chưa ứng tuyển dự án nào"
        description="Xem các dự án đang tuyển và ứng tuyển bằng hồ sơ năng lực của bạn."
        action={<ButtonLink href="/internships">Xem dự án đang tuyển</ButtonLink>}
      />
    );
  }

  // Contact details are returned by the database only for accepted applications.
  const contacts = await Promise.all(
    applications.map((application) =>
      ["accepted", "completed"].includes(application.status) ? getBusinessContact(application.id) : null,
    ),
  );

  return (
    <ul className="space-y-4">
      {applications.map((application, index) => (
        <li key={application.id}>
          <ApplicationCard application={application} contact={contacts[index]} />
        </li>
      ))}
    </ul>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Dự án thực chiến"
        title="Đơn ứng tuyển của tôi"
        description="Theo dõi trạng thái từng đơn. Khi được nhận, thông tin liên hệ của doanh nghiệp sẽ hiện tại đây."
        action={
          <ButtonLink href="/internships" variant="secondary">
            Xem dự án
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <ApplicationsContent />
      </Suspense>
    </div>
  );
}
