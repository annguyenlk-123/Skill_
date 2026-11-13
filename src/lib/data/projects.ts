import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ProjectApplication, ProjectWithBusiness, TeachingFormat } from "@/types/domain";

const PROJECT_SELECT =
  "*, business:businesses!projects_business_id_fkey(id, company_name, industry, website, description, status)";

export interface ProjectFilters {
  q?: string;
  category?: string;
  format?: TeachingFormat;
  minPay?: number;
  maxDays?: number;
  sort?: "newest" | "deadline" | "pay";
}

/** Strip characters that have meaning in PostgREST filter syntax / LIKE patterns. */
export function cleanSearchTerm(value: string | undefined, max = 80) {
  return value?.replace(/[%_,()*\\"]/g, " ").trim().slice(0, max) ?? "";
}

/** Projects students can apply to right now: open, deadline ahead, verified business. */
export async function getOpenProjects(filters: ProjectFilters): Promise<ProjectWithBusiness[]> {
  const supabase = await createClient();
  let query = supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("status", "open")
    .gt("application_deadline", new Date().toISOString())
    .limit(48);

  const term = cleanSearchTerm(filters.q);
  if (term) query = query.ilike("title", `%${term}%`);
  if (filters.category) query = query.eq("category_id", filters.category);
  if (filters.format) query = query.eq("work_format", filters.format);
  if (filters.minPay) query = query.gte("compensation_vnd", filters.minPay);
  if (filters.maxDays) query = query.lte("duration_days", filters.maxDays);

  switch (filters.sort) {
    case "deadline":
      query = query.order("application_deadline", { ascending: true });
      break;
    case "pay":
      query = query.order("compensation_vnd", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw error;
  // A business that lost its verification is hidden by RLS -> business is null.
  return (data as unknown as ProjectWithBusiness[]).filter((project) => project.business?.status === "verified");
}

/** One project as the public sees it (RLS hides drafts and removed projects). */
export async function getProject(id: string): Promise<ProjectWithBusiness | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").select(PROJECT_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as ProjectWithBusiness | null;
}

export interface MyApplication extends ProjectApplication {
  project: Pick<
    ProjectWithBusiness,
    "id" | "title" | "status" | "duration_days" | "compensation_vnd" | "application_deadline" | "business"
  > | null;
}

export async function getMyApplications(userId: string): Promise<MyApplication[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_applications")
    .select(
      `id, project_id, student_id, cover_note, contact, status, business_note, decided_at, completed_at, created_at,
       project:projects!project_applications_project_id_fkey(
         id, title, status, duration_days, compensation_vnd, application_deadline,
         business:businesses!projects_business_id_fkey(id, company_name, industry, website, description, status)
       )`,
    )
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as unknown as MyApplication[];
}

export async function getMyApplication(userId: string, projectId: string): Promise<ProjectApplication | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_applications")
    .select("id, project_id, student_id, cover_note, contact, status, business_note, decided_at, completed_at, created_at")
    .eq("student_id", userId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) throw error;
  return data as ProjectApplication | null;
}

export interface BusinessContact {
  contact_email: string | null;
  contact_phone: string | null;
}

/** The business's contact details — the database returns them only once accepted. */
export async function getBusinessContact(applicationId: string): Promise<BusinessContact | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("application_business_contact", {
    p_application_id: applicationId,
  });
  if (error) throw error;
  return (data as BusinessContact[] | null)?.[0] ?? null;
}
