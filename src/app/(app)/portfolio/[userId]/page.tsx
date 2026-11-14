import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  ExternalLink,
  GraduationCap,
  Info,
  Pencil,
  Star,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getPortfolio } from "@/lib/data/portfolio";
import { getOrigin } from "@/lib/origin";
import { PORTFOLIO_KIND_LABELS, VERIFIED_SKILL_RULE } from "@/lib/constants";
import { formatDate, formatRating } from "@/lib/format";
import { Avatar, Rating, Stars, StatCard } from "@/components/ui/display";
import { ShareLink } from "@/components/ui/share-link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Hồ sơ năng lực" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function PortfolioContent({ params }: Pick<PageProps<"/portfolio/[userId]">, "params">) {
  const { userId } = await params;
  if (!UUID.test(userId)) notFound();

  const [portfolio, viewer, origin] = await Promise.all([
    getPortfolio(userId),
    getCurrentUser().catch(() => null),
    getOrigin(),
  ]);
  if (!portfolio) notFound();

  const { owner, summary, skills, projects, items, reviews } = portfolio;
  const isOwner = viewer?.id === owner.id;
  const verified = skills.filter((skill) => skill.is_verified);
  const school = [owner.major, owner.year_of_study ? `Năm ${owner.year_of_study}` : null, owner.university?.name]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-8">
      <Card tone="main-soft" className="dot-grid space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">Hồ sơ năng lực</p>
            {/* The avatar is centred on the name only, not on the whole text block. */}
            <div className="flex min-w-0 items-center gap-4">
              <Avatar name={owner.full_name} size="lg" />
              <h1 className="min-w-0 text-3xl break-words sm:text-4xl">{owner.full_name}</h1>
            </div>
            <p className="text-sm font-medium">{school || "Sinh viên"}</p>
          </div>
          {isOwner ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              <ButtonLink href="/portfolio/edit" size="sm">
                <Pencil aria-hidden="true" />
                Thêm kinh nghiệm
              </ButtonLink>
              <ButtonLink href="/profile" variant="secondary" size="sm">
                Sửa thông tin
              </ButtonLink>
            </div>
          ) : null}
        </div>

        {owner.bio ? <p className="max-w-3xl text-sm leading-relaxed whitespace-pre-line">{owner.bio}</p> : null}

        <div className="flex flex-wrap items-center gap-2">
          {verified.map((skill) => (
            <Badge key={skill.category_id} tone="mint" className="px-3 py-1 text-sm">
              <BadgeCheck aria-hidden="true" />
              {skill.category_name}
            </Badge>
          ))}
          {summary.review_count > 0 ? (
            <Badge className="px-3 py-1 text-sm">
              <Star className="fill-main" aria-hidden="true" />
              {formatRating(summary.avg_rating)} / 5 từ {summary.review_count} đánh giá
            </Badge>
          ) : null}
        </div>

        {isOwner ? (
          <ShareLink url={`${origin}/portfolio/${owner.id}`} />
        ) : null}
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Giờ đã dạy"
          value={summary.teaching_hours}
          hint={`${summary.teaching_sessions} buổi hoàn thành`}
          icon={<GraduationCap />}
          tone="bg-mint-soft"
        />
        <StatCard
          label="Giờ đã học"
          value={summary.learning_hours}
          hint={`${summary.learning_sessions} buổi hoàn thành`}
          icon={<BookOpen />}
          tone="bg-blue-soft"
        />
        <StatCard
          label="Đánh giá"
          value={summary.review_count > 0 ? formatRating(summary.avg_rating) : "—"}
          hint={summary.review_count > 0 ? `${summary.review_count} đánh giá từ người học` : "Chưa có đánh giá"}
          icon={<Star />}
          tone="bg-pink-soft"
        />
        <StatCard
          label="Dự án thực chiến"
          value={summary.completed_projects}
          hint="Doanh nghiệp xác nhận"
          icon={<BriefcaseBusiness />}
          tone="bg-lavender-soft"
        />
      </div>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          Các con số trên được hệ thống tính từ những buổi học cả hai bên đã xác nhận hoàn thành và những dự án doanh
          nghiệp đã xác nhận. Sinh viên không tự sửa được.
        </span>
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <BadgeCheck className="size-5" aria-hidden="true" />
              Kỹ năng đã dạy trên nền tảng
            </CardTitle>
            <CardDescription>
              Một kỹ năng được gắn nhãn “Đã xác thực” khi có ít nhất {VERIFIED_SKILL_RULE.sessions} buổi dạy hoàn thành,{" "}
              {VERIFIED_SKILL_RULE.reviews} đánh giá và điểm trung bình từ {formatRating(VERIFIED_SKILL_RULE.rating)}.
            </CardDescription>
          </div>
          {skills.length === 0 ? (
            <EmptyState title="Chưa có buổi dạy nào hoàn thành" description="Kỹ năng sẽ xuất hiện ở đây sau buổi dạy đầu tiên." />
          ) : (
            <ul className="space-y-3">
              {skills.map((skill) => (
                <li key={skill.category_id} className="rounded-base border-2 border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold">{skill.category_name}</p>
                    {skill.is_verified ? (
                      <Badge tone="mint">
                        <BadgeCheck aria-hidden="true" />
                        Đã xác thực
                      </Badge>
                    ) : (
                      <Badge tone="muted">Đang tích lũy</Badge>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span className="font-bold">{skill.teaching_hours} giờ dạy</span>
                    <span className="text-muted-foreground">{skill.completed_sessions} buổi</span>
                    <Rating value={skill.avg_rating} count={skill.review_count} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <BriefcaseBusiness className="size-5" aria-hidden="true" />
              Dự án thực chiến đã hoàn thành
            </CardTitle>
            <CardDescription>Chỉ gồm các dự án mà doanh nghiệp đã xác nhận sinh viên hoàn thành.</CardDescription>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              title="Chưa có dự án nào hoàn thành"
              action={isOwner ? <ButtonLink href="/internships">Xem dự án đang tuyển</ButtonLink> : undefined}
            />
          ) : (
            <ul className="space-y-3">
              {projects.map((project) => (
                <li key={project.project_id} className="rounded-base border-2 border-border p-3">
                  <p className="font-extrabold break-words">{project.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {project.company_name} · {project.duration_days} ngày · Hoàn thành {formatDate(project.completed_at)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {project.required_skills.map((skill) => (
                      <Badge key={skill}>{skill}</Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {reviews.length > 0 ? (
        <section className="space-y-4" aria-labelledby="reviews-heading">
          <h2 id="reviews-heading" className="text-xl">
            Nhận xét từ người học
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <Card className="flex h-full flex-col gap-3">
                  <Stars value={review.rating} />
                  <p className="text-sm leading-relaxed">{review.comment}</p>
                  <p className="mt-auto text-xs font-bold text-muted-foreground">
                    {review.reviewer?.full_name ?? "Thành viên"} · {formatDate(review.created_at)}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>Kinh nghiệm và sản phẩm tự khai</CardTitle>
            <CardDescription>
              Phần này do sinh viên tự cung cấp và chưa được Skill-Barter kiểm chứng. Hãy xem sản phẩm qua đường dẫn kèm theo.
            </CardDescription>
          </div>
          {isOwner ? (
            <ButtonLink href="/portfolio/edit" variant="secondary" size="sm">
              Quản lý
            </ButtonLink>
          ) : null}
        </div>

        {owner.skills_to_teach.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-bold">Kỹ năng tự khai</p>
            <div className="flex flex-wrap gap-1.5">
              {owner.skills_to_teach.map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
          </div>
        ) : null}

        {items.length === 0 ? (
          <EmptyState
            title="Chưa có mục nào"
            description={isOwner ? "Thêm kinh nghiệm, dự án cá nhân hoặc sản phẩm mẫu để doanh nghiệp hiểu bạn hơn." : undefined}
            action={isOwner ? <ButtonLink href="/portfolio/edit">Thêm mục đầu tiên</ButtonLink> : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-base border-2 border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="lavender">{PORTFOLIO_KIND_LABELS[item.kind]}</Badge>
                  <Badge tone="muted">Tự khai</Badge>
                </div>
                <p className="mt-2 font-extrabold break-words">{item.title}</p>
                {item.organization || item.period ? (
                  <p className="text-sm text-muted-foreground">{[item.organization, item.period].filter(Boolean).join(" · ")}</p>
                ) : null}
                {item.description ? <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{item.description}</p> : null}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {item.skills.map((skill) => (
                    <Badge key={skill}>{skill}</Badge>
                  ))}
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap underline underline-offset-4"
                    >
                      Xem sản phẩm
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!viewer ? (
        <p className="text-sm text-muted-foreground">
          Bạn là doanh nghiệp?{" "}
          <Link href="/register?type=business" className="font-bold text-foreground underline underline-offset-4">
            Tạo tài khoản doanh nghiệp
          </Link>{" "}
          để đăng dự án và mời sinh viên ứng tuyển.
        </p>
      ) : null}
    </div>
  );
}

export default function PortfolioPage({ params }: PageProps<"/portfolio/[userId]">) {
  return (
    <Suspense fallback={<PageSkeleton cards={4} />}>
      <PortfolioContent params={params} />
    </Suspense>
  );
}
