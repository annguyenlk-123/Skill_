import { z } from "zod";
import { TIME_ZONE_OFFSET } from "@/lib/constants";

// Validation for Phase 2 forms (business accounts, projects, applications,
// portfolio). Same conventions as src/lib/validation.ts; the database repeats
// every rule that matters in constraints, RLS and its functions.

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự.`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

const tags = (min: number, max: number) =>
  z
    .string()
    .max(600)
    .transform((value) => [
      ...new Set(
        value
          .split(/[,\n]/)
          .map((tag) => tag.trim().slice(0, 40))
          .filter(Boolean),
      ),
    ])
    .refine((list) => list.length >= min, min === 1 ? "Cần ít nhất 1 kỹ năng." : `Cần ít nhất ${min} mục.`)
    .refine((list) => list.length <= max, `Tối đa ${max} mục.`);

const email = z.email("Email không hợp lệ.").trim().toLowerCase().max(160);
const password = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .max(72, "Mật khẩu tối đa 72 ký tự.")
  .regex(/[A-Za-zÀ-ỹ]/, "Mật khẩu cần có ít nhất một chữ cái.")
  .regex(/\d/, "Mật khẩu cần có ít nhất một chữ số.");

const companyName = z
  .string()
  .trim()
  .min(2, "Tên doanh nghiệp cần ít nhất 2 ký tự.")
  .max(120, "Tên doanh nghiệp tối đa 120 ký tự.");

const optionalUuid = z
  .string()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.uuid("Lựa chọn không hợp lệ.").nullable());

export const businessRegisterSchema = z.object({
  full_name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự.").max(80, "Họ tên tối đa 80 ký tự."),
  company_name: companyName,
  email,
  password,
});

export const convertBusinessSchema = z.object({ company_name: companyName });

export const businessProfileSchema = z.object({
  company_name: companyName,
  tax_code: z
    .string()
    .trim()
    .regex(/^[0-9]{10}(-[0-9]{3})?$/, "Mã số thuế gồm 10 chữ số (hoặc 10 chữ số, gạch ngang, 3 chữ số chi nhánh)."),
  website: optionalText(200).refine(
    (value) => value === null || /^https?:\/\//i.test(value),
    "Website phải bắt đầu bằng http:// hoặc https://",
  ),
  industry: optionalText(80),
  description: z
    .string()
    .trim()
    .min(30, "Giới thiệu cần ít nhất 30 ký tự để sinh viên hiểu về doanh nghiệp.")
    .max(1500, "Tối đa 1500 ký tự."),
  contact_email: email,
  contact_phone: optionalText(30),
});

/** "2026-12-01" (Vietnam date) -> the last minute of that day as an ISO instant. */
function endOfVietnamDay(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T23:59:00${TIME_ZONE_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const projectBase = z.object({
  title: z.string().trim().min(8, "Tiêu đề cần ít nhất 8 ký tự.").max(120, "Tiêu đề tối đa 120 ký tự."),
  category_id: optionalUuid,
  description: z
    .string()
    .trim()
    .min(40, "Mô tả cần ít nhất 40 ký tự để sinh viên hiểu rõ công việc.")
    .max(4000, "Mô tả tối đa 4000 ký tự."),
  required_skills: tags(1, 10),
  deliverables: z
    .string()
    .trim()
    .min(10, "Hãy nêu rõ sản phẩm cần bàn giao (ít nhất 10 ký tự).")
    .max(2000, "Tối đa 2000 ký tự."),
  duration_days: z.coerce
    .number("Nhập số ngày.")
    .int("Số ngày phải là số nguyên.")
    .min(1, "Tối thiểu 1 ngày.")
    .max(30, "Tối đa 30 ngày."),
  compensation_vnd: z.coerce
    .number("Nhập thù lao bằng số.")
    .int("Thù lao phải là số nguyên (VND).")
    .min(50_000, "Thù lao tối thiểu 50.000 đ.")
    .max(100_000_000, "Thù lao tối đa 100.000.000 đ."),
  positions: z.coerce
    .number("Nhập số vị trí.")
    .int("Số vị trí phải là số nguyên.")
    .min(1, "Tối thiểu 1 vị trí.")
    .max(20, "Tối đa 20 vị trí."),
  application_deadline: z
    .string()
    .transform((value) => endOfVietnamDay(value))
    .refine((value): value is string => value !== null, "Vui lòng chọn hạn nộp đơn."),
  work_format: z.enum(["online", "offline", "hybrid"], "Vui lòng chọn hình thức làm việc."),
  location: optionalText(160),
});

const hasLocationWhenNeeded = (data: { work_format: string; location: string | null }) =>
  data.work_format === "online" || Boolean(data.location);
const locationMessage = {
  path: ["location"],
  message: "Vui lòng nhập địa điểm cho hình thức tại văn phòng / linh hoạt.",
};

export const projectCreateSchema = projectBase
  .extend({ status: z.enum(["draft", "open"]) })
  .refine(hasLocationWhenNeeded, locationMessage);

export const projectUpdateSchema = projectBase.refine(hasLocationWhenNeeded, locationMessage);

export const applySchema = z.object({
  project_id: z.uuid(),
  cover_note: z
    .string()
    .trim()
    .min(20, "Hãy viết ít nhất 20 ký tự về lý do bạn phù hợp.")
    .max(1500, "Tối đa 1500 ký tự."),
  contact: z
    .string()
    .trim()
    .min(5, "Hãy để lại email, số điện thoại hoặc Zalo để doanh nghiệp liên hệ.")
    .max(160, "Tối đa 160 ký tự."),
});

export const applicationDecisionSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["shortlist", "accept", "reject"]),
  note: optionalText(1000),
});

export const portfolioItemSchema = z.object({
  kind: z.enum(["experience", "project", "work_sample"], "Vui lòng chọn loại mục."),
  title: z.string().trim().min(3, "Tiêu đề cần ít nhất 3 ký tự.").max(120, "Tiêu đề tối đa 120 ký tự."),
  organization: optionalText(120),
  period: optionalText(60),
  description: optionalText(1000),
  url: optionalText(300).refine(
    (value) => value === null || /^https:\/\//i.test(value),
    "Đường dẫn phải bắt đầu bằng https://",
  ),
  skills: tags(0, 8),
});

export const projectReportSchema = z.object({
  project_id: z.uuid(),
  reason: z.enum(["misleading", "inappropriate", "other"], "Vui lòng chọn lý do."),
  details: z.string().trim().min(10, "Vui lòng mô tả ít nhất 10 ký tự.").max(2000, "Tối đa 2000 ký tự."),
});
