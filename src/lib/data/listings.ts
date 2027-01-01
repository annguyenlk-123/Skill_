import "server-only";
import { createClient } from "@/lib/supabase/server";
import type {
  AvailabilitySlot,
  ExperienceLevel,
  MarketplaceListing,
  Review,
  SkillListing,
  TeachingFormat,
} from "@/types/domain";

export interface MarketplaceFilters {
  q?: string;
  category?: string;
  university?: string;
  format?: TeachingFormat;
  level?: ExperienceLevel;
  minRating?: number;
  availableOnly?: boolean;
  sort?: "popular" | "rating" | "newest";
}

const PAGE_SIZE = 100;

export async function getMarketplaceListings(filters: MarketplaceFilters): Promise<MarketplaceListing[]> {
  const supabase = await createClient();
  let query = supabase.from("marketplace_listings").select("*").limit(PAGE_SIZE);

  if (filters.q) {
    // Strip characters that have meaning in PostgREST filter syntax / LIKE patterns.
    const term = filters.q.replace(/[%_,()*\\]/g, " ").trim().slice(0, 80);
    if (term) query = query.ilike("title", `%${term}%`);
  }
  if (filters.category) query = query.eq("category_slug", filters.category);
  if (filters.university) query = query.eq("university_id", filters.university);
  if (filters.format) query = query.eq("format", filters.format);
  if (filters.level) query = query.eq("experience_level", filters.level);
  if (filters.minRating) query = query.gte("avg_rating", filters.minRating);
  if (filters.availableOnly) query = query.gt("open_slots", 0);

  switch (filters.sort) {
    case "rating":
      query = query.order("avg_rating", { ascending: false }).order("review_count", { ascending: false });
      break;
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    default:
      query = query.order("completed_sessions", { ascending: false }).order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw error;
  return data as MarketplaceListing[];
}

export async function getMarketplaceListing(id: string): Promise<MarketplaceListing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("marketplace_listings").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as MarketplaceListing | null;
}

export async function getOpenSlots(listingId: string): Promise<AvailabilitySlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("availability_slots")
    .select("id, listing_id, teacher_id, starts_at, ends_at, duration_hours, is_booked")
    .eq("listing_id", listingId)
    .eq("is_booked", false)
    .gt("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(30);
  if (error) throw error;
  return data as AvailabilitySlot[];
}

export async function getListingReviews(listingId: string): Promise<Review[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, booking_id, listing_id, reviewer_id, reviewee_id, is_teacher_review, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)",
    )
    .eq("listing_id", listingId)
    .eq("is_teacher_review", true)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data as unknown as Review[];
}

const LISTING_COLUMNS =
  "id, teacher_id, category_id, title, description, learning_outcomes, prerequisites, teaching_method, experience_level, format, location, credits_per_hour, status, moderation_note, created_at, updated_at";

/** The signed-in teacher's own listings (RLS also returns only rows they may see). */
export async function getMyListings(userId: string): Promise<SkillListing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("skill_listings")
    .select(LISTING_COLUMNS)
    .eq("teacher_id", userId)
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as SkillListing[];
}

export async function getMyListing(userId: string, id: string): Promise<SkillListing | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("skill_listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .eq("teacher_id", userId)
    .neq("status", "archived")
    .maybeSingle();
  if (error) throw error;
  return data as SkillListing | null;
}

/** Upcoming slots (booked or not) of one of the teacher's listings. */
export async function getListingSlots(listingId: string): Promise<AvailabilitySlot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("availability_slots")
    .select("id, listing_id, teacher_id, starts_at, ends_at, duration_hours, is_booked")
    .eq("listing_id", listingId)
    .gt("starts_at", new Date().toISOString())
    .order("starts_at");
  if (error) throw error;
  return data as AvailabilitySlot[];
}
