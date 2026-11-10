"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import {
  bookingSchema,
  disputeSchema,
  formValues,
  idSchema,
  meetingLinkSchema,
  respondSchema,
  reviewSchema,
  validationError,
} from "@/lib/validation";
import type { ActionState } from "@/types/domain";

// Every action here is a thin wrapper around a database function. Balances, state
// transitions, refunds and permission checks all happen atomically in Postgres
// (supabase/migrations/20261111000200_functions.sql) — never in this file.

const NOT_SIGNED_IN: ActionState = { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
const INVALID: ActionState = { ok: false, message: "Yêu cầu không hợp lệ." };

type RpcArgs = Record<string, string | number | boolean | null>;

/** Calls an RPC as the signed-in user and converts failures into an ActionState. */
async function callRpc<T = unknown>(
  name: string,
  args: RpcArgs,
): Promise<{ data: T; failure?: undefined } | { data?: undefined; failure: ActionState }> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw error;
    return { data: data as T };
  } catch (error) {
    return { failure: { ok: false, message: toUserMessage(error) } };
  }
}

export async function createBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = bookingSchema.safeParse(formValues(formData, ["slot_id", "note"]));
  if (!parsed.success) return validationError(parsed.error);

  const result = await callRpc<string>("create_booking", {
    p_slot_id: parsed.data.slot_id,
    p_note: parsed.data.note,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  redirect(`/sessions/${result.data}?booked=1`);
}

export async function respondToBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = respondSchema.safeParse(formValues(formData, ["id", "decision", "meeting_link"]));
  if (!parsed.success) return validationError(parsed.error);
  const accept = parsed.data.decision === "accept";

  const result = await callRpc("respond_to_booking", {
    p_booking_id: parsed.data.id,
    p_accept: accept,
    p_meeting_link: accept ? parsed.data.meeting_link : null,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: accept
      ? "Đã xác nhận buổi học."
      : "Đã từ chối yêu cầu. Giờ kỹ năng được hoàn lại đầy đủ cho người học.",
  };
}

export async function setMeetingLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = meetingLinkSchema.safeParse(formValues(formData, ["id", "meeting_link"]));
  if (!parsed.success) return validationError(parsed.error);

  const result = await callRpc("set_meeting_link", {
    p_booking_id: parsed.data.id,
    p_meeting_link: parsed.data.meeting_link,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã cập nhật đường dẫn phòng học." };
}

export async function cancelBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!parsed.success) return INVALID;

  const result = await callRpc<"refunded" | "held">("cancel_booking", { p_booking_id: parsed.data.id });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return {
    ok: true,
    message:
      result.data === "refunded"
        ? "Đã hủy buổi học. Giờ kỹ năng được hoàn lại 100% cho người học."
        : "Đã hủy buổi học. Vì hủy khi còn dưới 12 tiếng, giờ kỹ năng không được hoàn tự động — bạn có thể gửi khiếu nại trong 72 giờ.",
  };
}

export async function requestMutualCancelAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!parsed.success) return INVALID;

  const result = await callRpc<"requested" | "cancelled">("request_mutual_cancel", {
    p_booking_id: parsed.data.id,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return {
    ok: true,
    message:
      result.data === "cancelled"
        ? "Hai bên đã đồng ý hủy. Giờ kỹ năng được hoàn 100% cho người học."
        : "Đã gửi đề nghị hủy. Buổi học sẽ được hủy và hoàn 100% khi đối phương đồng ý.",
  };
}

export async function declineMutualCancelAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!parsed.success) return INVALID;

  const result = await callRpc("decline_mutual_cancel", { p_booking_id: parsed.data.id });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã rút / từ chối đề nghị hủy. Buổi học vẫn diễn ra theo lịch." };
}

export async function confirmCompletionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!parsed.success) return INVALID;

  const result = await callRpc<"waiting" | "completed">("confirm_completion", {
    p_booking_id: parsed.data.id,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return {
    ok: true,
    message:
      result.data === "completed"
        ? "Buổi học đã hoàn thành. Giờ kỹ năng đã được chuyển cho người dạy."
        : "Đã ghi nhận xác nhận của bạn. Đang chờ đối phương xác nhận.",
  };
}

export async function openDisputeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = disputeSchema.safeParse(formValues(formData, ["id", "reason", "details"]));
  if (!parsed.success) return validationError(parsed.error);

  const result = await callRpc("open_dispute", {
    p_booking_id: parsed.data.id,
    p_reason: parsed.data.reason,
    p_details: parsed.data.details,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã gửi khiếu nại. Quản trị viên sẽ xem xét và phản hồi." };
}

export async function settleLateCancellationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!parsed.success) return INVALID;

  const result = await callRpc("settle_late_cancellation", { p_booking_id: parsed.data.id });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã nhận giờ kỹ năng bù cho buổi học bị hủy sát giờ." };
}

export async function submitReviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = reviewSchema.safeParse(formValues(formData, ["id", "rating", "comment"]));
  if (!parsed.success) return validationError(parsed.error);

  const result = await callRpc("submit_review", {
    p_booking_id: parsed.data.id,
    p_rating: parsed.data.rating,
    p_comment: parsed.data.comment,
  });
  if (result.failure) return result.failure;

  revalidatePath("/", "layout");
  return { ok: true, message: "Cảm ơn bạn đã đánh giá!" };
}
