import { z } from "zod";
import type { ActionState } from "@/types/domain";

const trimmed = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự.`);
const optionalText = (max: number) =>
  trimmed(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

/** "Canva, Excel , " -> ["Canva", "Excel"] (unique, max 12 tags of 40 chars). */
const tagList = z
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
  .refine((tags) => tags.length <= 12, "Tối đa 12 mục.");

/** One item per line -> string[] */
const lineList = (min: number, max: number, itemMax: number) =>
  z
    .string()
    .max(4000)
    .transform((value) =>
      value
        .split("\n")
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean),
    )
    .refine((lines) => lines.length >= min, `Cần ít nhất ${min} mục (mỗi mục một dòng).`)
    .refine((lines) => lines.length <= max, `Tối đa ${max} mục.`)
    .refine((lines) => lines.every((line) => line.length <= itemMax), `Mỗi mục tối đa ${itemMax} ký tự.`);

const email = z.email("Email không hợp lệ.").trim().toLowerCase().max(254);
const password = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .max(72, "Mật khẩu tối đa 72 ký tự.")
  .regex(/[A-Za-zÀ-ỹ]/, "Mật khẩu cần có ít nhất một chữ cái.")
  .regex(/\d/, "Mật khẩu cần có ít nhất một chữ số.");

const optionalUuid = z
  .string()
  .transform((value) => (value === "" ? null : value))
  .pipe(z.uuid("Lựa chọn không hợp lệ.").nullable());

const optionalYear = z
  .string()
  .transform((value) => (value === "" ? null : Number(value)))
  .pipe(z.number().int().min(1).max(7).nullable());

const profileFields = {
  full_name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự.").max(80, "Họ tên tối đa 80 ký tự."),
  university_id: optionalUuid,
  major: optionalText(120),
  year_of_study: optionalYear,
  interests: tagList,
  skills_to_teach: tagList,
  skills_to_learn: tagList,
};

export const registerSchema = z.object({ ...profileFields, email, password });

export const profileSchema = z.object({ ...profileFields, bio: optionalText(600) });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Vui lòng nhập mật khẩu.").max(72),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password, confirm_password: z.string() })
  .refine((data) => data.password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Mật khẩu nhập lại không khớp.",
  });

const listingBase = z.object({
    title: z.string().trim().min(8, "Tiêu đề cần ít nhất 8 ký tự.").max(100, "Tiêu đề tối đa 100 ký tự."),
    category_id: z.uuid("Vui lòng chọn danh mục."),
    description: z
      .string()
      .trim()
      .min(40, "Mô tả cần ít nhất 40 ký tự để người học hiểu rõ.")
      .max(3000, "Mô tả tối đa 3000 ký tự."),
    learning_outcomes: lineList(1, 8, 160),
    prerequisites: optionalText(500),
    teaching_method: optionalText(1000),
    experience_level: z.enum(["beginner", "intermediate", "advanced"], "Vui lòng chọn trình độ."),
    format: z.enum(["online", "offline", "hybrid"], "Vui lòng chọn hình thức."),
    location: optionalText(200),
});

const hasLocationWhenNeeded = (data: { format: string; location: string | null }) =>
  data.format === "online" || Boolean(data.location);
const locationMessage = {
  path: ["location"],
  message: "Vui lòng nhập địa điểm cho hình thức trực tiếp / linh hoạt.",
};

export const listingSchema = listingBase
  .extend({ status: z.enum(["draft", "published"]) })
  .refine(hasLocationWhenNeeded, locationMessage);

export const listingUpdateSchema = listingBase.refine(hasLocationWhenNeeded, locationMessage);

export const slotSchema = z.object({
  listing_id: z.uuid(),
  starts_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Vui lòng chọn ngày và giờ bắt đầu."),
  duration_hours: z.coerce
    .number()
    .refine((value) => [1, 2, 3].includes(value), "Thời lượng chỉ được là 1, 2 hoặc 3 giờ."),
});

export const bookingSchema = z.object({
  slot_id: z.uuid("Vui lòng chọn một khung giờ."),
  note: optionalText(500),
});

export const idSchema = z.object({ id: z.uuid() });

export const respondSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["accept", "reject"]),
  meeting_link: optionalText(500).refine(
    (value) => value === null || /^https:\/\//i.test(value),
    "Đường dẫn phòng học phải bắt đầu bằng https://",
  ),
});

export const meetingLinkSchema = z.object({
  id: z.uuid(),
  meeting_link: respondSchema.shape.meeting_link,
});

const reportReason = z.enum(
  ["no_show", "poor_quality", "misleading", "inappropriate", "credit_abuse", "other"],
  "Vui lòng chọn lý do.",
);
const details = z
  .string()
  .trim()
  .min(10, "Vui lòng mô tả ít nhất 10 ký tự.")
  .max(2000, "Tối đa 2000 ký tự.");

export const disputeSchema = z.object({ id: z.uuid(), reason: reportReason, details });

export const listingReportSchema = z.object({ listing_id: z.uuid(), reason: reportReason, details });

export const reviewSchema = z.object({
  id: z.uuid(),
  rating: z.coerce.number().int().min(1, "Vui lòng chọn số sao.").max(5),
  comment: optionalText(1000),
});

export const adminResolveSchema = z.object({
  id: z.uuid(),
  outcome: z.enum(["refund_learner", "pay_teacher"]),
  note: z.string().trim().min(5, "Ghi chú cần ít nhất 5 ký tự.").max(1000),
});

export const adminModerateSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["approve", "reject"]),
  note: optionalText(500),
});

export const adminCloseReportSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["resolve", "dismiss"]),
  note: optionalText(1000),
});

export const adminSuspendSchema = z.object({
  id: z.uuid(),
  suspended: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export const adminAdjustSchema = z.object({
  id: z.uuid(),
  amount: z.coerce
    .number()
    .int("Số Cheese phải là số nguyên.")
    .refine((value) => value !== 0 && Math.abs(value) <= 100, "Nhập số nguyên khác 0, tối đa ±100."),
  description: z.string().trim().min(5, "Lý do cần ít nhất 5 ký tự.").max(200),
});

/** Reads the named string fields of a FormData into a plain object ("" when missing). */
export function formValues<const K extends string>(formData: FormData, keys: readonly K[]) {
  const values = {} as Record<K, string>;
  for (const key of keys) {
    const value = formData.get(key);
    values[key] = typeof value === "string" ? value : "";
  }
  return values;
}

export function validationError(error: z.ZodError): ActionState {
  return {
    ok: false,
    message: "Vui lòng kiểm tra lại thông tin đã nhập.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  };
}
