import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { AUTH_NEXT_COOKIE } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/utils";

const OTP_TYPES: EmailOtpType[] = ["signup", "recovery", "email", "magiclink", "invite", "email_change"];

/**
 * Landing endpoint after Google OAuth and for links in Supabase Auth emails
 * (sign-up confirmation, password recovery). Supports the PKCE `code` flow and
 * `token_hash` links.
 *
 * The page to continue to comes from the cookie set by authCallbackUrl() (the
 * redirect URL itself carries no query string so it matches Supabase's
 * allow-list exactly). A `next` query parameter is still honoured for links
 * issued before this change. Both are restricted to same-site paths.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeRedirectPath(searchParams.get("next") ?? request.cookies.get(AUTH_NEXT_COOKIE)?.value);

  const finish = (path: string) => {
    const response = NextResponse.redirect(`${origin}${path}`);
    response.cookies.delete(AUTH_NEXT_COOKIE);
    return response;
  };

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return finish(next);
    } else if (tokenHash && type && OTP_TYPES.includes(type)) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (!error) return finish(type === "recovery" ? "/reset-password" : next);
    }
  }

  return finish("/login?error=auth");
}
