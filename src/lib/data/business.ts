import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus, Business, Project, ProjectApplication } from "@/types/domain";

// Queries for the business side. They run as the signed-in user: RLS returns only
// the caller's own company, projects and applicants. Pages call requireBusiness().

/** The caller's company including private fields (tax code, contact, review note). */
export async function getMyBusiness(): Promise<Business | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_business");
  if (error) throw error;
  const rows = data as Business[] | null;
  return rows?.[0] ?? null;
}

export async function getBusinessProjects(businessId: string): Promise<Project[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as Project[];
}

export async function getBusinessProject(businessId: string, id: string): Promise<Project | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw error;
  return data as Project | null;
}

export interface Applicant extends ProjectApplication {
  student: {
    id: string;
    full_name: string;
    major: string | null;
    year_of_study: number | null;
    skills_to_teach: string[];
    university: { name: string; short_name: string | null } | null;
  } | null;
}

export async function getProjectApplicants(projectId: string): Promise<Applicant[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_applications")
    .select(
      `id, project_id, student_id, cover_note, contact, status, business_note, decided_at, completed_at, created_at,
       student:profiles!project_applications_student_id_fkey(
         id, full_name, major, year_of_study, skills_to_teach,
         university:universities(name, short_name)
       )`,
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as unknown as Applicant[];
}

export type ApplicationCounts = Record<string, Partial<Record<ApplicationStatus, number>>>;

/** Number of applications per status for each of the given projects. */
export async function getApplicationCounts(projectIds: string[]): Promise<ApplicationCounts> {
  if (projectIds.length === 0) return {};
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_applications")
    .select("project_id, status")
    .in("project_id", projectIds);
  if (error) throw error;
  const counts: ApplicationCounts = {};
  for (const row of data as { project_id: string; status: ApplicationStatus }[]) {
    const entry = (counts[row.project_id] ??= {});
    entry[row.status] = (entry[row.status] ?? 0) + 1;
  }
  return counts;
}

/** Seats already taken on a project (accepted or completed applicants). */
export function seatsTaken(counts: Partial<Record<ApplicationStatus, number>> | undefined) {
  return (counts?.accepted ?? 0) + (counts?.completed ?? 0);
}

/** Applications still waiting for the business's decision. */
export function awaitingDecision(counts: Partial<Record<ApplicationStatus, number>> | undefined) {
  return (counts?.pending ?? 0) + (counts?.shortlisted ?? 0);
}
