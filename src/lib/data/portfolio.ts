import "server-only";
import { createClient } from "@/lib/supabase/server";
import { cleanSearchTerm } from "@/lib/data/projects";
import type {
  PortfolioItem,
  PortfolioProject,
  PortfolioSkill,
  PortfolioSummary,
  Profile,
  Review,
  StudentDirectoryEntry,
} from "@/types/domain";

export interface PortfolioOwner extends Profile {
  university: { name: string; short_name: string | null } | null;
}

export interface Portfolio {
  owner: PortfolioOwner;
  summary: PortfolioSummary;
  skills: PortfolioSkill[];
  projects: PortfolioProject[];
  items: PortfolioItem[];
  reviews: Review[];
}

const EMPTY_SUMMARY: PortfolioSummary = {
  teaching_hours: 0,
  teaching_sessions: 0,
  learning_hours: 0,
  learning_sessions: 0,
  avg_rating: 0,
  review_count: 0,
  completed_projects: 0,
};

const ITEM_COLUMNS = "id, user_id, kind, title, organization, period, description, url, skills, created_at";

/**
 * Everything shown on a student's public portfolio. The verified numbers come
 * from database functions that aggregate real completed sessions, reviews and
 * confirmed projects — they cannot be edited by the student.
 */
export async function getPortfolio(userId: string): Promise<Portfolio | null> {
  const supabase = await createClient();
  const { data: owner, error } = await supabase
    .from("profiles")
    .select(
      `id, full_name, role, university_id, major, year_of_study, bio, avatar_url, interests, skills_to_teach,
       skills_to_learn, is_suspended, created_at, university:universities(name, short_name)`,
    )
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!owner || owner.role === "business" || owner.is_suspended) return null;

  const [summary, skills, projects, items, reviews] = await Promise.all([
    supabase.rpc("portfolio_summary", { p_user: userId }),
    supabase.rpc("portfolio_skills", { p_user: userId }),
    supabase.rpc("portfolio_projects", { p_user: userId }),
    supabase.from("portfolio_items").select(ITEM_COLUMNS).eq("user_id", userId).order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select(
        "id, booking_id, listing_id, reviewer_id, reviewee_id, is_teacher_review, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)",
      )
      .eq("reviewee_id", userId)
      .eq("is_teacher_review", true)
      .not("comment", "is", null)
      .gte("rating", 4)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  for (const result of [summary, skills, projects, items, reviews]) {
    if (result.error) throw result.error;
  }

  const summaryRow = (summary.data as PortfolioSummary[] | null)?.[0];
  return {
    owner: owner as unknown as PortfolioOwner,
    summary: summaryRow ? { ...summaryRow, avg_rating: Number(summaryRow.avg_rating) } : EMPTY_SUMMARY,
    skills: ((skills.data ?? []) as PortfolioSkill[]).map((skill) => ({ ...skill, avg_rating: Number(skill.avg_rating) })),
    projects: (projects.data ?? []) as PortfolioProject[],
    items: (items.data ?? []) as PortfolioItem[],
    reviews: (reviews.data ?? []) as unknown as Review[],
  };
}

export async function getMyPortfolioItems(userId: string): Promise<PortfolioItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolio_items")
    .select(ITEM_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as PortfolioItem[];
}

export interface StudentFilters {
  q?: string;
  skill?: string;
  university?: string;
  experienced?: boolean;
}

/** Student directory for businesses: simple, explainable filters only. */
export async function searchStudents(filters: StudentFilters): Promise<StudentDirectoryEntry[]> {
  const supabase = await createClient();
  let query = supabase
    .from("student_directory")
    .select(
      "id, full_name, major, year_of_study, bio, university_id, university_name, university_short_name, skills_to_teach, skills_to_learn, avg_rating, review_count, completed_sessions, teaching_hours",
    )
    .order("teaching_hours", { ascending: false })
    .order("review_count", { ascending: false })
    .limit(48);

  const term = cleanSearchTerm(filters.q, 60);
  if (term) query = query.or(`full_name.ilike.%${term}%,major.ilike.%${term}%`);
  const skill = cleanSearchTerm(filters.skill, 40).toLowerCase();
  if (skill) query = query.ilike("skills_text", `%${skill}%`);
  if (filters.university) query = query.eq("university_id", filters.university);
  if (filters.experienced) query = query.gt("completed_sessions", 0);

  const { data, error } = await query;
  if (error) throw error;
  return (data as StudentDirectoryEntry[]).map((row) => ({ ...row, avg_rating: Number(row.avg_rating) }));
}
