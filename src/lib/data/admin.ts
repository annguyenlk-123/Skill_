import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  BookingWithRelations,
  Business,
  BusinessStatus,
  CreditTransaction,
  ListingStatus,
  PersonSummary,
  Profile,
  ProjectStatus,
  Report,
} from "@/types/domain";

// All queries here run as the signed-in admin; RLS grants admins read access
// (private.is_admin()). Pages must still call requireAdmin() first.

export interface AdminOverview {
  users: number;
  publishedListings: number;
  activeBookings: number;
  completedBookings: number;
  openCases: number;
  openReports: number;
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createClient();
  const count = { count: "exact" as const, head: true };
  const [users, listings, active, completed, disputed, held, reports] = await Promise.all([
    supabase.from("profiles").select("id", count),
    supabase.from("skill_listings").select("id", count).eq("status", "published"),
    supabase.from("bookings").select("id", count).in("status", ["pending", "confirmed"]),
    supabase.from("bookings").select("id", count).eq("status", "completed"),
    supabase.from("bookings").select("id", count).eq("status", "disputed"),
    supabase.from("bookings").select("id", count).eq("status", "cancelled").eq("credit_state", "held"),
    supabase.from("reports").select("id", count).eq("status", "open").is("booking_id", null),
  ]);
  return {
    users: users.count ?? 0,
    publishedListings: listings.count ?? 0,
    activeBookings: active.count ?? 0,
    completedBookings: completed.count ?? 0,
    openCases: (disputed.count ?? 0) + (held.count ?? 0),
    openReports: reports.count ?? 0,
  };
}

const BOOKING_SELECT = `
  id, listing_id, slot_id, teacher_id, learner_id, starts_at, ends_at, duration_hours, credits,
  status, credit_state, learner_note, meeting_link, teacher_confirmed_at, learner_confirmed_at,
  completed_at, cancelled_at, cancelled_by, cancel_reason, mutual_cancel_requested_by, created_at,
  listing:skill_listings!bookings_listing_id_fkey(id, title, format, location),
  teacher:profiles!bookings_teacher_id_fkey(id, full_name, avatar_url),
  learner:profiles!bookings_learner_id_fkey(id, full_name, avatar_url)
`;

export interface BookingCase {
  booking: BookingWithRelations;
  reports: Report[];
}

/** Bookings whose credits await an admin decision: disputes and late-cancel holds. */
export async function getBookingCases(): Promise<BookingCase[]> {
  const supabase = await createClient();
  const { data: bookings, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .or("status.eq.disputed,and(status.eq.cancelled,credit_state.eq.held)")
    .order("starts_at")
    .limit(50);
  if (error) throw error;
  const rows = bookings as unknown as BookingWithRelations[];
  if (rows.length === 0) return [];

  const { data: reports, error: reportsError } = await supabase
    .from("reports")
    .select("id, reporter_id, booking_id, listing_id, reported_user_id, reason, details, status, resolution_note, created_at")
    .in("booking_id", rows.map((row) => row.id))
    .order("created_at", { ascending: false });
  if (reportsError) throw reportsError;

  return rows.map((booking) => ({
    booking,
    reports: (reports as Report[]).filter((report) => report.booking_id === booking.id),
  }));
}

export interface ListingReport extends Report {
  listing: { id: string; title: string; status: ListingStatus } | null;
  project: { id: string; title: string; status: ProjectStatus } | null;
  reporter: PersonSummary | null;
}

export async function getOpenListingReports(): Promise<ListingReport[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .select(
      `id, reporter_id, booking_id, listing_id, project_id, reported_user_id, reason, details, status, resolution_note, created_at,
       listing:skill_listings!reports_listing_id_fkey(id, title, status),
       project:projects!reports_project_id_fkey(id, title, status),
       reporter:profiles!reports_reporter_id_fkey(id, full_name, avatar_url)`,
    )
    .eq("status", "open")
    .is("booking_id", null)
    .order("created_at")
    .limit(50);
  if (error) throw error;
  return data as unknown as ListingReport[];
}

export interface AdminListing {
  id: string;
  title: string;
  status: ListingStatus;
  moderation_note: string | null;
  created_at: string;
  teacher: PersonSummary | null;
}

export async function getAdminListings(): Promise<AdminListing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("skill_listings")
    .select("id, title, status, moderation_note, created_at, teacher:profiles!skill_listings_teacher_id_fkey(id, full_name, avatar_url)")
    .in("status", ["published", "paused", "rejected"])
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as unknown as AdminListing[];
}

export interface AdminUser extends Pick<Profile, "id" | "full_name" | "role" | "is_suspended" | "created_at"> {
  account: { available: number; reserved: number } | null;
}

export async function getAdminUsers(search?: string): Promise<AdminUser[]> {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, full_name, role, is_suspended, created_at, account:credit_accounts(available, reserved)")
    .order("created_at", { ascending: false })
    .limit(50);
  const term = search?.replace(/[%_,()*\\]/g, " ").trim().slice(0, 60);
  if (term) query = query.ilike("full_name", `%${term}%`);
  const { data, error } = await query;
  if (error) throw error;
  return data as unknown as AdminUser[];
}

export interface AdminTransaction extends CreditTransaction {
  user: PersonSummary | null;
}

export async function getAdminTransactions(): Promise<AdminTransaction[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_transactions")
    .select(
      `id, user_id, type, amount, reserved_delta, available_after, reserved_after, booking_id, description, created_at,
       user:profiles!credit_transactions_user_id_fkey(id, full_name, avatar_url)`,
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as unknown as AdminTransaction[];
}

// ---------------------------------------------------------------------------
// Phase 2: business verification and project moderation
// ---------------------------------------------------------------------------
export interface AdminBusiness extends Business {
  owner: PersonSummary | null;
}

/** Submitted businesses (pending first), including the private verification fields. */
export async function getAdminBusinesses(): Promise<AdminBusiness[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_businesses");
  if (error) throw error;
  const rows = (data ?? []) as Business[];
  if (rows.length === 0) return [];

  const { data: owners, error: ownersError } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url")
    .in("id", rows.map((row) => row.owner_id));
  if (ownersError) throw ownersError;
  const byId = new Map((owners as PersonSummary[]).map((owner) => [owner.id, owner]));
  return rows.map((row) => ({ ...row, owner: byId.get(row.owner_id) ?? null }));
}

export async function countPendingBusinesses(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("businesses").select("id", { count: "exact", head: true }).eq("status", "pending");
  return count ?? 0;
}

export interface AdminProject {
  id: string;
  title: string;
  status: ProjectStatus;
  moderation_note: string | null;
  compensation_vnd: number;
  duration_days: number;
  created_at: string;
  business: { id: string; company_name: string; status: BusinessStatus } | null;
}

export async function getAdminProjects(): Promise<AdminProject[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, title, status, moderation_note, compensation_vnd, duration_days, created_at, business:businesses!projects_business_id_fkey(id, company_name, status)",
    )
    .neq("status", "draft")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as unknown as AdminProject[];
}
