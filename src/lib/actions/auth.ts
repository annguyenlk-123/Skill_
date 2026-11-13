"use server";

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
import { businessRegisterSchema } from "@/lib/validation-phase2";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";
import { authCallbackUrl } from "@/lib/origin";
import type { ActionState } from "@/types/domain";

/**
 * Business sign-up. The account type travels in the user metadata; the database
 * trigger honours only the value "business" (never "admin"), creates a draft
 * company and grants NO skill credits. Nothing can be published until an admin
 * verifies the company.
 */
export async function registerBusinessAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = businessRegisterSchema.safeParse(
    formValues(formData, ["full_name", "company_name", "email", "password"]),
  );
  if (!parsed.success) return validationError(parsed.error);
  const { email, password, full_name, company_name } = parsed.data;

  let needsEmailConfirmation = false;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name, company_name, account_type: "business" },
        emailRedirectTo: await authCallbackUrl("/business"),
      },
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
        "Đăng ký thành công! Hãy mở email để xác nhận tài khoản, sau đó đăng nhập để hoàn thiện hồ sơ doanh nghiệp. Nếu email đã được đăng ký trước đó, bạn sẽ không nhận được thư mới.",
    };
  }
  revalidatePath("/", "layout");
  redirect("/business");
}

/** True when the Google provider is switched on in the Supabase project. */
async function isGoogleEnabled(): Promise<boolean> {
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
      cache: "no-store",
    });
    if (!response.ok) return false;
    const settings = (await response.json()) as { external?: { google?: boolean } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}

/**
 * Starts the Google OAuth (PKCE) flow. Supabase redirects back to
 * /auth/callback, which exchanges the code for a session. New Google users get
 * a student account from the same database trigger as email sign-ups.
 */
export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const next = safeRedirectPath(formData.get("next"));
  if (!isSupabaseConfigured() || !(await isGoogleEnabled())) {
    redirect("/login?error=google_disabled");
  }

  let url: string | null = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: await authCallbackUrl(next) },
    });
    if (!error) url = data.url;
  } catch {
    url = null;
  }
  redirect(url ?? "/login?error=google");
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
    // The profile, wallet and the one-time 2-credit bonus are created by a database
    // trigger on auth.users — never from the client.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: profile, emailRedirectTo: await authCallbackUrl("/dashboard") },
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
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: await authCallbackUrl("/reset-password"),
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
