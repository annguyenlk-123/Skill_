"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toUserMessage } from "@/lib/errors";
import { formValues, idSchema, profileSchema, validationError } from "@/lib/validation";
import type { ActionState } from "@/types/domain";

const NOT_SIGNED_IN: ActionState = { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return NOT_SIGNED_IN;

  const parsed = profileSchema.safeParse(
    formValues(formData, [
      "full_name",
      "university_id",
      "major",
      "year_of_study",
      "bio",
      "interests",
      "skills_to_teach",
      "skills_to_learn",
    ]),
  );
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    // RLS + column grants: only the owner's row, only these columns.
    const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
    if (error) throw error;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Đã lưu hồ sơ của bạn." };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  try {
    const supabase = await createClient();
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);
  } catch (error) {
    console.error(toUserMessage(error));
  }
  revalidatePath("/", "layout");
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const parsed = idSchema.safeParse(formValues(formData, ["id"]));
  if (!user || !parsed.success) return;
  try {
    const supabase = await createClient();
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", parsed.data.id)
      .eq("user_id", user.id);
  } catch (error) {
    console.error(toUserMessage(error));
  }
  revalidatePath("/", "layout");
}
