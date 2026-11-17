import "server-only";
import { cookies, headers } from "next/headers";

/** Cookie that remembers where to send the user after /auth/callback. */
export const AUTH_NEXT_COOKIE = "sb_auth_next";

/**
 * Origin of the current request, used for share links, auth emails and OAuth
 * redirects. The host the visitor actually opened wins, so links keep working
 * on every domain of the deployment (miceskill.vercel.app, the old
 * skillbarter-drab.vercel.app, localhost). On Vercel the forwarded host is set
 * by the platform; auth redirects are additionally limited by Supabase's
 * redirect allow-list. NEXT_PUBLIC_SITE_URL is only a fallback when no host
 * header is available.
 */
export async function getOrigin() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (host) {
    const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${protocol}://${host}`;
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  return configured ? configured.replace(/\/$/, "") : "http://localhost:3000";
}

/**
 * The URL Supabase should send the user back to after an email link or OAuth.
 *
 * It is always exactly `<origin>/auth/callback` with NO query string: Supabase
 * only accepts a redirect that matches its allow-list exactly, and silently
 * falls back to the project's Site URL otherwise (which sent local sign-ins to
 * the production site). The destination page travels in a short-lived,
 * httpOnly cookie instead. Call this from a Server Action.
 */
export async function authCallbackUrl(next: string) {
  const origin = await getOrigin();
  const cookieStore = await cookies();
  cookieStore.set(AUTH_NEXT_COOKIE, next, {
    httpOnly: true,
    sameSite: "lax",
    secure: origin.startsWith("https://"),
    path: "/",
    maxAge: 60 * 60,
  });
  return `${origin}/auth/callback`;
}
