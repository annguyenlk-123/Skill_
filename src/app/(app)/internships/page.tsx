import type { Metadata } from "next";
import { Fragment, Suspense } from "react";
import { BriefcaseBusiness, Search, SearchX, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getOpenProjects, type ProjectFilters } from "@/lib/data/projects";
import { getCategories } from "@/lib/data/reference";
import { WORK_FORMAT_LABELS } from "@/lib/constants";
import { matchedSkills } from "@/lib/matching";
import { canShowAdAfterList, inFeedAdPositions } from "@/lib/ad-placement";
import { getInFeedAd } from "@/lib/ads";
import { DisplayAdCard } from "@/components/ads/display-ad-card";
import { InFeedAdCard } from "@/components/ads/in-feed-ad-card";
import { ProjectCard } from "@/components/projects/project-card";
import { PageHeader } from "@/components/ui/display";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { Alert, EmptyState, PageSkeleton } from "@/components/ui/feedback";
import type { TeachingFormat } from "@/types/domain";

export const metadata: Metadata = { title: "Dự án thực chiến" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SORTS = { newest: "Mới đăng", deadline: "Sắp hết hạn", pay: "Thù lao cao nhất" } as const;
const PAY_OPTIONS = [500_000, 1_000_000, 2_000_000, 5_000_000];
const DAY_OPTIONS = [3, 7, 14];

function parseFilters(params: Record<string, string | string[] | undefined>): ProjectFilters {
  const text = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  const minPay = Number(text("pay"));
  const maxDays = Number(text("days"));
  const format = text("format");
  const sort = text("sort");
  return {
    q: text("q") || undefined,
    category: UUID.test(text("category")) ? text("category") : undefined,
    format: format in WORK_FORMAT_LABELS ? (format as TeachingFormat) : undefined,
    minPay: PAY_OPTIONS.includes(minPay) ? minPay : undefined,
    maxDays: DAY_OPTIONS.includes(maxDays) ? maxDays : undefined,
    sort: sort in SORTS ? (sort as ProjectFilters["sort"]) : "newest",
  };
}

async function InternshipsContent({ searchParams }: Pick<PageProps<"/internships">, "searchParams">) {
  const filters = parseFilters(await searchParams);
  const [projects, categories, user] = await Promise.all([
    getOpenProjects(filters),
    getCategories(),
    getCurrentUser().catch(() => null),
  ]);
  const hasFilters = Boolean(filters.q || filters.category || filters.format || filters.minPay || filters.maxDays);

  // Ads are only slotted in while rendering; the projects and their order are untouched.
  const ad = getInFeedAd();
  const adPositions = ad ? inFeedAdPositions(projects.length, JSON.stringify(filters)) : [];

  // Rule-based suggestions: projects whose required skills overlap the skills
  // the student listed in their profile. Shown only on the unfiltered list.
  const mySkills = user?.profile.role === "student" ? user.profile.skills_to_teach : [];
  const matches = new Map(projects.map((project) => [project.id, matchedSkills(project.required_skills, mySkills)]));
  const suggested = hasFilters
    ? []
    : projects
        .filter((project) => (matches.get(project.id)?.length ?? 0) > 0)
        .sort((a, b) => matches.get(b.id)!.length / b.required_skills.length - matches.get(a.id)!.length / a.required_skills.length)
        .slice(0, 3);

  return (
    <div className="space-y-8">
      {user?.profile.role === "business" ? (
        <Alert tone="info">
          Bạn đang xem danh sách dự án như sinh viên nhìn thấy. Tài khoản doanh nghiệp không thể ứng tuyển.
        </Alert>
      ) : null}

      {/* Plain GET form: filters live in the URL, so results are shareable and work without JS. */}
      <form method="get" className="brutal space-y-6 bg-surface p-5 sm:p-7" role="search">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden="true" />
            <Input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Tìm dự án: viết bài, thiết kế banner, nhập liệu…"
              aria-label="Tìm theo tên dự án"
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="primary">
            <Search aria-hidden="true" />
            Tìm kiếm
          </Button>
        </div>

        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="project-category">Lĩnh vực</Label>
            <Select id="project-category" name="category" defaultValue={filters.category ?? ""}>
              <option value="">Tất cả</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_vi}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="project-format">Hình thức</Label>
            <Select id="project-format" name="format" defaultValue={filters.format ?? ""}>
              <option value="">Tất cả</option>
              {Object.entries(WORK_FORMAT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="project-pay">Thù lao từ</Label>
            <Select id="project-pay" name="pay" defaultValue={filters.minPay ? String(filters.minPay) : ""}>
              <option value="">Tất cả</option>
              {PAY_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value.toLocaleString("vi-VN")} đ
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="project-days">Thời lượng</Label>
            <Select id="project-days" name="days" defaultValue={filters.maxDays ? String(filters.maxDays) : ""}>
              <option value="">Tất cả</option>
              {DAY_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  Tối đa {value} ngày
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="project-sort">Sắp xếp</Label>
            <Select id="project-sort" name="sort" defaultValue={filters.sort}>
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </form>

      {suggested.length > 0 ? (
        <section className="space-y-4" aria-labelledby="suggested-heading">
          <div className="space-y-1">
            <h2 id="suggested-heading" className="flex items-center gap-2 text-xl">
              <Sparkles className="size-5" aria-hidden="true" />
              Phù hợp với kỹ năng của bạn
            </h2>
            <p className="text-sm text-muted-foreground">
              Gợi ý dựa trên các kỹ năng bạn khai trong hồ sơ trùng với yêu cầu của dự án (phần tô xanh).
            </p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {suggested.map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} matched={matches.get(project.id)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {projects.length === 0 ? (
        <EmptyState
          icon={hasFilters ? <SearchX /> : <BriefcaseBusiness />}
          title={hasFilters ? "Chưa có dự án nào khớp bộ lọc" : "Chưa có dự án nào đang tuyển"}
          description={
            hasFilters
              ? "Thử bỏ bớt bộ lọc để xem thêm dự án."
              : "Doanh nghiệp đang được xác minh và sẽ sớm đăng dự án. Trong lúc chờ, hãy dạy vài buổi để hồ sơ năng lực của bạn nổi bật hơn."
          }
          action={
            hasFilters ? (
              <ButtonLink href="/internships" variant="secondary">
                Xóa bộ lọc
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <section className="space-y-4" aria-labelledby="all-heading">
          <h2 id="all-heading" className="text-xl">
            {hasFilters ? "Kết quả" : "Tất cả dự án đang tuyển"} ({projects.length})
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project, index) => (
              <Fragment key={project.id}>
                <li>
                  <ProjectCard project={project} matched={matches.get(project.id)} />
                </li>
                {ad && adPositions.includes(index + 1) ? <InFeedAdCard ad={ad} /> : null}
              </Fragment>
            ))}
          </ul>
        </section>
      )}
      {canShowAdAfterList(projects.length, adPositions) ? <DisplayAdCard /> : null}
    </div>
  );
}

export default function InternshipsPage({ searchParams }: PageProps<"/internships">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dự án thực chiến"
        title="Việc ngắn hạn có thù lao"
        description="Dự án 3–7 ngày từ doanh nghiệp đã được xác minh. Ứng tuyển bằng hồ sơ năng lực của bạn."
        action={
          <ButtonLink href="/internships/applications" variant="secondary">
            Đơn ứng tuyển của tôi
          </ButtonLink>
        }
      />
      <Suspense fallback={<PageSkeleton cards={6} />}>
        <InternshipsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
