import type { ListingCardData } from "@/components/listings/listing-card";

/**
 * ILLUSTRATIVE SAMPLE CONTENT for the public landing page only.
 * These people and listings do not exist; every card rendered from this file is
 * labelled "Dữ liệu mẫu". Never use this in authenticated pages or business logic.
 */
export const SAMPLE_LISTINGS: ListingCardData[] = [
  {
    id: "sample-canva",
    title: "Canva từ số 0: thiết kế poster sự kiện cho câu lạc bộ",
    description: "Cùng làm một poster hoàn chỉnh từ bố cục, màu sắc đến xuất file in ấn.",
    category_name: "Thiết kế",
    category_color: "pink",
    experience_level: "beginner",
    format: "online",
    teacher_name: "Nguyễn Minh Anh",
    university_short_name: "FTUHCMC",
    university_name: "Phân hiệu Trường Đại học Ngoại thương tại TP. Hồ Chí Minh",
    avg_rating: 4.9,
    review_count: 15,
    completed_sessions: 8,
    open_slots: 3,
    next_slot_at: null,
    credits_per_hour: 1,
  },
  {
    id: "sample-excel",
    title: "Excel cho báo cáo: Pivot Table và hàm tra cứu",
    description: "Xử lý bảng dữ liệu thật, dựng Pivot và dùng XLOOKUP để làm báo cáo môn học.",
    category_name: "Tin học văn phòng",
    category_color: "mint",
    experience_level: "intermediate",
    format: "hybrid",
    teacher_name: "Trần Quốc Bảo",
    university_short_name: "HCMUT",
    university_name: "Đại học Bách khoa (ĐHQG TP. Hồ Chí Minh)",
    avg_rating: 4.8,
    review_count: 9,
    completed_sessions: 11,
    open_slots: 2,
    next_slot_at: null,
    credits_per_hour: 1,
  },
  {
    id: "sample-english",
    title: "Luyện nói tiếng Anh: tự tin thuyết trình 5 phút",
    description: "Luyện phát âm, cấu trúc bài nói và phản xạ hỏi đáp qua chủ đề bạn chọn.",
    category_name: "Ngoại ngữ",
    category_color: "blue",
    experience_level: "beginner",
    format: "online",
    teacher_name: "Lê Thu Hà",
    university_short_name: "HCMUE",
    university_name: "Đại học Sư phạm TP. Hồ Chí Minh",
    avg_rating: 5,
    review_count: 6,
    completed_sessions: 6,
    open_slots: 4,
    next_slot_at: null,
    credits_per_hour: 1,
  },
];

/** Example micro-internship briefs (feature ships in Phase 2). */
export const SAMPLE_PROJECTS = [
  { title: "Viết 5 bài đăng Facebook cho quán cà phê", duration: "5 ngày", pay: "600.000 ₫", skill: "Content" },
  { title: "Thiết kế bộ 3 banner khuyến mãi", duration: "4 ngày", pay: "800.000 ₫", skill: "Canva" },
  { title: "Nhập và làm sạch dữ liệu Excel 500 dòng", duration: "3 ngày", pay: "500.000 ₫", skill: "Excel" },
];
