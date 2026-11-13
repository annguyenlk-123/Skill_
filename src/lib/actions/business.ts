"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import { formValues, idSchema, validationError } from "@/lib/validation";
import {
  applicationDecisionSchema,
  businessProfileSchema,
  convertBusinessSchema,
  projectCreateSchema,
  projectUpdateSchema,
} from "@/lib/validation-phase2";
import type { ActionState } from "@/types/domain";

// Business-side actions. Role and ownership are checked here for friendly
// errors, and enforced again by RLS and the database functions
// (supabase/migrations/20261114000100_phase2_business_projects_portfolio.sql).

const NOT_SIGNED_IN: ActionState = { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
const BUSINESS_ONLY: ActionState = { ok: false, message: "Tính năng này chỉ dành cho tài khoản doanh nghiệp." };
const INVALID: ActionState = { ok: false, message: "Yêu cầu không hợp lệ." };

const PROJECT_FIELDS = [
  "title",
  "category_id",
  "description",
  "required_skills",
  "deliverables",
  "duration_days",
  "compensation_vnd",
  "positions",
  "application_deadline",
  "work_format",
  "location",
  "status",
] as const;

async function getBusinessUser() {
  const user = await getCurrentUser();
  if (!user) return { failure: NOT_SIGNED_IN } as const;
  if (user.profile.role !== "business") return { failure: BUSINESS_ONLY } as const;
  return { user } as const;
}

async function getOwnBusinessId(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("businesses").select("id").eq("owner_id", userId).maybeSingle();
  return data?.id ?? null;
}

/** Turns a fresh student account (e.g. created with Google) into a business account. */
export async function convertToBusinessAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = convertBusinessSchema.safeParse(formValues(formData, ["company_name"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("register_business", { p_company_name: parsed.data.company_name });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }
  revalidatePath("/", "layout");
  redirect("/business/profile?welcome=1");
}

export async function submitBusinessProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;

  const parsed = businessProfileSchema.safeParse(
    formValues(formData, [
      "company_name",
      "tax_code",
      "website",
      "industry",
      "description",
      "contact_email",
      "contact_phone",
    ]),
  );
  if (!parsed.success) return validationError(parsed.error);

  let status: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("submit_business_profile", {
      p_company_name: parsed.data.company_name,
      p_tax_code: parsed.data.tax_code,
      p_website: parsed.data.website,
      p_industry: parsed.data.industry,
      p_description: parsed.data.description,
      p_contact_email: parsed.data.contact_email,
      p_contact_phone: parsed.data.contact_phone,
    });
    if (error) throw error;
    status = data as string;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    message:
      status === "verified"
        ? "Đã lưu hồ sơ doanh nghiệp."
        : "Đã gửi hồ sơ. Quản trị viên sẽ xác minh trước khi bạn có thể đăng dự án.",
  };
}

export async function createProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;

  const parsed = projectCreateSchema.safeParse(formValues(formData, PROJECT_FIELDS));
  if (!parsed.success) return validationError(parsed.error);

  let projectId: string;
  try {
    const businessId = await getOwnBusinessId(auth.user.id);
    if (!businessId) return { ok: false, message: toUserMessage("BUSINESS_NOT_FOUND") };
    const supabase = await createClient();
    // RLS only accepts the insert for the caller's own, verified business.
    const { data, error } = await supabase
      .from("projects")
      .insert({ ...parsed.data, business_id: businessId })
      .select("id")
      .single();
    if (error) {
      if (error.code === "42501") {
        return { ok: false, message: "Doanh nghiệp cần được xác minh trước khi đăng dự án." };
      }
      throw error;
    }
    projectId = data.id;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect(`/business/projects/${projectId}?created=1`);
}

export async function updateProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;

  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;
  const parsed = projectUpdateSchema.safeParse(formValues(formData, PROJECT_FIELDS));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("projects").update(parsed.data).eq("id", id.data.id).select("id");
    if (error) throw error;
    if (data.length === 0) {
      return { ok: false, message: "Không thể sửa dự án này (không tồn tại hoặc đã bị quản trị viên gỡ)." };
    }
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã lưu thay đổi." };
}

const STATUS_BY_INTENT = {
  open: "open",
  close: "closed",
  complete: "completed",
  draft: "draft",
} as const;

const STATUS_MESSAGES: Record<keyof typeof STATUS_BY_INTENT, string> = {
  open: "Dự án đang nhận đơn ứng tuyển.",
  close: "Đã đóng tuyển. Các đơn đã nhận vẫn được giữ nguyên.",
  complete: "Đã đánh dấu dự án hoàn thành.",
  draft: "Đã chuyển dự án về bản nháp.",
};

/** Open / close / complete a project. Reopening requires a verified business (RLS). */
export async function setProjectStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;

  const id = idSchema.safeParse(formValues(formData, ["id"]));
  const intent = formData.get("intent");
  if (!id.success || typeof intent !== "string" || !(intent in STATUS_BY_INTENT)) return INVALID;
  const key = intent as keyof typeof STATUS_BY_INTENT;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .update({ status: STATUS_BY_INTENT[key] })
      .eq("id", id.data.id)
      .select("id");
    if (error) {
      if (error.code === "42501") {
        return { ok: false, message: "Doanh nghiệp cần được xác minh trước khi mở tuyển dự án." };
      }
      throw error;
    }
    if (data.length === 0) {
      return { ok: false, message: "Không thể cập nhật dự án này (không tồn tại hoặc đã bị quản trị viên gỡ)." };
    }
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: STATUS_MESSAGES[key] };
}

const DECISION_MESSAGES = {
  shortlist: "Đã đưa ứng viên vào vòng trong.",
  accept: "Đã nhận ứng viên. Hãy liên hệ với bạn ấy qua thông tin trong đơn.",
  reject: "Đã từ chối đơn ứng tuyển.",
} as const;

export async function respondToApplicationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;

  const parsed = applicationDecisionSchema.safeParse(formValues(formData, ["id", "decision", "note"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("respond_to_application", {
      p_application_id: parsed.data.id,
      p_decision: parsed.data.decision,
      p_note: parsed.data.note,
    });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: DECISION_MESSAGES[parsed.data.decision] };
}

export async function completeApplicationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await getBusinessUser();
  if (auth.failure) return auth.failure;
  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("complete_application", { p_application_id: id.data.id });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã xác nhận hoàn thành. Dự án được ghi vào hồ sơ năng lực của sinh viên." };
}
