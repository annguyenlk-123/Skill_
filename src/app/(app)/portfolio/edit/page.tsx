import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getMyPortfolioItems } from "@/lib/data/portfolio";
import { deletePortfolioItemAction } from "@/lib/actions/projects";
import { PORTFOLIO_KIND_LABELS } from "@/lib/constants";
import { ActionButtonForm } from "@/components/forms/action-form";
import { PortfolioItemForm } from "@/components/forms/project-forms";
import { PageHeader } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Kinh nghiệm và sản phẩm" };

const MAX_ITEMS = 20;

async function EditPortfolioContent() {
  const user = await requireStudent("/portfolio/edit");
  const items = await getMyPortfolioItems(user.id);

  return (
    <div className="space-y-6">
      <Link
        href={`/portfolio/${user.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Xem hồ sơ năng lực
      </Link>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="h-fit space-y-4">
          <div className="space-y-1">
            <CardTitle>Thêm mục mới</CardTitle>
            <CardDescription>
              Các mục này hiển thị công khai với nhãn “Tự khai”. Số giờ dạy, đánh giá và dự án đã hoàn thành được hệ thống
              tự cập nhật, bạn không cần nhập.
            </CardDescription>
          </div>
          {user.profile.is_suspended ? (
            <Alert tone="error">Tài khoản của bạn đang bị tạm khóa nên không thể thêm mục mới.</Alert>
          ) : items.length >= MAX_ITEMS ? (
            <Alert tone="warning">Bạn đã đạt tối đa {MAX_ITEMS} mục. Hãy xóa bớt để thêm mục mới.</Alert>
          ) : (
            <PortfolioItemForm />
          )}
        </Card>

        <Card className="space-y-4">
          <CardTitle>
            Mục đã thêm ({items.length}/{MAX_ITEMS})
          </CardTitle>
          {items.length === 0 ? (
            <EmptyState title="Chưa có mục nào" description="Bắt đầu với một sản phẩm bạn tự hào nhất." />
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.id} className="rounded-base border-2 border-border p-4">
                  <Badge tone="lavender">{PORTFOLIO_KIND_LABELS[item.kind]}</Badge>
                  <p className="mt-2 font-extrabold break-words">{item.title}</p>
                  {item.organization || item.period ? (
                    <p className="text-sm text-muted-foreground">
                      {[item.organization, item.period].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                  {item.description ? <p className="mt-1 text-sm whitespace-pre-line">{item.description}</p> : null}
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-1 inline-flex items-center gap-1 text-sm font-bold break-all underline underline-offset-4"
                    >
                      {item.url}
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : null}
                  <ActionButtonForm
                    action={deletePortfolioItemAction}
                    fields={{ id: item.id }}
                    label="Xóa"
                    variant="ghost"
                    icon={<Trash2 aria-hidden="true" />}
                    confirm="Xóa mục này khỏi hồ sơ năng lực?"
                    className="mt-2"
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function EditPortfolioPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Hồ sơ năng lực"
        title="Kinh nghiệm và sản phẩm"
        description="Bổ sung kinh nghiệm, dự án cá nhân và sản phẩm mẫu để doanh nghiệp hiểu rõ năng lực của bạn."
      />
      <Suspense fallback={<PageSkeleton cards={0} />}>
        <EditPortfolioContent />
      </Suspense>
    </div>
  );
}
