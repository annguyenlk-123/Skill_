// Domain types mirroring supabase/migrations. Keep in sync with the SQL schema.
// (Once the Supabase CLI is available these can be replaced by generated types:
//  `supabase gen types typescript --project-id <id>`.)

export type UserRole = "student" | "business" | "admin";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";
export type TeachingFormat = "online" | "offline" | "hybrid";
export type ListingStatus = "draft" | "published" | "paused" | "rejected" | "archived";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled" | "disputed";
export type CreditState = "reserved" | "held" | "refunded" | "paid_to_teacher";
export type CancelReason =
  | "teacher_rejected"
  | "teacher_cancelled"
  | "learner_cancelled"
  | "learner_late_cancelled"
  | "mutual"
  | "admin";
export type CreditTxType =
  | "signup_bonus"
  | "booking_reserve"
  | "booking_refund"
  | "learning_expense"
  | "teaching_reward"
  | "cancellation_fee"
  | "cancellation_compensation"
  | "admin_adjustment";
export type ReportReason =
  | "no_show"
  | "poor_quality"
  | "misleading"
  | "inappropriate"
  | "credit_abuse"
  | "late_cancel_appeal"
  | "other";
export type ReportStatus = "open" | "resolved" | "dismissed";
export type BusinessStatus = "draft" | "pending" | "verified" | "rejected";
export type ProjectStatus = "draft" | "open" | "closed" | "completed" | "removed";
export type ApplicationStatus = "pending" | "shortlisted" | "accepted" | "rejected" | "withdrawn" | "completed";
export type PortfolioItemKind = "experience" | "project" | "work_sample";

export interface University {
  id: string;
  name: string;
  short_name: string | null;
  city: string | null;
}

export interface SkillCategory {
  id: string;
  slug: string;
  name_vi: string;
  icon: string;
  color: string;
  sort_order: number;
}

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  university_id: string | null;
  major: string | null;
  year_of_study: number | null;
  bio: string | null;
  avatar_url: string | null;
  interests: string[];
  skills_to_teach: string[];
  skills_to_learn: string[];
  is_suspended: boolean;
  created_at: string;
}

export interface CurrentUser {
  id: string;
  email: string;
  profile: Profile;
}

export interface SkillListing {
  id: string;
  teacher_id: string;
  category_id: string;
  title: string;
  description: string;
  learning_outcomes: string[];
  prerequisites: string | null;
  teaching_method: string | null;
  experience_level: ExperienceLevel;
  format: TeachingFormat;
  location: string | null;
  credits_per_hour: number;
  status: ListingStatus;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  learning_outcomes: string[];
  prerequisites: string | null;
  teaching_method: string | null;
  experience_level: ExperienceLevel;
  format: TeachingFormat;
  location: string | null;
  credits_per_hour: number;
  created_at: string;
  category_id: string;
  category_slug: string;
  category_name: string;
  category_color: string;
  teacher_id: string;
  teacher_name: string;
  teacher_avatar_url: string | null;
  teacher_bio: string | null;
  teacher_major: string | null;
  university_id: string | null;
  university_name: string | null;
  university_short_name: string | null;
  avg_rating: number;
  review_count: number;
  completed_sessions: number;
  open_slots: number;
  next_slot_at: string | null;
}

export interface AvailabilitySlot {
  id: string;
  listing_id: string;
  teacher_id: string;
  starts_at: string;
  ends_at: string;
  duration_hours: number;
  is_booked: boolean;
}

export interface Booking {
  id: string;
  listing_id: string;
  slot_id: string;
  teacher_id: string;
  learner_id: string;
  starts_at: string;
  ends_at: string;
  duration_hours: number;
  credits: number;
  status: BookingStatus;
  credit_state: CreditState;
  learner_note: string | null;
  meeting_link: string | null;
  teacher_confirmed_at: string | null;
  learner_confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  cancel_reason: CancelReason | null;
  mutual_cancel_requested_by: string | null;
  created_at: string;
}

export interface PersonSummary {
  id: string;
  full_name: string;
  avatar_url: string | null;
}

export interface BookingWithRelations extends Booking {
  listing: { id: string; title: string; format: TeachingFormat; location: string | null } | null;
  teacher: PersonSummary | null;
  learner: PersonSummary | null;
}

export interface CreditAccount {
  user_id: string;
  available: number;
  reserved: number;
  total_earned: number;
  total_spent: number;
}

export interface CreditTransaction {
  id: string;
  user_id: string;
  type: CreditTxType;
  amount: number;
  reserved_delta: number;
  available_after: number;
  reserved_after: number;
  booking_id: string | null;
  description: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  listing_id: string;
  reviewer_id: string;
  reviewee_id: string;
  is_teacher_review: boolean;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: PersonSummary | null;
}

export interface Notification {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  booking_id: string | null;
  listing_id: string | null;
  project_id?: string | null;
  reported_user_id: string | null;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolution_note: string | null;
  created_at: string;
}

/** Columns of a business that anyone may read. */
export interface BusinessPublic {
  id: string;
  owner_id: string;
  company_name: string;
  website: string | null;
  industry: string | null;
  description: string | null;
  status: BusinessStatus;
  created_at: string;
}

/** Full business row: only for its owner and admins (via database functions). */
export interface Business extends BusinessPublic {
  tax_code: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  review_note: string | null;
  reviewed_at: string | null;
  submitted_at: string | null;
}

export interface Project {
  id: string;
  business_id: string;
  category_id: string | null;
  title: string;
  description: string;
  required_skills: string[];
  deliverables: string;
  duration_days: number;
  compensation_vnd: number;
  positions: number;
  application_deadline: string;
  work_format: TeachingFormat;
  location: string | null;
  status: ProjectStatus;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithBusiness extends Project {
  business: Pick<BusinessPublic, "id" | "company_name" | "industry" | "website" | "description" | "status"> | null;
}

export interface ProjectApplication {
  id: string;
  project_id: string;
  student_id: string;
  cover_note: string;
  contact: string;
  status: ApplicationStatus;
  business_note: string | null;
  decided_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface PortfolioItem {
  id: string;
  user_id: string;
  kind: PortfolioItemKind;
  title: string;
  organization: string | null;
  period: string | null;
  description: string | null;
  url: string | null;
  skills: string[];
  created_at: string;
}

export interface PortfolioSummary {
  teaching_hours: number;
  teaching_sessions: number;
  learning_hours: number;
  learning_sessions: number;
  avg_rating: number;
  review_count: number;
  completed_projects: number;
}

export interface PortfolioSkill {
  category_id: string;
  category_slug: string;
  category_name: string;
  completed_sessions: number;
  teaching_hours: number;
  avg_rating: number;
  review_count: number;
  is_verified: boolean;
}

export interface PortfolioProject {
  project_id: string;
  title: string;
  company_name: string;
  required_skills: string[];
  duration_days: number;
  completed_at: string;
}

export interface StudentDirectoryEntry {
  id: string;
  full_name: string;
  major: string | null;
  year_of_study: number | null;
  bio: string | null;
  university_id: string | null;
  university_name: string | null;
  university_short_name: string | null;
  skills_to_teach: string[];
  skills_to_learn: string[];
  avg_rating: number;
  review_count: number;
  completed_sessions: number;
  teaching_hours: number;
}

/** Result shape shared by every Server Action that backs a form. */
export interface ActionState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export const initialActionState: ActionState = { ok: false };
