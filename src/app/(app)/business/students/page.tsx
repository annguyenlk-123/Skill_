import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search, SearchX } from "lucide-react";
import { requireBusiness } from "@/lib/auth";
import { searchStudents, type StudentFilters } from "@/lib/data/portfolio";
import { getUniversities } from "@/lib/data/reference";
import { Avatar, PageHeader, Rating } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Tìm sinh viên" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseFilters(params: Record<string, string | string[] | undefined>): StudentFilters {
  const text = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  return {
    q: text("q") || undefined,
    skill: text("skill") || undefined,
    university: UUID.test(text("university")) ? text("university") : undefined,
    experienced: params.experienced === "1",
  };
}

async function StudentsContent({ searchParams }: Pick<PageProps<"/business/students">, "searchParams">) {
  await requireBusiness("/business/students");
  const filters = parseFilters(await searchParams);
  const [students, universities] = await Promise.all([searchStudents(filters), getUniversities()]);
  const hasFilters = Boolean(filters.q || filters.skill || filters.university || filters.experienced);

  return (
    <div className="space-y-8">
      <form method="get" className="brutal space-y-5 bg-surface p-5 sm:p-7" role="search">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="student-skill">Kỹ năng</Label>
            <Input id="student-skill" name="skill" defaultValue={filters.skill} placeholder="Canva, Excel, Content…" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="student-q">Tên hoặc ngành học</Label>
            <Input id="student-q" name="q" defaultValue={filters.q} placeholder="Marketing" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="student-university">Trường</Label>
            <Select id="student-university" name="university" defaultValue={filters.university ?? ""}>
              <option value="">Tất cả</option>
              {universities.map((university) => (
                <option key={university.id} value={university.id}>
                  {university.short_name ?? university.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              name="experienced"
              value="1"
              defaultChecked={filters.experienced}
              className="size-5 cursor-pointer rounded border-2 border-border accent-blue"
            />
            Chỉ hiện sinh viên đã có buổi dạy hoàn thành
          </label>
          <Button type="submit" variant="primary">
            <Search aria-hidden="true" />
            Tìm sinh viên
          </Button>
        </div>
      </form>

      {students.length === 0 ? (
        <EmptyState
          icon={<SearchX />}
          title={hasFilters ? "Không có sinh viên nào khớp bộ lọc" : "Chưa có sinh viên nào"}
          description={hasFilters ? "Thử bỏ bớt điều kiện hoặc tìm theo một kỹ năng khác." : undefined}
          action={
            hasFilters ? (
              <ButtonLink href="/business/students" variant="secondary">
                Xóa bộ lọc
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-bold text-muted-foreground">
            {students.length} sinh viên · sắp xếp theo số giờ dạy đã được xác nhận
          </p>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {students.map((student) => (
              <li key={student.id}>
                <Link
                  href={`/portfolio/${student.id}`}
                  className="brutal brutal-press flex h-full flex-col gap-3 bg-surface p-5"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={student.full_name} />
                    <div className="min-w-0">
                      <p className="truncate font-extrabold">{student.full_name}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {[student.major, student.university_short_name ?? student.university_name]
                          .filter(Boolean)
                          .join(" · ") || "Chưa cập nhật trường / ngành"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {student.skills_to_teach.length > 0 ? (
                      student.skills_to_teach.slice(0, 6).map((skill) => <Badge key={skill}>{skill}</Badge>)
                    ) : (
                      <span className="text-sm text-muted-foreground">Chưa khai kỹ năng</span>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-dashed border-border/30 pt-3 text-sm">
                    <Rating value={student.avg_rating} count={student.review_count} />
                    <span className="font-bold">{student.teaching_hours} giờ dạy</span>
                    <span className="text-muted-foreground">{student.completed_sessions} buổi</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function BusinessStudentsPage({ searchParams }: PageProps<"/business/students">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Doanh nghiệp"
        title="Tìm sinh viên"
        description="Lọc theo kỹ năng và xem hồ sơ năng lực. Số giờ dạy và đánh giá đến từ các buổi học đã hoàn thành trên nền tảng."
      />
      <Suspense fallback={<PageSkeleton cards={6} />}>
        <StudentsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
