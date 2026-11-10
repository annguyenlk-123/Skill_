"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { toAuthMessage, toUserMessage } from "@/lib/errors";
import { safeRedirectPath } from "@/lib/utils";
import {
  forgotPasswordSchema,
  formValues,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  validationError,
} from "@/lib/validation";
import type { ActionState } from "@/types/domain";

/** Origin of the current request, used to build links in auth emails. */
async function getOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(
    formValues(formData, [
      "full_name",
      "email",
      "password",
      "university_id",
      "major",
      "year_of_study",
      "interests",
      "skills_to_teach",
      "skills_to_learn",
    ]),
  );
  if (!parsed.success) return validationError(parsed.error);
  const { email, password, ...profile } = parsed.data;

  let needsEmailConfirmation = false;
  try {
    const supabase = await createClient();
    const origin = await getOrigin();
    // The profile, wallet and the one-time 2-credit bonus are created by a database
    // trigger on auth.users — never from the client.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: profile, emailRedirectTo: `${origin}/auth/callback?next=/dashboard` },
    });
    if (error) return { ok: false, message: toAuthMessage(error) };
    needsEmailConfirmation = !data.session;
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  if (needsEmailConfirmation) {
    return {
      ok: true,
      message:
        "Đăng ký thành công! Hãy mở email để xác nhận tài khoản, sau đó đăng nhập. Nếu email đã được đăng ký trước đó, bạn sẽ không nhận được thư mới.",
    };
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formValues(formData, ["email", "password"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { ok: false, message: toAuthMessage(error) };
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect(safeRedirectPath(formData.get("next")));
}

export async function logoutAction() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Nothing to sign out of when Supabase is not configured.
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(formValues(formData, ["email"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const origin = await getOrigin();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
    if (error && error.code !== "user_not_found") return { ok: false, message: toAuthMessage(error) };
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }
  // Same response whether or not the email exists (no account enumeration).
  return {
    ok: true,
    message: "Nếu email này đã đăng ký, bạn sẽ nhận được thư hướng dẫn đặt lại mật khẩu trong ít phút.",
  };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(formValues(formData, ["password", "confirm_password"]));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { ok: false, message: "Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu liên kết mới." };
    }
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { ok: false, message: toAuthMessage(error) };
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
