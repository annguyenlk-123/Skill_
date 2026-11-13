"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import { formValues, idSchema } from "@/lib/validation";

// Clearing session history only HIDES finished bookings for the caller (the
// bookings stay in the database for the credit ledger). The database functions
// decide which bookings qualify. Notifications are deleted for real, limited to
// the caller's own rows by RLS.

const roleSchema = z.object({ role: z.enum(["learner", "teacher"]) });

async function run(task: (supabase: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: unknown }>) {
  try {
    const supabase = await createClient();
    const { error } = await task(supabase);
    if (error) throw error;
  } catch (error) {
    console.error(toUserMessage(error));
  }
}

export async function hideBookingAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!user || !parsed.success) return;
  await run((supabase) => supabase.rpc("hide_booking_from_history", { p_booking_id: parsed.data.id }));
  revalidatePath("/sessions");
}

export async function clearBookingHistoryAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const parsed = roleSchema.safeParse(formValues(formData, ["role"]));
  if (!user || !parsed.success) return;
  await run((supabase) => supabase.rpc("clear_booking_history", { p_role: parsed.data.role }));
  revalidatePath("/sessions");
}

export async function deleteNotificationAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!user || !parsed.success) return;
  await run((supabase) =>
    supabase.from("notifications").delete().eq("id", parsed.data.id).eq("user_id", user.id),
  );
  revalidatePath("/", "layout");
}

export async function clearNotificationsAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await run((supabase) => supabase.from("notifications").delete().eq("user_id", user.id));
  revalidatePath("/", "layout");
}
