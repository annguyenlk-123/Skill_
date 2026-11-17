import type { Metadata } from "next";
import { Building2, GraduationCap, Sparkles } from "lucide-react";
import { VIP_AUDIENCES } from "@/lib/vip-plans";
import { PageHeader } from "@/components/ui/display";
import { Alert } from "@/components/ui/feedback";
import { PlanCard } from "@/components/vip/plan-card";

export const metadata: Metadata = {
  title: "Gói VIP",
  description: "Các gói thành viên VIP dành cho sinh viên và doanh nghiệp trên Miceskill — sắp ra mắt.",
};

const AUDIENCE_META = {
  student: {
    icon: GraduationCap,
    anchor: "sinh-vien",
    intro: "Học nhanh hơn với hỗ trợ ghép cặp ưu tiên, quản lý lịch học và theo dõi tiến độ kỹ năng.",
  },
  business: {
    icon: Building2,
    anchor: "doanh-nghiep",
    intro: "Đăng nhiều dự án hơn và tìm đúng sinh viên nhờ bộ lọc kỹ năng và hồ sơ đã xác thực.",
  },
} as const;

/** Public preview of the upcoming VIP plans. Display only: no checkout, no entitlements. */
export default function VipPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Miceskill VIP"
        title="Gói thành viên VIP"
        description="Xem trước các gói trả phí sắp ra mắt cho sinh viên và doanh nghiệp. Mọi tính năng hiện tại của Miceskill vẫn miễn phí như bình thường."
      />

      <Alert tone="info" title="Sắp ra mắt">
        Các gói VIP chưa mở đăng ký và chưa nhận thanh toán. Hãy theo dõi Miceskill để không bỏ lỡ ngày ra mắt chính
        thức nhé!
      </Alert>

      <nav aria-label="Chọn nhóm gói" className="flex flex-wrap gap-2">
        {VIP_AUDIENCES.map((audience) => {
          const Icon = AUDIENCE_META[audience.id].icon;
          return (
            <a
              key={audience.id}
              href={`#${AUDIENCE_META[audience.id].anchor}`}
              className="brutal brutal-press inline-flex items-center gap-2 bg-surface px-4 py-2 text-sm font-bold shadow-brutal-sm"
            >
              <Icon className="size-4" aria-hidden="true" />
              Gói cho {audience.label.toLowerCase()}
            </a>
          );
        })}
      </nav>

      {VIP_AUDIENCES.map((audience) => {
        const meta = AUDIENCE_META[audience.id];
        const Icon = meta.icon;
        return (
          <section key={audience.id} id={meta.anchor} aria-labelledby={`${meta.anchor}-title`} className="scroll-mt-24 space-y-5">
            <div className="flex items-start gap-3">
              <span className="brutal flex size-11 shrink-0 items-center justify-center bg-leaf shadow-brutal-sm">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2 id={`${meta.anchor}-title`} className="text-2xl sm:text-3xl">
                  Dành cho {audience.label.toLowerCase()}
                </h2>
                <p className="text-sm text-muted-foreground sm:text-base">{meta.intro}</p>
              </div>
            </div>
            <ul className="grid gap-5 md:grid-cols-3">
              {audience.plans.map((plan) => (
                <li key={plan.id}>
                  <PlanCard plan={plan} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <div className="brutal dot-grid flex flex-col items-start gap-3 bg-main-soft p-6 sm:flex-row sm:items-center">
        <Sparkles className="size-6 shrink-0" aria-hidden="true" />
        <p className="text-sm font-semibold sm:text-base">
          Giá và quyền lợi có thể được điều chỉnh trước khi ra mắt. Chưa có khoản phí nào được thu, và số dư Cheese của
          bạn không thay đổi.
        </p>
      </div>
    </div>
  );
}
