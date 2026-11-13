"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import { formValues, idSchema, validationError } from "@/lib/validation";
import { applySchema, portfolioItemSchema, projectReportSchema } from "@/lib/validation-phase2";
import type { ActionState } from "@/types/domain";

// Student-side actions for projects and the portfolio. The database decides who
// may apply (students only, open project, verified business, one application).

const NOT_SIGNED_IN: ActionState = { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
const STUDENTS_ONLY: ActionState = { ok: false, message: "Tính năng này chỉ dành cho tài khoản sinh viên." };
const INVALID: ActionState = { ok: false, message: "Yêu cầu không hợp lệ." };

export async function applyToProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  if (user.profile.role === "business") return STUDENTS_ONLY;

  const parsed = applySchema.safeParse(formValues(formData, ["project_id", "cover_note", "contact"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("apply_to_project", {
      p_project_id: parsed.data.project_id,
      p_cover_note: parsed.data.cover_note,
      p_contact: parsed.data.contact,
    });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã gửi đơn ứng tuyển. Bạn có thể theo dõi trạng thái trong mục Đơn ứng tuyển." };
}

export async function withdrawApplicationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("withdraw_application", { p_application_id: id.data.id });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã rút đơn ứng tuyển." };
}

export async function reportProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = projectReportSchema.safeParse(formValues(formData, ["project_id", "reason", "details"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      project_id: parsed.data.project_id,
      reason: parsed.data.reason,
      details: parsed.data.details,
    });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  return { ok: true, message: "Cảm ơn bạn. Quản trị viên sẽ xem xét báo cáo này." };
}

export async function addPortfolioItemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  if (user.profile.role === "business") return STUDENTS_ONLY;

  const parsed = portfolioItemSchema.safeParse(
    formValues(formData, ["kind", "title", "organization", "period", "description", "url", "skills"]),
  );
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    // RLS: only the caller's own rows; the database caps the list at 20 items.
    const { error } = await supabase.from("portfolio_items").insert({ ...parsed.data, user_id: user.id });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã thêm vào hồ sơ năng lực." };
}

export async function deletePortfolioItemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("portfolio_items").delete().eq("id", id.data.id).eq("user_id", user.id);
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã xóa mục này." };
}
