import type { Metadata } from "next";
import { Suspense } from "react";
import { UserRound } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getUniversities } from "@/lib/data/reference";
import { getActivityStats } from "@/lib/data/wallet";
import { formatDate, formatRating } from "@/lib/format";
import { ProfileForm } from "@/components/forms/profile-form";
import { loginHref } from "@/components/layout/guest";
import { Avatar, PageHeader } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Hồ sơ của tôi" };

async function ProfileContent() {
  const user = await getStudentViewer();
  if (!user) {
    return (
      <EmptyState
        icon={<UserRound />}
        title="Bạn chưa có hồ sơ"
        description="Đăng nhập để thêm trường, ngành học và những kỹ năng bạn muốn dạy hoặc học."
        action={<ButtonLink href={loginHref("/profile")}>Đăng nhập</ButtonLink>}
      />
    );
  }
  const [universities, stats] = await Promise.all([getUniversities(), getActivityStats(user.id)]);
  const university = universities.find((item) => item.id === user.profile.university_id);

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Card tone="main-soft" className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar name={user.profile.full_name} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-xl font-black">{user.profile.full_name}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <p className="text-sm font-bold">
            {[user.profile.major, university?.name].filter(Boolean).join(" · ") || "Chưa cập nhật trường và ngành học"}
          </p>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-base border-2 border-border bg-surface p-2">
              <dt className="text-[11px] font-bold text-muted-foreground">Giờ dạy</dt>
              <dd className="text-xl font-black tabular-nums">{stats.teachingHours}</dd>
            </div>
            <div className="rounded-base border-2 border-border bg-surface p-2">
              <dt className="text-[11px] font-bold text-muted-foreground">Giờ học</dt>
              <dd className="text-xl font-black tabular-nums">{stats.learningHours}</dd>
            </div>
            <div className="rounded-base border-2 border-border bg-surface p-2">
              <dt className="text-[11px] font-bold text-muted-foreground">Đánh giá</dt>
              <dd className="text-xl font-black tabular-nums">
                {stats.reviewCount > 0 ? formatRating(stats.avgRating) : "—"}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            Tham gia từ {formatDate(user.profile.created_at)}. Các con số trên được tính từ những buổi học đã hoàn thành
            trên nền tảng.
          </p>
        </Card>

        {user.profile.skills_to_teach.length + user.profile.skills_to_learn.length > 0 ? (
          <Card className="space-y-3">
            {user.profile.skills_to_teach.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-extrabold">Có thể dạy (tự khai)</p>
                <div className="flex flex-wrap gap-1.5">
                  {user.profile.skills_to_teach.map((skill) => (
                    <Badge key={skill} tone="mint">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            {user.profile.skills_to_learn.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-extrabold">Muốn học</p>
                <div className="flex flex-wrap gap-1.5">
                  {user.profile.skills_to_learn.map((skill) => (
                    <Badge key={skill} tone="blue">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>

      <Card className="space-y-5">
        <CardTitle>Thông tin cá nhân</CardTitle>
        <ProfileForm profile={user.profile} universities={universities} />
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Hồ sơ"
        title="Hồ sơ của tôi"
        description="Thông tin này hiển thị cho các thành viên khác khi bạn dạy hoặc học cùng họ. Email không được công khai."
      />
      <Suspense fallback={<PageSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}
