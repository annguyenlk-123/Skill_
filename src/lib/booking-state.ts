import { APPEAL_WINDOW_HOURS, FREE_CANCEL_HOURS } from "@/lib/constants";
import type { Booking } from "@/types/domain";

const HOUR = 60 * 60 * 1000;

export interface BookingTiming {
  /** The session start time has passed. */
  hasStarted: boolean;
  /** Less than 12h remain: a learner cancelling now gets no automatic refund. */
  isLateForLearner: boolean;
  /** When the 72h appeal window of a late cancellation ends (ISO), if cancelled. */
  appealDeadline: string | null;
  /** The appeal window has ended, so the teacher may claim held credits. */
  appealWindowOver: boolean;
}

/**
 * A finished booking can be hidden from the user's history (mirrors
 * private.booking_is_finished in the database, which has the final say).
 * A late cancellation whose credits are still held is not finished.
 */
export function isBookingFinished(booking: Pick<Booking, "status" | "credit_state">): boolean {
  return (
    booking.status === "completed" ||
    (booking.status === "cancelled" && (booking.credit_state === "refunded" || booking.credit_state === "paid_to_teacher"))
  );
}

/**
 * Time-dependent UI hints for a booking, evaluated once per request on the server.
 * These only decide which buttons to SHOW — the database functions re-check every
 * rule against its own clock.
 */
export function getBookingTiming(
  booking: Pick<Booking, "starts_at" | "cancelled_at">,
  now: number = Date.now(),
): BookingTiming {
  const startsAt = new Date(booking.starts_at).getTime();
  const deadline = booking.cancelled_at
    ? new Date(booking.cancelled_at).getTime() + APPEAL_WINDOW_HOURS * HOUR
    : null;
  return {
    hasStarted: now >= startsAt,
    isLateForLearner: startsAt - now < FREE_CANCEL_HOURS * HOUR,
    appealDeadline: deadline ? new Date(deadline).toISOString() : null,
    appealWindowOver: deadline !== null && now >= deadline,
  };
}

/**
 * A project takes applications while it is open and its deadline is ahead.
 * Evaluated once per request on the server; the database re-checks on apply.
 */
export function isProjectAcceptingApplications(
  project: { status: string; application_deadline: string },
  now: number = Date.now(),
): boolean {
  return project.status === "open" && new Date(project.application_deadline).getTime() > now;
}
