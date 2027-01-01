import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CreditAccount, CreditTransaction, Notification } from "@/types/domain";

export async function getCreditAccount(userId: string): Promise<CreditAccount | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_accounts")
    .select("user_id, available, reserved, total_earned, total_spent")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as CreditAccount | null;
}

export async function getCreditTransactions(userId: string, limit = 50): Promise<CreditTransaction[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_transactions")
    .select("id, user_id, type, amount, reserved_delta, available_after, reserved_after, booking_id, description, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as CreditTransaction[];
}

export async function getNotifications(userId: string, limit = 8): Promise<Notification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Notification[];
}

export interface ActivityStats {
  teachingHours: number;
  learningHours: number;
  completedSessions: number;
  avgRating: number;
  reviewCount: number;
}

/** What a signed-out visitor sees. */
export const EMPTY_ACTIVITY_STATS: ActivityStats = {
  teachingHours: 0,
  learningHours: 0,
  completedSessions: 0,
  avgRating: 0,
  reviewCount: 0,
};

/** Real activity numbers derived from completed bookings and received reviews. */
export async function getActivityStats(userId: string): Promise<ActivityStats> {
  const supabase = await createClient();
  const [completed, teacherStats] = await Promise.all([
    supabase
      .from("bookings")
      .select("teacher_id, learner_id, duration_hours")
      .eq("status", "completed")
      .or(`teacher_id.eq.${userId},learner_id.eq.${userId}`),
    supabase.from("teacher_stats").select("avg_rating, review_count").eq("user_id", userId).maybeSingle(),
  ]);
  if (completed.error) throw completed.error;
  if (teacherStats.error) throw teacherStats.error;

  let teachingHours = 0;
  let learningHours = 0;
  for (const row of completed.data) {
    if (row.teacher_id === userId) teachingHours += row.duration_hours;
    else learningHours += row.duration_hours;
  }
  return {
    teachingHours,
    learningHours,
    completedSessions: completed.data.length,
    avgRating: Number(teacherStats.data?.avg_rating ?? 0),
    reviewCount: teacherStats.data?.review_count ?? 0,
  };
}
