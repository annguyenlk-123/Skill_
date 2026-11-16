// Database integration tests for the Skill-Credit economy.
//
// Runs the real SQL migrations inside PGlite (Postgres compiled to WASM), with a
// minimal stub of Supabase's `auth` schema and the anon/authenticated roles, then
// exercises the booking + credit workflow and the RLS rules.
//
//   npm run test:db
//
// This does NOT replace testing against a real Supabase project, but it verifies
// the SQL compiles and that the credit rules hold.

import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "supabase", "migrations");

const db = new PGlite({ extensions: { btree_gist } });

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await asAdminConnection();
    await fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${error.message}`);
  } finally {
    await asAdminConnection();
  }
}

/** Reset to the superuser connection (bypasses RLS) for fixtures and assertions. */
async function asAdminConnection() {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
}

/** Act as a signed-in Supabase user (role `authenticated`, auth.uid() = id). */
async function asUser(id) {
  await db.exec(`reset role;`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id]);
  await db.exec(`set role authenticated;`);
}

async function asAnon() {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;`);
}

async function one(sql, params = []) {
  const result = await db.query(sql, params);
  return result.rows[0];
}

async function expectError(promise, code) {
  try {
    await promise;
  } catch (error) {
    assert.match(String(error.message), new RegExp(code), `expected ${code}, got: ${error.message}`);
    return;
  }
  assert.fail(`expected error ${code}, but the statement succeeded`);
}

async function wallet(userId) {
  await asAdminConnection();
  return one(
    `select available, reserved, total_earned, total_spent from public.credit_accounts where user_id = $1`,
    [userId],
  );
}

async function createUser(name, meta = {}) {
  await asAdminConnection();
  const row = await one(
    `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
    [`${name}@example.test`, JSON.stringify({ full_name: name, ...meta })],
  );
  return row.id;
}

async function createListing(teacherId) {
  await asUser(teacherId);
  const category = await one(`select id from public.skill_categories limit 1`);
  const row = await one(
    `insert into public.skill_listings
       (teacher_id, category_id, title, description, learning_outcomes, format, status)
     values ($1, $2, 'Canva cơ bản cho người mới', $3, array['Thiết kế được poster đầu tiên'], 'online', 'published')
     returning id`,
    [teacherId, category.id, "Hướng dẫn từng bước sử dụng Canva để thiết kế poster và slide thuyết trình."],
  );
  return row.id;
}

let slotOffsetHours = 48;
/** Creates a slot; each call uses a later, non-overlapping time unless hoursFromNow is given. */
async function createSlot(teacherId, listingId, { hoursFromNow, duration = 1 } = {}) {
  await asUser(teacherId);
  const offset = hoursFromNow ?? (slotOffsetHours += 6);
  const row = await one(
    `insert into public.availability_slots (listing_id, teacher_id, starts_at, duration_hours)
     values ($1, $2, now() + make_interval(hours => $3), $4) returning id`,
    [listingId, teacherId, offset, duration],
  );
  return row.id;
}

async function book(learnerId, slotId) {
  await asUser(learnerId);
  const row = await one(`select public.create_booking($1, 'Mong được học cùng bạn') as id`, [slotId]);
  return row.id;
}

/** Test-only: move a booking into the past so completion can be confirmed. */
async function timeTravelToAfterStart(bookingId) {
  await asAdminConnection();
  await db.query(
    `update public.bookings set starts_at = now() - interval '2 hours', ends_at = now() - interval '1 hour' where id = $1`,
    [bookingId],
  );
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
await db.exec(`
  create schema auth;
  create schema extensions;
  create role anon nologin;
  create role authenticated nologin;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  set search_path = "$user", public, extensions;
`);

console.log("Applying migrations");
for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
  try {
    await db.exec(readFileSync(join(migrationsDir, file), "utf8"));
    console.log(`  ok   ${file}`);
  } catch (error) {
    console.error(`  FAIL ${file}\n       ${error.message}`);
    process.exit(1);
  }
}

console.log("Running tests");

const teacher = await createUser("Nguyễn Minh Anh");
const learner = await createUser("Trần Quốc Bảo");
const outsider = await createUser("Lê Thu Hà");
const admin = await createUser("Quản trị viên", { role: "admin" });
let listing;

await test("signup creates profile, account and exactly one 2-credit bonus", async () => {
  const w = await wallet(learner);
  assert.deepEqual(w, { available: 2, reserved: 0, total_earned: 0, total_spent: 0 });
  const tx = await one(
    `select count(*)::int as n from public.credit_transactions where user_id = $1 and type = 'signup_bonus'`,
    [learner],
  );
  assert.equal(tx.n, 1);
});

await test("role in signup metadata is ignored", async () => {
  const p = await one(`select role from public.profiles where id = $1`, [admin]);
  assert.equal(p.role, "student");
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [admin]);
});

await test("a second signup bonus is rejected by the database", async () => {
  await expectError(
    db.query(
      `insert into public.credit_transactions (user_id, type, amount, available_after, reserved_after, description)
       values ($1, 'signup_bonus', 2, 4, 0, 'duplicate')`,
      [learner],
    ),
    "credit_transactions_one_signup_bonus",
  );
});

await test("teacher can publish a listing and add a slot", async () => {
  listing = await createListing(teacher);
  await createSlot(teacher, listing);
});

await test("overlapping slots for the same teacher are rejected", async () => {
  await createSlot(teacher, listing, { hoursFromNow: 300, duration: 2 });
  await expectError(createSlot(teacher, listing, { hoursFromNow: 301 }), "availability_slots_no_teacher_overlap");
});

await test("slots in the past and invalid durations are rejected", async () => {
  await expectError(createSlot(teacher, listing, { hoursFromNow: -3 }), "SLOT_IN_PAST");
  await expectError(createSlot(teacher, listing, { hoursFromNow: 400, duration: 4 }), "duration_hours");
});

await test("a user cannot create a listing or slot for someone else", async () => {
  await asUser(outsider);
  await expectError(
    db.query(
      `insert into public.availability_slots (listing_id, teacher_id, starts_at, duration_hours)
       values ($1, $2, now() + interval '500 hours', 1)`,
      [listing, teacher],
    ),
    "row-level security",
  );
});

await test("booking reserves credits; teacher rejection refunds 100%", async () => {
  const slot = await createSlot(teacher, listing, { duration: 2 });
  const booking = await book(learner, slot);
  assert.deepEqual(await wallet(learner), { available: 0, reserved: 2, total_earned: 0, total_spent: 0 });

  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, false)`, [booking]);
  assert.deepEqual(await wallet(learner), { available: 2, reserved: 0, total_earned: 0, total_spent: 0 });
  const b = await one(`select status, credit_state, cancel_reason from public.bookings where id = $1`, [booking]);
  assert.deepEqual(b, { status: "cancelled", credit_state: "refunded", cancel_reason: "teacher_rejected" });
  const s = await one(`select is_booked from public.availability_slots where id = $1`, [slot]);
  assert.equal(s.is_booked, false);
});

await test("double booking the same slot is impossible", async () => {
  const slot = await createSlot(teacher, listing);
  await book(learner, slot);
  await expectError(book(outsider, slot), "SLOT_TAKEN");
  assert.equal((await wallet(outsider)).available, 2);
});

await test("teacher cannot book their own listing", async () => {
  const slot = await createSlot(teacher, listing);
  await expectError(book(teacher, slot), "CANNOT_BOOK_OWN_LISTING");
});

await test("booking fails without enough credits and changes nothing", async () => {
  // learner has 1 available (1 reserved from the previous test)
  const slot = await createSlot(teacher, listing, { duration: 2 });
  await expectError(book(learner, slot), "INSUFFICIENT_CREDITS");
  assert.deepEqual(await wallet(learner), { available: 1, reserved: 1, total_earned: 0, total_spent: 0 });
});

await test("learner cannot hold two overlapping bookings", async () => {
  const other = await createUser("Phạm Gia Huy");
  const otherListing = await createListing(other);
  await asAdminConnection();
  const existing = await one(
    `select starts_at from public.bookings where learner_id = $1 and status = 'pending' limit 1`,
    [learner],
  );
  await asUser(other);
  const slot = await one(
    `insert into public.availability_slots (listing_id, teacher_id, starts_at, duration_hours)
     values ($1, $2, $3, 1) returning id`,
    [otherListing, other, existing.starts_at],
  );
  await expectError(book(learner, slot.id), "TIME_CONFLICT");
});

await test("only the teacher can respond; outsiders cannot see or touch a booking", async () => {
  await asAdminConnection();
  const b = await one(`select id from public.bookings where learner_id = $1 and status = 'pending'`, [learner]);
  await asUser(outsider);
  await expectError(db.query(`select public.respond_to_booking($1, true)`, [b.id]), "BOOKING_NOT_FOUND");
  await expectError(db.query(`select public.cancel_booking($1)`, [b.id]), "BOOKING_NOT_FOUND");
  const visible = await one(`select count(*)::int as n from public.bookings`);
  assert.equal(visible.n, 0);
});

await test("learner cancelling >= 12h before gets a full refund, only once", async () => {
  await asAdminConnection();
  const b = await one(`select id from public.bookings where learner_id = $1 and status = 'pending'`, [learner]);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true, 'https://meet.google.com/abc-defg-hij')`, [b.id]);
  await asUser(learner);
  const result = await one(`select public.cancel_booking($1) as outcome`, [b.id]);
  assert.equal(result.outcome, "refunded");
  assert.deepEqual(await wallet(learner), { available: 2, reserved: 0, total_earned: 0, total_spent: 0 });
  await asUser(learner);
  await expectError(db.query(`select public.cancel_booking($1)`, [b.id]), "INVALID_STATUS");
  assert.equal((await wallet(learner)).available, 2);
});

await test("teacher cancelling a confirmed booking refunds 100%", async () => {
  const slot = await createSlot(teacher, listing, { hoursFromNow: 5 });
  const booking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [booking]);
  const result = await one(`select public.cancel_booking($1) as outcome`, [booking]);
  assert.equal(result.outcome, "refunded");
  assert.equal((await wallet(learner)).available, 2);
});

let heldBooking;
await test("learner cancelling < 12h before gets NO automatic refund (credits held)", async () => {
  const slot = await createSlot(teacher, listing, { hoursFromNow: 7 });
  heldBooking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [heldBooking]);
  await asUser(learner);
  const result = await one(`select public.cancel_booking($1) as outcome`, [heldBooking]);
  assert.equal(result.outcome, "held");
  assert.deepEqual(await wallet(learner), { available: 1, reserved: 1, total_earned: 0, total_spent: 0 });
  assert.equal((await wallet(teacher)).available, 2);
});

await test("teacher cannot claim held credits before the 72h appeal window ends", async () => {
  await asUser(teacher);
  await expectError(db.query(`select public.settle_late_cancellation($1)`, [heldBooking]), "SETTLEMENT_NOT_READY");
});

await test("learner can appeal a late cancellation; admin refund resolves it once", async () => {
  await asUser(learner);
  await db.query(`select public.open_dispute($1, 'other', 'Người dạy báo bận nên mình mới hủy sát giờ.')`, [heldBooking]);
  await expectError(
    db.query(`select public.open_dispute($1, 'other', 'Gửi khiếu nại lần thứ hai cho cùng buổi.')`, [heldBooking]),
    "DISPUTE_ALREADY_OPEN",
  );
  await asUser(teacher);
  await expectError(
    db.query(`select public.admin_resolve_booking($1, true, 'tự xử lý')`, [heldBooking]),
    "FORBIDDEN",
  );
  await asUser(admin);
  await db.query(`select public.admin_resolve_booking($1, true, 'Có bằng chứng người dạy báo bận.')`, [heldBooking]);
  assert.deepEqual(await wallet(learner), { available: 2, reserved: 0, total_earned: 0, total_spent: 0 });
  await asUser(admin);
  await expectError(
    db.query(`select public.admin_resolve_booking($1, true, 'Hoàn lần hai')`, [heldBooking]),
    "INVALID_STATUS",
  );
});

await test("unappealed late cancellation can be settled to the teacher after 72h", async () => {
  const slot = await createSlot(teacher, listing, { hoursFromNow: 9 });
  const booking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [booking]);
  await asUser(learner);
  await db.query(`select public.cancel_booking($1)`, [booking]);
  await asAdminConnection();
  await db.query(`update public.bookings set cancelled_at = now() - interval '73 hours' where id = $1`, [booking]);
  await asUser(teacher);
  await db.query(`select public.settle_late_cancellation($1)`, [booking]);
  await expectError(db.query(`select public.settle_late_cancellation($1)`, [booking]), "INVALID_STATUS");
  assert.deepEqual(await wallet(learner), { available: 1, reserved: 0, total_earned: 0, total_spent: 1 });
  assert.deepEqual(await wallet(teacher), { available: 3, reserved: 0, total_earned: 1, total_spent: 0 });
});

await test("mutual cancellation needs both parties and refunds 100%", async () => {
  const slot = await createSlot(teacher, listing, { hoursFromNow: 11 });
  const booking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [booking]);
  await asUser(learner);
  const first = await one(`select public.request_mutual_cancel($1) as outcome`, [booking]);
  assert.equal(first.outcome, "requested");
  await expectError(db.query(`select public.request_mutual_cancel($1)`, [booking]), "ALREADY_REQUESTED");
  assert.equal((await wallet(learner)).reserved, 1);
  await asUser(teacher);
  const second = await one(`select public.request_mutual_cancel($1) as outcome`, [booking]);
  assert.equal(second.outcome, "cancelled");
  assert.deepEqual(await wallet(learner), { available: 1, reserved: 0, total_earned: 0, total_spent: 1 });
});

let completedBooking;
await test("completion needs both confirmations and pays the teacher exactly once", async () => {
  const slot = await createSlot(teacher, listing);
  completedBooking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [completedBooking]);
  await expectError(db.query(`select public.confirm_completion($1)`, [completedBooking]), "SESSION_NOT_STARTED");
  await timeTravelToAfterStart(completedBooking);

  await asUser(teacher);
  const first = await one(`select public.confirm_completion($1) as outcome`, [completedBooking]);
  assert.equal(first.outcome, "waiting");
  const again = await one(`select public.confirm_completion($1) as outcome`, [completedBooking]);
  assert.equal(again.outcome, "waiting");
  assert.equal((await wallet(teacher)).available, 3);

  await asUser(learner);
  const second = await one(`select public.confirm_completion($1) as outcome`, [completedBooking]);
  assert.equal(second.outcome, "completed");
  await expectError(db.query(`select public.confirm_completion($1)`, [completedBooking]), "INVALID_STATUS");

  assert.deepEqual(await wallet(teacher), { available: 4, reserved: 0, total_earned: 2, total_spent: 0 });
  assert.deepEqual(await wallet(learner), { available: 0, reserved: 0, total_earned: 0, total_spent: 2 });
  const rewards = await one(
    `select count(*)::int as n from public.credit_transactions where booking_id = $1 and type = 'teaching_reward'`,
    [completedBooking],
  );
  assert.equal(rewards.n, 1);
});

await test("a duplicate teaching reward is rejected by the database", async () => {
  await expectError(
    db.query(
      `insert into public.credit_transactions (user_id, type, amount, available_after, reserved_after, booking_id, description)
       values ($1, 'teaching_reward', 1, 5, 0, $2, 'duplicate')`,
      [teacher, completedBooking],
    ),
    "credit_transactions_once_per_booking",
  );
});

await test("only participants of a completed booking can review, once each", async () => {
  await asUser(outsider);
  await expectError(db.query(`select public.submit_review($1, 5, 'Tuyệt vời')`, [completedBooking]), "BOOKING_NOT_FOUND");
  await asUser(learner);
  await expectError(db.query(`select public.submit_review($1, 6, 'Quá điểm')`, [completedBooking]), "INVALID_RATING");
  await db.query(`select public.submit_review($1, 5, 'Bạn dạy rất dễ hiểu.')`, [completedBooking]);
  await expectError(db.query(`select public.submit_review($1, 4, 'Lần hai')`, [completedBooking]), "ALREADY_REVIEWED");
  await expectError(db.query(`select public.submit_review($1, 4, 'Chưa học xong')`, [heldBooking]), "REVIEW_NOT_ALLOWED");
  await asUser(teacher);
  await db.query(`select public.submit_review($1, 5, 'Bạn học rất chăm.')`, [completedBooking]);
  await asAnon();
  const stats = await one(`select avg_rating::float as avg, review_count, completed_sessions from public.listing_stats where listing_id = $1`, [listing]);
  assert.deepEqual(stats, { avg: 5, review_count: 1, completed_sessions: 1 });
});

await test("disputed session: admin can release credits to the teacher", async () => {
  await asUser(admin);
  await db.query(`select public.admin_adjust_credits($1, 1, 'Cấp bù để kiểm thử tranh chấp')`, [learner]);
  const slot = await createSlot(teacher, listing);
  const booking = await book(learner, slot);
  await asUser(teacher);
  await db.query(`select public.respond_to_booking($1, true)`, [booking]);
  await asUser(learner);
  await expectError(
    db.query(`select public.open_dispute($1, 'no_show', 'Người dạy không tham gia buổi học.')`, [booking]),
    "INVALID_STATUS",
  );
  await timeTravelToAfterStart(booking);
  await asUser(learner);
  await db.query(`select public.open_dispute($1, 'no_show', 'Người dạy không tham gia buổi học.')`, [booking]);
  await expectError(db.query(`select public.confirm_completion($1)`, [booking]), "INVALID_STATUS");
  await asUser(admin);
  await db.query(`select public.admin_resolve_booking($1, false, 'Người dạy có bằng chứng đã tham gia.')`, [booking]);
  const b = await one(`select status, credit_state from public.bookings where id = $1`, [booking]);
  assert.deepEqual(b, { status: "completed", credit_state: "paid_to_teacher" });
  assert.equal((await wallet(learner)).reserved, 0);
});

await test("clients cannot write balances, ledger, bookings, reviews or their own role", async () => {
  await asUser(learner);
  await expectError(db.query(`update public.credit_accounts set available = 100 where user_id = $1`, [learner]), "permission denied");
  await expectError(
    db.query(
      `insert into public.credit_transactions (user_id, type, amount, available_after, reserved_after, description)
       values ($1, 'admin_adjustment', 50, 50, 0, 'hack')`,
      [learner],
    ),
    "permission denied",
  );
  await expectError(db.query(`update public.bookings set status = 'completed'`), "permission denied");
  await expectError(db.query(`delete from public.reviews`), "permission denied");
  await expectError(db.query(`update public.profiles set role = 'admin' where id = $1`, [learner]), "permission denied");
  await expectError(db.query(`update public.profiles set is_suspended = false where id = $1`, [learner]), "permission denied");
  await expectError(db.query(`select public.admin_adjust_credits($1, 10, 'Tự cộng điểm')`, [learner]), "FORBIDDEN");
  await expectError(db.query(`select private.apply_credit($1, 'admin_adjustment', 10, 0, null, 'hack')`, [learner]), "permission denied");
});

await test("users can only read their own wallet; they can edit only their own profile", async () => {
  await asUser(learner);
  const accounts = await one(`select count(*)::int as n from public.credit_accounts`);
  assert.equal(accounts.n, 1);
  const foreign = await one(`select count(*)::int as n from public.credit_transactions where user_id <> $1`, [learner]);
  assert.equal(foreign.n, 0);
  const updated = await db.query(`update public.profiles set bio = 'hacked' where id = $1`, [teacher]);
  assert.equal(updated.affectedRows, 0);
  const own = await db.query(`update public.profiles set bio = 'Sinh viên năm 3' where id = $1`, [learner]);
  assert.equal(own.affectedRows, 1);
});

await test("anonymous visitors can browse the marketplace but not private data", async () => {
  await asAnon();
  const listings = await one(`select count(*)::int as n from public.marketplace_listings`);
  assert.ok(listings.n >= 1);
  await expectError(db.query(`select * from public.credit_accounts`), "permission denied");
  await expectError(db.query(`select * from public.bookings`), "permission denied");
  await expectError(db.query(`select public.create_booking(gen_random_uuid())`), "permission denied");
});

await test("suspended users cannot book; admin-removed listings are locked and hidden", async () => {
  await asUser(admin);
  await db.query(`select public.admin_set_user_suspended($1, true)`, [outsider]);
  const slot = await createSlot(teacher, listing);
  await expectError(book(outsider, slot), "ACCOUNT_SUSPENDED");

  await asUser(admin);
  await db.query(`select public.admin_moderate_listing($1, false, 'Nội dung chưa phù hợp')`, [listing]);
  await asUser(teacher);
  const res = await db.query(`update public.skill_listings set status = 'published' where id = $1`, [listing]);
  assert.equal(res.affectedRows, 0);
  await asAnon();
  const hidden = await one(`select count(*)::int as n from public.marketplace_listings where id = $1`, [listing]);
  assert.equal(hidden.n, 0);
});

await test("users hide only their own finished bookings; nothing is deleted", async () => {
  await asAdminConnection();
  const before = await one(`select count(*)::int as n from public.bookings`);
  // A live booking (pending/confirmed/disputed) and a held late cancellation cannot be hidden.
  const live = await one(
    `select id from public.bookings where learner_id = $1 and status in ('pending','confirmed','disputed') limit 1`,
    [learner],
  );
  await asUser(learner);
  if (live) await expectError(db.query(`select public.hide_booking_from_history($1)`, [live.id]), "BOOKING_NOT_FINISHED");
  await asUser(outsider);
  await expectError(db.query(`select public.hide_booking_from_history($1)`, [completedBooking]), "ACCOUNT_SUSPENDED");

  // The learner hides one completed booking: the teacher still sees it.
  await asUser(learner);
  await db.query(`select public.hide_booking_from_history($1)`, [completedBooking]);
  await asAdminConnection();
  const b = await one(`select learner_hidden_at, teacher_hidden_at from public.bookings where id = $1`, [completedBooking]);
  assert.ok(b.learner_hidden_at);
  assert.equal(b.teacher_hidden_at, null);

  // Clearing the teacher's history hides only finished bookings.
  await asUser(teacher);
  const cleared = await one(`select public.clear_booking_history('teacher') as n`);
  assert.ok(cleared.n >= 1);
  await asAdminConnection();
  const wrongly = await one(
    `select count(*)::int as n from public.bookings
     where teacher_hidden_at is not null
       and not (status = 'completed' or (status = 'cancelled' and credit_state in ('refunded','paid_to_teacher')))`,
  );
  assert.equal(wrongly.n, 0);
  await asUser(teacher);
  await expectError(db.query(`select public.clear_booking_history('admin')`), "INVALID_INPUT");
  // Clients still cannot flip the hidden flags directly.
  await expectError(db.query(`update public.bookings set teacher_hidden_at = null`), "permission denied");
  await asAdminConnection();
  assert.equal((await one(`select count(*)::int as n from public.bookings`)).n, before.n);
});

await test("users delete only their own notifications", async () => {
  await asAdminConnection();
  const mine = await one(`select count(*)::int as n from public.notifications where user_id = $1`, [teacher]);
  assert.ok(mine.n > 0);
  await asUser(learner);
  const foreign = await db.query(`delete from public.notifications where user_id = $1`, [teacher]);
  assert.equal(foreign.affectedRows, 0);
  await asUser(teacher);
  const own = await db.query(`delete from public.notifications where user_id = $1`, [teacher]);
  assert.equal(own.affectedRows, mine.n);
});

// ---------------------------------------------------------------------------
// Phase 2: business accounts, projects, applications, portfolio
// ---------------------------------------------------------------------------
const biz = await createUser("Chị Lan Tuyển Dụng", { account_type: "business", company_name: "Công ty TNHH Sao Mai" });
const biz2 = await createUser("Anh Tùng", { account_type: "business", company_name: "Cửa hàng Hoa Nắng" });
const stu1 = await createUser("Đỗ Khánh Linh");
const stu2 = await createUser("Vũ Đức Minh");
let bizId;
let biz2Id;
let project;

const PROJECT_COLUMNS = `(business_id, title, description, required_skills, deliverables, duration_days,
  compensation_vnd, positions, application_deadline, status)`;
async function createProject(owner, businessId, { positions = 1, status = "open" } = {}) {
  await asUser(owner);
  const row = await one(
    `insert into public.projects ${PROJECT_COLUMNS}
     values ($1, 'Viết 5 bài đăng Facebook cho quán cà phê', $2, array['Content','Canva'], $3, 5, 800000, $4,
             now() + interval '10 days', $5)
     returning id`,
    [
      businessId,
      "Cần một bạn sinh viên viết 5 bài đăng giới thiệu thực đơn mùa hè cho fanpage của quán.",
      "5 bài đăng kèm hình minh họa, bàn giao qua Google Docs.",
      positions,
      status,
    ],
  );
  return row.id;
}

async function submitBusiness(owner, name, taxCode) {
  await asUser(owner);
  return one(
    `select public.submit_business_profile($1, $2, 'https://example.test', 'F&B', $3, 'hr@example.test', '0900000000') as status`,
    [name, taxCode, "Chuỗi quán cà phê nhỏ tại Hà Nội, thường xuyên cần cộng tác viên nội dung."],
  );
}

await test("business signup: business role, no credits, draft company; 'admin' is never honoured", async () => {
  await asAdminConnection();
  const p = await one(`select role from public.profiles where id = $1`, [biz]);
  assert.equal(p.role, "business");
  assert.deepEqual(await wallet(biz), { available: 0, reserved: 0, total_earned: 0, total_spent: 0 });
  const b = await one(`select id, company_name, status from public.businesses where owner_id = $1`, [biz]);
  assert.equal(b.company_name, "Công ty TNHH Sao Mai");
  assert.equal(b.status, "draft");
  bizId = b.id;
  biz2Id = (await one(`select id from public.businesses where owner_id = $1`, [biz2])).id;

  const fake = await createUser("Kẻ Mạo Danh", { account_type: "admin", role: "admin" });
  await asAdminConnection();
  assert.equal((await one(`select role from public.profiles where id = $1`, [fake])).role, "student");
});

await test("business accounts cannot publish skill listings or book sessions", async () => {
  await expectError(createListing(biz), "row-level security");
  const t = await createUser("Hoàng Yến Nhi");
  const l = await createListing(t);
  const slot = await createSlot(t, l, { hoursFromNow: 700 });
  // No credits to begin with...
  await expectError(book(biz, slot), "INSUFFICIENT_CREDITS");
  // ...and even with credits, the role itself is refused.
  await asUser(admin);
  await db.query(`select public.admin_adjust_credits($1, 2, 'Kiểm thử chặn theo vai trò')`, [biz]);
  await expectError(book(biz, slot), "STUDENTS_ONLY");
  await asUser(admin);
  await db.query(`select public.admin_adjust_credits($1, -2, 'Thu hồi sau kiểm thử')`, [biz]);
});

await test("an unverified business cannot publish; only an admin can verify", async () => {
  await expectError(createProject(biz, bizId), "row-level security");
  await asUser(biz);
  await expectError(
    db.query(`select public.submit_business_profile('Sao Mai', '123', null, null, 'ngắn', 'x', null)`),
    "INVALID_BUSINESS_DATA",
  );
  assert.equal((await submitBusiness(biz, "Công ty TNHH Sao Mai", "0101234567")).status, "pending");
  await expectError(createProject(biz, bizId), "row-level security");

  await asUser(biz);
  await expectError(db.query(`select public.admin_review_business($1, true)`, [bizId]), "FORBIDDEN");
  await expectError(db.query(`update public.businesses set status = 'verified' where id = $1`, [bizId]), "permission denied");
  await asUser(stu1);
  await expectError(db.query(`select public.admin_review_business($1, true)`, [bizId]), "FORBIDDEN");

  await asUser(admin);
  await db.query(`select public.admin_review_business($1, true)`, [bizId]);
  await asAdminConnection();
  assert.equal((await one(`select status from public.businesses where id = $1`, [bizId])).status, "verified");
});

await test("a verified business publishes projects; nobody else can write them", async () => {
  project = await createProject(biz, bizId);
  // Another (verified) business cannot post under, or edit, someone else's company.
  await submitBusiness(biz2, "Cửa hàng Hoa Nắng", "0109876543");
  await asUser(admin);
  await db.query(`select public.admin_review_business($1, true)`, [biz2Id]);
  await expectError(createProject(biz2, bizId), "row-level security");
  await asUser(biz2);
  assert.equal((await db.query(`update public.projects set title = 'Dự án bị chiếm quyền' where id = $1`, [project])).affectedRows, 0);
  await asUser(stu1);
  assert.equal((await db.query(`update public.projects set status = 'closed' where id = $1`, [project])).affectedRows, 0);
  await expectError(createProject(stu1, bizId), "row-level security");
  // The owner cannot touch moderation fields or post a deadline in the past.
  await asUser(biz);
  await expectError(db.query(`update public.projects set moderation_note = 'ok' where id = $1`, [project]), "permission denied");
  await expectError(
    db.query(`update public.projects set application_deadline = now() - interval '1 day' where id = $1`, [project]),
    "DEADLINE_IN_PAST",
  );
  await asAnon();
  assert.equal((await one(`select count(*)::int as n from public.projects where id = $1`, [project])).n, 1);
});

await test("business private details are hidden; public columns are readable", async () => {
  await asAnon();
  const pub = await one(`select company_name, status from public.businesses where id = $1`, [bizId]);
  assert.equal(pub.status, "verified");
  await expectError(db.query(`select tax_code from public.businesses`), "permission denied");
  await asUser(stu1);
  await expectError(db.query(`select contact_email from public.businesses`), "permission denied");
  assert.equal((await db.query(`select * from public.get_my_business()`)).rows.length, 0);
  await expectError(db.query(`select * from public.admin_list_businesses()`), "FORBIDDEN");
  await asUser(biz);
  const mine = await one(`select tax_code, contact_email from public.get_my_business()`);
  assert.deepEqual(mine, { tax_code: "0101234567", contact_email: "hr@example.test" });
  await asUser(admin);
  assert.ok((await db.query(`select * from public.admin_list_businesses()`)).rows.length >= 2);
});

let app1;
let app2;
await test("students apply once; businesses and outsiders cannot apply or read", async () => {
  await asUser(stu1);
  await expectError(db.query(`select public.apply_to_project($1, 'ngắn', 'x')`, [project]), "INVALID_INPUT");
  app1 = (await one(
    `select public.apply_to_project($1, 'Mình đã viết nội dung cho CLB truyền thông của trường 1 năm.', 'Zalo 0911111111') as id`,
    [project],
  )).id;
  await expectError(
    db.query(`select public.apply_to_project($1, 'Nộp đơn lần thứ hai cho cùng một dự án nhé.', 'Zalo 0911111111')`, [project]),
    "ALREADY_APPLIED",
  );
  await asUser(biz2);
  await expectError(
    db.query(`select public.apply_to_project($1, 'Doanh nghiệp không thể tự ứng tuyển dự án.', 'hr@example.test')`, [project]),
    "STUDENTS_ONLY",
  );
  await asUser(stu2);
  app2 = (await one(
    `select public.apply_to_project($1, 'Mình thiết kế Canva tốt và có thể bắt đầu ngay tuần này.', 'minh@example.test') as id`,
    [project],
  )).id;

  // Each student sees only their own application; the business sees both; others none.
  assert.equal((await one(`select count(*)::int as n from public.project_applications`)).n, 1);
  await asUser(biz);
  assert.equal((await one(`select count(*)::int as n from public.project_applications`)).n, 2);
  await asUser(biz2);
  assert.equal((await one(`select count(*)::int as n from public.project_applications`)).n, 0);
  await asAnon();
  await expectError(db.query(`select * from public.project_applications`), "permission denied");
  await asUser(stu1);
  await expectError(db.query(`update public.project_applications set status = 'accepted'`), "permission denied");
});

await test("only the project's business decides; seats are limited; contact is revealed on acceptance", async () => {
  await asUser(stu1);
  await expectError(db.query(`select public.respond_to_application($1, 'accept')`, [app1]), "APPLICATION_NOT_FOUND");
  assert.equal((await db.query(`select * from public.application_business_contact($1)`, [app1])).rows.length, 0);
  await asUser(biz2);
  await expectError(db.query(`select public.respond_to_application($1, 'accept')`, [app1]), "APPLICATION_NOT_FOUND");

  await asUser(biz);
  assert.equal((await one(`select public.respond_to_application($1, 'shortlist') as s`, [app1])).s, "shortlisted");
  await expectError(db.query(`select public.respond_to_application($1, 'promote')`, [app1]), "INVALID_DECISION");
  assert.equal((await one(`select public.respond_to_application($1, 'accept', 'Hẹn bạn trao đổi chi tiết qua Zalo.') as s`, [app1])).s, "accepted");
  await expectError(db.query(`select public.respond_to_application($1, 'accept')`, [app2]), "NO_POSITIONS_LEFT");
  assert.equal((await one(`select public.respond_to_application($1, 'reject') as s`, [app2])).s, "rejected");
  await expectError(db.query(`select public.respond_to_application($1, 'accept')`, [app2]), "INVALID_DECISION");

  await asUser(stu1);
  const contact = await one(`select * from public.application_business_contact($1)`, [app1]);
  assert.equal(contact.contact_email, "hr@example.test");
  await asUser(stu2);
  assert.equal((await db.query(`select * from public.application_business_contact($1)`, [app1])).rows.length, 0);
  assert.equal((await db.query(`select * from public.application_business_contact($1)`, [app2])).rows.length, 0);
});

await test("withdrawing frees a seat; a withdrawn student may apply again", async () => {
  const p2 = await createProject(biz, bizId, { positions: 1 });
  await asUser(stu2);
  const a = (await one(
    `select public.apply_to_project($1, 'Mình muốn thử sức với dự án nội dung này của công ty.', 'minh@example.test') as id`,
    [p2],
  )).id;
  await asUser(stu1);
  await expectError(db.query(`select public.withdraw_application($1)`, [a]), "APPLICATION_NOT_FOUND");
  await asUser(stu2);
  await db.query(`select public.withdraw_application($1)`, [a]);
  await expectError(db.query(`select public.withdraw_application($1)`, [a]), "INVALID_STATUS");
  const again = (await one(
    `select public.apply_to_project($1, 'Mình đã sắp xếp được thời gian nên xin ứng tuyển lại.', 'minh@example.test') as id`,
    [p2],
  )).id;
  assert.equal(again, a);
  await asAdminConnection();
  assert.equal((await one(`select status from public.project_applications where id = $1`, [a])).status, "pending");
});

await test("completion is confirmed by the business and becomes portfolio evidence", async () => {
  await asUser(stu1);
  await expectError(db.query(`select public.complete_application($1)`, [app1]), "APPLICATION_NOT_FOUND");
  await asUser(biz);
  await expectError(db.query(`select public.complete_application($1)`, [app2]), "INVALID_STATUS");
  await db.query(`select public.complete_application($1)`, [app1]);
  await expectError(db.query(`select public.complete_application($1)`, [app1]), "INVALID_STATUS");

  await asAnon();
  const projects = (await db.query(`select title, company_name from public.portfolio_projects($1)`, [stu1])).rows;
  assert.deepEqual(projects, [{ title: "Viết 5 bài đăng Facebook cho quán cà phê", company_name: "Công ty TNHH Sao Mai" }]);
  assert.equal((await one(`select completed_projects from public.portfolio_summary($1)`, [stu1])).completed_projects, 1);
  assert.equal((await one(`select completed_projects from public.portfolio_summary($1)`, [stu2])).completed_projects, 0);
});

await test("portfolio reflects real teaching activity; verified skills follow the public rule", async () => {
  await asAnon();
  const summary = await one(`select teaching_hours, teaching_sessions, review_count from public.portfolio_summary($1)`, [teacher]);
  assert.ok(summary.teaching_sessions >= 2 && summary.teaching_hours >= summary.teaching_sessions);
  const skills = (await db.query(`select completed_sessions, review_count, is_verified from public.portfolio_skills($1)`, [teacher])).rows;
  assert.equal(skills.length, 1);
  // Fewer than 3 completed sessions / 2 reviews in the category -> not verified.
  assert.equal(skills[0].is_verified, false);
  assert.equal((await db.query(`select * from public.portfolio_skills($1)`, [stu2])).rows.length, 0);
});

await test("portfolio items: students manage their own; businesses have none", async () => {
  await asUser(stu1);
  const item = await one(
    `insert into public.portfolio_items (user_id, kind, title, url, skills)
     values ($1, 'work_sample', 'Bộ poster tuyển thành viên CLB', 'https://example.test/poster', array['Canva'])
     returning id`,
    [stu1],
  );
  await expectError(
    db.query(`insert into public.portfolio_items (user_id, kind, title) values ($1, 'project', 'Viết hộ người khác')`, [stu2]),
    "row-level security",
  );
  await expectError(
    db.query(`insert into public.portfolio_items (user_id, kind, title, url) values ($1, 'project', 'Link không an toàn', 'javascript:alert(1)')`, [stu1]),
    "portfolio_items_url_check",
  );
  await asUser(stu2);
  assert.equal((await db.query(`update public.portfolio_items set title = 'Đã bị sửa' where id = $1`, [item.id])).affectedRows, 0);
  assert.equal((await db.query(`delete from public.portfolio_items where id = $1`, [item.id])).affectedRows, 0);
  await asUser(biz);
  await expectError(
    db.query(`insert into public.portfolio_items (user_id, kind, title) values ($1, 'project', 'Doanh nghiệp tự thêm')`, [biz]),
    "row-level security",
  );
  await asAnon();
  assert.equal((await one(`select count(*)::int as n from public.portfolio_items where user_id = $1`, [stu1])).n, 1);
});

await test("a fresh student can become a business once; active accounts cannot", async () => {
  const fresh = await createUser("Lý Gia Bảo");
  await asUser(fresh);
  await db.query(`select public.register_business('Xưởng in Gia Bảo')`);
  await expectError(db.query(`select public.register_business('Lần hai')`), "BUSINESS_EXISTS");
  await asAdminConnection();
  assert.equal((await one(`select role from public.profiles where id = $1`, [fresh])).role, "business");
  assert.deepEqual(await wallet(fresh), { available: 0, reserved: 0, total_earned: 0, total_spent: 0 });
  await asUser(stu1);
  await expectError(db.query(`select public.register_business('Trốn vai trò')`), "ACCOUNT_HAS_ACTIVITY");
  await asUser(teacher);
  await expectError(db.query(`select public.register_business('Trốn vai trò')`), "ACCOUNT_HAS_ACTIVITY");
});

await test("students directory lists students only; anonymous visitors cannot read it", async () => {
  await asUser(biz);
  const rows = (await db.query(`select id from public.student_directory`)).rows.map((r) => r.id);
  assert.ok(rows.includes(stu1) && !rows.includes(biz) && !rows.includes(biz2));
  await asAnon();
  await expectError(db.query(`select * from public.student_directory`), "permission denied");
});

await test("project reports and admin moderation: removed projects are hidden and locked", async () => {
  await asUser(stu2);
  await db.query(
    `insert into public.reports (reporter_id, project_id, reason, details)
     values ($1, $2, 'misleading', 'Mô tả thù lao không khớp với trao đổi thực tế.')`,
    [stu2, project],
  );
  await asUser(biz);
  await expectError(db.query(`select public.admin_moderate_project($1, false, 'tự gỡ')`, [project]), "FORBIDDEN");
  await asUser(admin);
  await db.query(`select public.admin_moderate_project($1, false, 'Thông tin thù lao gây hiểu lầm')`, [project]);
  await asAnon();
  assert.equal((await one(`select count(*)::int as n from public.projects where id = $1`, [project])).n, 0);
  await asUser(biz);
  assert.equal((await db.query(`update public.projects set status = 'open' where id = $1`, [project])).affectedRows, 0);
  // Evidence from a removed project no longer shows on the portfolio.
  await asAnon();
  assert.equal((await one(`select completed_projects from public.portfolio_summary($1)`, [stu1])).completed_projects, 0);
});

await test("revoking verification closes the business's open projects", async () => {
  await asUser(admin);
  await db.query(`select public.admin_review_business($1, false, 'Mã số thuế không hợp lệ')`, [bizId]);
  await asAdminConnection();
  const open = await one(
    `select count(*)::int as n from public.projects where business_id = $1 and status = 'open'`,
    [bizId],
  );
  assert.equal(open.n, 0);
  await expectError(createProject(biz, bizId), "row-level security");
});

await test("currency is named Cheese in ledger descriptions and notifications", async () => {
  await asAdminConnection();
  const bonus = await one(`select description from public.credit_transactions where user_id = $1 and type = 'signup_bonus'`, [learner]);
  assert.equal(bonus.description, "Tặng 2 Cheese chào mừng thành viên mới");
  const leftovers = await one(
    `select count(*)::int as n from public.credit_transactions where normalize(description, NFC) ilike '%giờ kỹ năng%' or description ~ '\\mBart\\M'`,
  );
  assert.equal(leftovers.n, 0);
  const notes = await one(`select count(*)::int as n from public.notifications where normalize(coalesce(title,'') || coalesce(body,''), NFC) ilike '%giờ kỹ năng%'`);
  assert.equal(notes.n, 0);
});

await test("ledger invariant: every balance equals the sum of its transactions", async () => {
  const mismatches = await db.query(`
    select a.user_id
    from public.credit_accounts a
    left join (
      select user_id, sum(amount)::int as available, sum(reserved_delta)::int as reserved
      from public.credit_transactions group by user_id
    ) t on t.user_id = a.user_id
    where a.available <> coalesce(t.available, 0) or a.reserved <> coalesce(t.reserved, 0)
  `);
  assert.equal(mismatches.rows.length, 0);
  const totals = await one(`
    select (select sum(available + reserved)::int from public.credit_accounts) as in_circulation,
           (select sum(amount)::int from public.credit_transactions where type in ('signup_bonus', 'admin_adjustment')) as issued
  `);
  assert.equal(totals.in_circulation, totals.issued, "credits are only created by bonuses/adjustments");
});

console.log(`\n${passed} passed, ${failed} failed`);
await db.close();
process.exit(failed === 0 ? 0 : 1);
