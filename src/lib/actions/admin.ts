"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import {
  adminAdjustSchema,
  adminCloseReportSchema,
  adminModerateSchema,
  adminResolveSchema,
  adminSuspendSchema,
  formValues,
  validationError,
} from "@/lib/validation";
import type { ActionState } from "@/types/domain";

// The admin role is checked here for a friendly error AND re-checked inside each
// database function (private.require_admin) — the database is the authority.

const FORBIDDEN: ActionState = { ok: false, message: "Bạn không có quyền thực hiện thao tác này." };

async function isAdmin() {
  const user = await getCurrentUser();
  return Boolean(user && user.profile.role === "admin" && !user.profile.is_suspended);
}

async function run(
  name: string,
  args: Record<string, string | number | boolean | null>,
  success: string,
): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc(name, args);
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: success };
}

export async function adminResolveBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminResolveSchema.safeParse(formValues(formData, ["id", "outcome", "note"]));
  if (!parsed.success) return validationError(parsed.error);
  const refund = parsed.data.outcome === "refund_learner";
  return run(
    "admin_resolve_booking",
    { p_booking_id: parsed.data.id, p_refund_learner: refund, p_note: parsed.data.note },
    refund ? "Đã hoàn giờ kỹ năng cho người học." : "Đã chuyển giờ kỹ năng cho người dạy.",
  );
}

export async function adminModerateListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminModerateSchema.safeParse(formValues(formData, ["id", "decision", "note"]));
  if (!parsed.success) return validationError(parsed.error);
  const approve = parsed.data.decision === "approve";
  return run(
    "admin_moderate_listing",
    { p_listing_id: parsed.data.id, p_approve: approve, p_note: parsed.data.note },
    approve ? "Đã khôi phục bài đăng." : "Đã gỡ bài đăng.",
  );
}

export async function adminCloseReportAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminCloseReportSchema.safeParse(formValues(formData, ["id", "decision", "note"]));
  if (!parsed.success) return validationError(parsed.error);
  return run(
    "admin_close_report",
    { p_report_id: parsed.data.id, p_dismiss: parsed.data.decision === "dismiss", p_note: parsed.data.note },
    "Đã đóng báo cáo.",
  );
}

export async function adminSetSuspendedAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminSuspendSchema.safeParse(formValues(formData, ["id", "suspended"]));
  if (!parsed.success) return validationError(parsed.error);
  return run(
    "admin_set_user_suspended",
    { p_user_id: parsed.data.id, p_suspended: parsed.data.suspended },
    parsed.data.suspended ? "Đã tạm khóa tài khoản." : "Đã mở khóa tài khoản.",
  );
}

export async function adminAdjustCreditsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminAdjustSchema.safeParse(formValues(formData, ["id", "amount", "description"]));
  if (!parsed.success) return validationError(parsed.error);
  return run(
    "admin_adjust_credits",
    { p_user_id: parsed.data.id, p_amount: parsed.data.amount, p_description: parsed.data.description },
    "Đã điều chỉnh số dư và ghi vào sổ giao dịch.",
  );
}

export async function adminReviewBusinessAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminModerateSchema.safeParse(formValues(formData, ["id", "decision", "note"]));
  if (!parsed.success) return validationError(parsed.error);
  const approve = parsed.data.decision === "approve";
  return run(
    "admin_review_business",
    { p_business_id: parsed.data.id, p_approve: approve, p_note: parsed.data.note },
    approve ? "Đã xác minh doanh nghiệp." : "Đã từ chối hồ sơ. Các dự án đang tuyển của doanh nghiệp đã được đóng.",
  );
}

export async function adminModerateProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = adminModerateSchema.safeParse(formValues(formData, ["id", "decision", "note"]));
  if (!parsed.success) return validationError(parsed.error);
  const approve = parsed.data.decision === "approve";
  return run(
    "admin_moderate_project",
    { p_project_id: parsed.data.id, p_approve: approve, p_note: parsed.data.note },
    approve ? "Đã khôi phục dự án (ở trạng thái đóng tuyển)." : "Đã gỡ dự án.",
  );
}
