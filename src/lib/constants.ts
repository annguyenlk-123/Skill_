import type {
  BookingStatus,
  CancelReason,
  CreditTxType,
  ExperienceLevel,
  ListingStatus,
  ReportReason,
  TeachingFormat,
} from "@/types/domain";

export const APP_NAME = "Skill-Barter";
export const TIME_ZONE = "Asia/Ho_Chi_Minh";
/** Vietnam has no DST, so a fixed offset is safe when parsing local form input. */
export const TIME_ZONE_OFFSET = "+07:00";

export const SIGNUP_BONUS_CREDITS = 2;
export const SESSION_DURATIONS = [1, 2, 3] as const;
export const FREE_CANCEL_HOURS = 12;
export const APPEAL_WINDOW_HOURS = 72;

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: "Cơ bản",
  intermediate: "Trung cấp",
  advanced: "Nâng cao",
};

export const FORMAT_LABELS: Record<TeachingFormat, string> = {
  online: "Trực tuyến",
  offline: "Trực tiếp",
  hybrid: "Linh hoạt",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  draft: "Bản nháp",
  published: "Đang hiển thị",
  paused: "Tạm dừng",
  rejected: "Bị gỡ",
  archived: "Đã xóa",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
  disputed: "Đang khiếu nại",
};

export const CANCEL_REASON_LABELS: Record<CancelReason, string> = {
  teacher_rejected: "Người dạy từ chối yêu cầu",
  teacher_cancelled: "Người dạy hủy buổi học",
  learner_cancelled: "Người học hủy buổi học",
  learner_late_cancelled: "Người học hủy sát giờ (dưới 12 tiếng)",
  mutual: "Hai bên đồng ý hủy",
  admin: "Quản trị viên hủy sau khiếu nại",
};

export const TX_TYPE_LABELS: Record<CreditTxType, string> = {
  signup_bonus: "Quà chào mừng",
  booking_reserve: "Giữ chỗ buổi học",
  booking_refund: "Hoàn giờ kỹ năng",
  learning_expense: "Chi cho buổi học",
  teaching_reward: "Thưởng dạy học",
  cancellation_fee: "Phí hủy sát giờ",
  cancellation_compensation: "Bù do bị hủy sát giờ",
  admin_adjustment: "Điều chỉnh của quản trị viên",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  no_show: "Đối phương không tham gia",
  poor_quality: "Chất lượng dạy kém",
  misleading: "Mô tả sai sự thật",
  inappropriate: "Nội dung không phù hợp",
  credit_abuse: "Nghi ngờ gian lận giờ kỹ năng",
  late_cancel_appeal: "Khiếu nại hủy sát giờ",
  other: "Lý do khác",
};

/** Reasons a user may pick manually (late_cancel_appeal is set by the system). */
export const SELECTABLE_REPORT_REASONS: ReportReason[] = [
  "no_show",
  "poor_quality",
  "misleading",
  "inappropriate",
  "credit_abuse",
  "other",
];
