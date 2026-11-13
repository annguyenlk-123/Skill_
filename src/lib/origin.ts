import "server-only";
import { cookies, headers } from "next/headers";

/** Cookie that remembers where to send the user after /auth/callback. */
export const AUTH_NEXT_COOKIE = "sb_auth_next";

/** Origin of the current request, used to build links in auth emails and OAuth redirects. */
export async function getOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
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
