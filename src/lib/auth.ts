import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUser, Profile } from "@/types/domain";

/**
 * Data Access Layer entry point. Verifies the session with the Supabase Auth
 * server (not just the cookie) and loads the profile. Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role, university_id, major, year_of_study, bio, avatar_url, interests, skills_to_teach, skills_to_learn, is_suspended, created_at",
    )
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return null;

  return { id: user.id, email: user.email ?? "", profile: profile as Profile };
});

/** Use in pages / actions that need a signed-in user. */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  return user;
}

/** Use in admin pages. The database re-checks the role inside every admin RPC. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (user.profile.role !== "admin" || user.profile.is_suspended) {
    redirect("/dashboard");
  }
  return user;
}

/**
 * Student-only areas (the Skill-Credit side: dashboard, teaching, sessions,
 * wallet). Business accounts are sent to their own dashboard.
 */
export async function requireStudent(next?: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.profile.role === "business") redirect("/business");
  return user;
}

/**
 * Student pages that signed-out visitors may browse. Returns null for guests, so
 * the page must render an empty view and send every real action to /login.
 */
export async function getStudentViewer(): Promise<CurrentUser | null> {
  // The sign-in page explains how to finish the setup.
  if (!isSupabaseConfigured()) redirect("/login");
  const user = await getCurrentUser();
  if (user?.profile.role === "business") redirect("/business");
  return user;
}

/** Business-only areas. The database re-checks ownership in RLS and every RPC. */
export async function requireBusiness(next?: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.profile.role !== "business") redirect("/dashboard");
  return user;
}
