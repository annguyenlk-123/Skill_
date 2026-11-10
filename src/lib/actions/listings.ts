"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import { vietnamLocalToIso } from "@/lib/format";
import {
  formValues,
  idSchema,
  listingReportSchema,
  listingSchema,
  listingUpdateSchema,
  slotSchema,
  validationError,
} from "@/lib/validation";
import type { ActionState } from "@/types/domain";

const NOT_SIGNED_IN: ActionState = { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
const INVALID: ActionState = { ok: false, message: "Yêu cầu không hợp lệ." };

const LISTING_FIELDS = [
  "title",
  "category_id",
  "description",
  "learning_outcomes",
  "prerequisites",
  "teaching_method",
  "experience_level",
  "format",
  "location",
  "status",
] as const;

export async function createListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = listingSchema.safeParse(formValues(formData, LISTING_FIELDS));
  if (!parsed.success) return validationError(parsed.error);

  let listingId: string;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("skill_listings")
      .insert({ ...parsed.data, teacher_id: user.id })
      .select("id")
      .single();
    if (error) throw error;
    listingId = data.id;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  // Continue on the edit page so the teacher can add available time slots.
  redirect(`/teach/${listingId}?created=1`);
}

export async function updateListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;
  const parsed = listingUpdateSchema.safeParse(formValues(formData, LISTING_FIELDS));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("skill_listings")
      .update(parsed.data)
      .eq("id", id.data.id)
      .eq("teacher_id", user.id)
      .select("id");
    if (error) throw error;
    if (data.length === 0) {
      return { ok: false, message: "Không thể sửa bài đăng này (không tồn tại hoặc đã bị quản trị viên gỡ)." };
    }
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã lưu thay đổi." };
}

const STATUS_BY_INTENT = {
  publish: "published",
  pause: "paused",
  unpublish: "draft",
  delete: "archived",
} as const;

/** Publish / pause / move to draft / delete (soft delete = archived). */
export async function setListingStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const id = idSchema.safeParse(formValues(formData, ["id"]));
  const intent = formData.get("intent");
  if (!id.success || typeof intent !== "string" || !(intent in STATUS_BY_INTENT)) return INVALID;
  const status = STATUS_BY_INTENT[intent as keyof typeof STATUS_BY_INTENT];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("skill_listings")
      .update({ status })
      .eq("id", id.data.id)
      .eq("teacher_id", user.id)
      .select("id");
    if (error) throw error;
    if (data.length === 0) {
      return { ok: false, message: "Không thể cập nhật bài đăng này (không tồn tại hoặc đã bị quản trị viên gỡ)." };
    }
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  if (status === "archived") redirect("/teach");
  return { ok: true, message: "Đã cập nhật trạng thái bài đăng." };
}

export async function addSlotAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = slotSchema.safeParse(formValues(formData, ["listing_id", "starts_at", "duration_hours"]));
  if (!parsed.success) return validationError(parsed.error);

  const startsAt = vietnamLocalToIso(parsed.data.starts_at);
  if (!startsAt) return { ok: false, fieldErrors: { starts_at: ["Ngày giờ không hợp lệ."] } };
  if (new Date(startsAt).getTime() <= Date.now()) {
    return { ok: false, fieldErrors: { starts_at: ["Khung giờ phải ở tương lai."] } };
  }

  try {
    const supabase = await createClient();
    // ends_at is derived and overlap / ownership are enforced by the database.
    const { error } = await supabase.from("availability_slots").insert({
      listing_id: parsed.data.listing_id,
      teacher_id: user.id,
      starts_at: startsAt,
      duration_hours: parsed.data.duration_hours,
    });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã thêm khung giờ." };
}

export async function deleteSlotAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const id = idSchema.safeParse(formValues(formData, ["id"]));
  if (!id.success) return INVALID;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("availability_slots")
      .delete()
      .eq("id", id.data.id)
      .eq("teacher_id", user.id)
      .select("id");
    if (error) {
      // FK from bookings: the slot has booking history and must be kept.
      if (error.code === "23503") {
        return { ok: false, message: "Khung giờ này đã có lịch sử đặt lịch nên không thể xóa." };
      }
      throw error;
    }
    if (data.length === 0) return { ok: false, message: "Khung giờ đang có người đặt nên không thể xóa." };
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã xóa khung giờ." };
}

export async function reportListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = listingReportSchema.safeParse(formValues(formData, ["listing_id", "reason", "details"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { data: listing } = await supabase
      .from("skill_listings")
      .select("teacher_id")
      .eq("id", parsed.data.listing_id)
      .maybeSingle();
    if (!listing) return { ok: false, message: "Không tìm thấy bài đăng kỹ năng." };

    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      listing_id: parsed.data.listing_id,
      reported_user_id: listing.teacher_id,
      reason: parsed.data.reason,
      details: parsed.data.details,
    });
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  return { ok: true, message: "Cảm ơn bạn. Quản trị viên sẽ xem xét báo cáo này." };
}
