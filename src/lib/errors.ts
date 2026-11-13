import { SupabaseNotConfiguredError } from "@/lib/supabase/server";

/** Machine-readable codes raised by the database functions -> Vietnamese messages. */
const DB_ERROR_MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: "Bạn cần đăng nhập để thực hiện thao tác này.",
  ACCOUNT_SUSPENDED: "Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  ACCOUNT_NOT_FOUND: "Không tìm thấy ví giờ kỹ năng của tài khoản.",
  SLOT_NOT_FOUND: "Khung giờ này không còn tồn tại.",
  SLOT_TAKEN: "Khung giờ này vừa có người đặt. Hãy chọn khung giờ khác.",
  SLOT_IN_PAST: "Khung giờ này đã qua.",
  SLOT_TOO_FAR: "Chỉ có thể mở khung giờ trong vòng 90 ngày tới.",
  LISTING_UNAVAILABLE: "Kỹ năng này hiện không nhận đặt lịch.",
  LISTING_NOT_FOUND: "Không tìm thấy bài đăng kỹ năng.",
  CANNOT_BOOK_OWN_LISTING: "Bạn không thể đặt lịch học kỹ năng của chính mình.",
  TIME_CONFLICT: "Bạn đã có một buổi học khác trùng thời gian này.",
  INSUFFICIENT_CREDITS: "Bạn không đủ giờ kỹ năng. Hãy dạy một buổi để nhận thêm.",
  BOOKING_NOT_FOUND: "Không tìm thấy buổi học.",
  BOOKING_NOT_FINISHED: "Chỉ có thể xóa khỏi lịch sử các buổi học đã kết thúc và đã xử lý xong giờ kỹ năng.",
  INVALID_STATUS:"Thao tác không còn hợp lệ với trạng thái hiện tại của buổi học.",
  INVALID_LINK: "Đường dẫn phòng học phải bắt đầu bằng https://",
  SESSION_ALREADY_STARTED: "Buổi học đã bắt đầu nên không thể hủy. Hãy xác nhận hoàn thành hoặc gửi khiếu nại.",
  SESSION_NOT_STARTED: "Chỉ có thể xác nhận hoàn thành sau khi buổi học bắt đầu.",
  ALREADY_REQUESTED: "Bạn đã gửi đề nghị hủy. Hãy chờ đối phương phản hồi.",
  INVALID_DETAILS: "Vui lòng mô tả chi tiết hơn (tối thiểu 10 ký tự).",
  DISPUTE_ALREADY_OPEN: "Buổi học này đang có khiếu nại chờ xử lý.",
  SETTLEMENT_NOT_READY: "Cần chờ hết 72 giờ khiếu nại kể từ lúc hủy.",
  CREDITS_ALREADY_SETTLED: "Giờ kỹ năng của buổi học này đã được xử lý trước đó.",
  INVALID_RATING: "Điểm đánh giá phải từ 1 đến 5.",
  REVIEW_NOT_ALLOWED: "Chỉ có thể đánh giá sau khi buổi học hoàn thành.",
  ALREADY_REVIEWED: "Bạn đã đánh giá buổi học này rồi.",
  INVALID_AMOUNT: "Số giờ kỹ năng điều chỉnh không hợp lệ (khác 0, tối đa 100).",
  REPORT_NOT_FOUND: "Không tìm thấy báo cáo.",
  STUDENTS_ONLY: "Tính năng này chỉ dành cho tài khoản sinh viên.",
  BUSINESS_EXISTS: "Tài khoản này đã là tài khoản doanh nghiệp.",
  ACCOUNT_HAS_ACTIVITY:
    "Tài khoản đã có hoạt động của sinh viên (bài đăng, buổi học hoặc đơn ứng tuyển) nên không thể chuyển thành doanh nghiệp. Hãy đăng ký một tài khoản doanh nghiệp riêng.",
  BUSINESS_NOT_FOUND: "Không tìm thấy hồ sơ doanh nghiệp.",
  INVALID_BUSINESS_DATA: "Thông tin doanh nghiệp chưa hợp lệ. Hãy kiểm tra tên công ty, mã số thuế, email liên hệ và mô tả.",
  PROJECT_NOT_FOUND: "Không tìm thấy dự án.",
  PROJECT_NOT_OPEN: "Dự án này hiện không nhận đơn ứng tuyển.",
  PROJECT_NOT_ACTIVE: "Dự án không còn hoạt động nên không thể xử lý đơn.",
  ALREADY_APPLIED: "Bạn đã ứng tuyển dự án này rồi.",
  APPLICATION_NOT_FOUND: "Không tìm thấy đơn ứng tuyển.",
  INVALID_DECISION: "Thao tác không hợp lệ với trạng thái hiện tại của đơn.",
  NO_POSITIONS_LEFT: "Dự án đã nhận đủ số người. Hãy tăng số vị trí nếu muốn nhận thêm.",
  DEADLINE_IN_PAST: "Hạn nộp đơn phải ở tương lai.",
  DEADLINE_TOO_FAR: "Hạn nộp đơn chỉ được trong vòng 180 ngày tới.",
  TOO_MANY_ITEMS: "Hồ sơ năng lực chỉ chứa tối đa 20 mục tự khai.",
  INVALID_INPUT: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
  availability_slots_no_teacher_overlap: "Khung giờ này trùng với một khung giờ khác của bạn.",
  availability_slots_duration_hours_check: "Thời lượng buổi học chỉ được là 1, 2 hoặc 3 giờ.",
};

const GENERIC = "Đã có lỗi xảy ra. Vui lòng thử lại sau.";

/** Converts any thrown value / Supabase error into a safe user-facing message. */
export function toUserMessage(error: unknown): string {
  if (error instanceof SupabaseNotConfiguredError) {
    return "Ứng dụng chưa được kết nối với Supabase. Xem hướng dẫn trong README để cấu hình.";
  }
  const raw =
    typeof error === "string"
      ? error
      : error && typeof error === "object" && "message" in error
        ? String((error as { message: unknown }).message)
        : "";
  for (const [code, message] of Object.entries(DB_ERROR_MESSAGES)) {
    if (raw.includes(code)) return message;
  }
  if (raw.includes("row-level security") || raw.includes("permission denied")) {
    return DB_ERROR_MESSAGES.FORBIDDEN;
  }
  if (raw) console.error("[skill-barter] unexpected error:", raw);
  return GENERIC;
}

/** Supabase Auth error codes -> Vietnamese messages. */
export function toAuthMessage(error: { code?: string; message?: string } | null): string {
  switch (error?.code) {
    case "invalid_credentials":
      return "Email hoặc mật khẩu không đúng.";
    case "email_not_confirmed":
      return "Email chưa được xác nhận. Hãy kiểm tra hộp thư của bạn.";
    case "user_already_exists":
    case "email_exists":
      return "Email này đã được đăng ký. Hãy đăng nhập.";
    case "weak_password":
      return "Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự gồm chữ và số.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.";
    case "same_password":
      return "Mật khẩu mới phải khác mật khẩu cũ.";
    case "signup_disabled":
      return "Hệ thống đang tạm dừng đăng ký tài khoản mới.";
    default:
      if (error?.message) console.error("[skill-barter] auth error:", error.code, error.message);
      return GENERIC;
  }
}
