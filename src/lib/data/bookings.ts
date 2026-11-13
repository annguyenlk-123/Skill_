import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { BookingWithRelations, Report, Review } from "@/types/domain";

const BOOKING_SELECT = `
  id, listing_id, slot_id, teacher_id, learner_id, starts_at, ends_at, duration_hours, credits,
  status, credit_state, learner_note, meeting_link, teacher_confirmed_at, learner_confirmed_at,
  completed_at, cancelled_at, cancelled_by, cancel_reason, mutual_cancel_requested_by, created_at,
  listing:skill_listings!bookings_listing_id_fkey(id, title, format, location),
  teacher:profiles!bookings_teacher_id_fkey(id, full_name, avatar_url),
  learner:profiles!bookings_learner_id_fkey(id, full_name, avatar_url)
`;

/**
 * Bookings where the user is the teacher or the learner (RLS enforces this too),
 * minus the ones the user removed from their own history.
 */
export async function getMyBookings(userId: string, role: "learner" | "teacher"): Promise<BookingWithRelations[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq(role === "learner" ? "learner_id" : "teacher_id", userId)
    .is(role === "learner" ? "learner_hidden_at" : "teacher_hidden_at", null)
    .order("starts_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data as unknown as BookingWithRelations[];
}

export async function getBooking(id: string): Promise<BookingWithRelations | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").select(BOOKING_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as unknown as BookingWithRelations | null;
}

export async function getBookingReviews(bookingId: string): Promise<Review[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, booking_id, listing_id, reviewer_id, reviewee_id, is_teacher_review, rating, comment, created_at")
    .eq("booking_id", bookingId);
  if (error) throw error;
  return data as Review[];
}

/** The caller's own reports for a booking (the other party's reports are hidden by RLS). */
export async function getMyBookingReports(bookingId: string): Promise<Report[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .select("id, reporter_id, booking_id, listing_id, reported_user_id, reason, details, status, resolution_note, created_at")
    .eq("booking_id", bookingId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Report[];
}
