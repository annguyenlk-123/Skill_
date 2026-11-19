/**
 * VIP membership plans (COMING SOON).
 *
 * Display-only content: there is no subscription, payment or entitlement logic
 * behind these plans yet. Nothing here changes what an account can do today.
 * Prices and benefits come from the product brief — do not add or invent new ones.
 */

import {
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Cheese,
  Crown,
  IdCard,
  ListFilter,
  type LucideIcon,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

export type VipAudience = "student" | "business";

export type VipPlan = {
  id: string;
  name: string;
  /** Price in VND for one `period`; 0 means free. */
  price: number;
  /** Unit shown after the price, e.g. "/tháng". */
  period: string;
  /** Extra price line under the main price (e.g. the quarterly total). */
  priceNote?: string;
  /** Each benefit gets a line icon, like a feature list on a pricing page. */
  benefits: { icon: LucideIcon; text: string }[];
  /** Short factual tag such as "Miễn phí" or "Tiết kiệm hơn". */
  tag?: string;
  /** Visually emphasised card. */
  featured?: boolean;
  /** Fine print shown under the benefits. */
  note?: string;
  comingSoon: boolean;
};

export const STUDENT_PLANS: VipPlan[] = [
  {
    id: "student-monthly",
    name: "VIP Tháng",
    price: 39_000,
    period: "/tháng",
    benefits: [
      { icon: Users, text: "Ưu tiên hỗ trợ ghép cặp học – dạy" },
      { icon: CalendarDays, text: "Quản lý lịch học" },
      { icon: TrendingUp, text: "Theo dõi tiến độ phát triển kỹ năng" },
      { icon: RefreshCw, text: "Gia hạn hằng tháng" },
    ],
    comingSoon: true,
  },
  {
    id: "student-quarterly",
    name: "VIP Quý",
    price: 33_000,
    period: "/tháng",
    benefits: [
      { icon: Crown, text: "Toàn bộ đặc quyền VIP trong 3 tháng" },
      { icon: Wallet, text: "Thanh toán 99.000đ cho mỗi 3 tháng" },
      { icon: RefreshCw, text: "Gia hạn sau mỗi 3 tháng" },
    ],
    tag: "Tiết kiệm hơn",
    featured: true,
    comingSoon: true,
  },
  {
    id: "student-cheese",
    name: "Mua thêm Cheese",
    price: 100_000,
    period: "/Cheese",
    benefits: [{ icon: Cheese, text: "Mua Cheese để học một kỹ năng mà không cần dạy trước" }],
    note: "Số lượng Cheese được mua có thể bị giới hạn để tránh lạm dụng.",
    comingSoon: true,
  },
];

export const BUSINESS_PLANS: VipPlan[] = [
  {
    id: "business-basic",
    name: "Basic",
    price: 0,
    period: "",
    benefits: [{ icon: BriefcaseBusiness, text: "Đăng tối đa 1 dự án mỗi tháng" }, { icon: IdCard, text: "Xem hồ sơ cơ bản của sinh viên" }],
    tag: "Miễn phí",
    comingSoon: false,
  },
  {
    id: "business-business",
    name: "Business",
    price: 1_500_000,
    period: "/tháng",
    benefits: [
      { icon: BriefcaseBusiness, text: "Đăng tối đa 5 dự án mỗi tháng" },
      { icon: ListFilter, text: "Lọc hồ sơ sinh viên theo kỹ năng" },
      { icon: BadgeCheck, text: "Xem hồ sơ kỹ năng đã xác thực" },
    ],
    comingSoon: true,
  },
  {
    id: "business-premium",
    name: "Premium",
    price: 2_500_000,
    period: "/tháng",
    benefits: [
      { icon: BriefcaseBusiness, text: "Đăng tối đa 15 dự án mỗi tháng" },
      { icon: SlidersHorizontal, text: "Bộ lọc ứng viên nâng cao" },
      { icon: Sparkles, text: "Ưu tiên gợi ý ứng viên phù hợp" },
    ],
    featured: true,
    comingSoon: true,
  },
];

export const VIP_AUDIENCES: { id: VipAudience; label: string; plans: VipPlan[] }[] = [
  { id: "student", label: "Sinh viên", plans: STUDENT_PLANS },
  { id: "business", label: "Doanh nghiệp", plans: BUSINESS_PLANS },
];

/** "39000" → "39.000đ"; 0 → "Miễn phí". Deterministic on server and client. */
export function formatVnd(amount: number) {
  if (amount === 0) return "Miễn phí";
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}đ`;
}
