"use client";

import * as React from "react";
import { CalendarCheck, Flag, Star } from "lucide-react";
import {
  createBookingAction,
  openDisputeAction,
  respondToBookingAction,
  setMeetingLinkAction,
  submitReviewAction,
} from "@/lib/actions/bookings";
import { reportListingAction } from "@/lib/actions/listings";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Alert, FormMessage } from "@/components/ui/feedback";
import { REPORT_REASON_LABELS, SELECTABLE_REPORT_REASONS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface SlotOption {
  id: string;
  label: string;
  durationHours: number;
}

/** Slot picker + note. The server re-checks balance, availability and conflicts. */
export function BookingForm({ slots, available }: { slots: SlotOption[]; available: number }) {
  const { state, pending, formProps } = useActionForm(createBookingAction);
  const [selected, setSelected] = React.useState<string | null>(null);
  const cost = slots.find((slot) => slot.id === selected)?.durationHours ?? 0;
  const notEnough = cost > available;

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">Chọn khung giờ</legend>
        {slots.map((slot) => {
          const tooExpensive = slot.durationHours > available;
          return (
            <label
              key={slot.id}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-base border-2 border-border px-3 py-2.5 text-sm font-bold transition-colors",
                selected === slot.id ? "bg-main shadow-brutal-sm" : "bg-surface hover:bg-main-soft",
                tooExpensive && "opacity-60",
              )}
            >
              <span className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="slot_id"
                  value={slot.id}
                  checked={selected === slot.id}
                  onChange={() => setSelected(slot.id)}
                  className="size-4 accent-foreground"
                  required
                />
                {slot.label}
              </span>
              <span className="shrink-0 rounded-full border-2 border-border bg-surface px-2 py-0.5 text-xs font-black">
                {slot.durationHours} giờ
              </span>
            </label>
          );
        })}
        {state.fieldErrors?.slot_id ? (
          <p className="text-xs font-bold text-[#b42318]" role="alert">
            {state.fieldErrors.slot_id[0]}
          </p>
        ) : null}
      </fieldset>

      <Field label="Lời nhắn cho người dạy" name="note" errors={state.fieldErrors?.note} hint="Không bắt buộc.">
        {(props) => (
          <Textarea {...props} maxLength={500} className="min-h-20" placeholder="Mình muốn tập trung vào phần…" />
        )}
      </Field>

      {selected ? (
        notEnough ? (
          <Alert tone="warning">
            Buổi học này cần {cost} giờ kỹ năng nhưng bạn chỉ còn {available}. Hãy dạy một buổi để nhận thêm.
          </Alert>
        ) : (
          <Alert tone="info">
            {cost} giờ kỹ năng sẽ được <strong>tạm giữ</strong> và chỉ chuyển cho người dạy khi cả hai xác nhận
            buổi học hoàn thành. Số dư sau khi đặt: {available - cost}.
          </Alert>
        )
      ) : null}

      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block disabled={!selected || notEnough} pendingLabel="Đang đặt lịch…">
        <CalendarCheck aria-hidden="true" />
        Đặt lịch học
      </PendingButton>
    </form>
  );
}

/** Teacher's accept / reject form for a pending booking. */
export function RespondForm({ bookingId, needsLink }: { bookingId: string; needsLink: boolean }) {
  const { state, pending, formProps } = useActionForm(respondToBookingAction);
  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={bookingId} />
      {needsLink ? (
        <Field
          label="Đường dẫn phòng học trực tuyến"
          name="meeting_link"
          errors={state.fieldErrors?.meeting_link}
          hint="Google Meet, Zoom… Có thể bổ sung sau khi xác nhận."
        >
          {(props) => <Input {...props} type="url" placeholder="https://meet.google.com/…" />}
        </Field>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <PendingButton pending={pending} name="decision" value="accept" variant="mint">
          Nhận lời dạy
        </PendingButton>
        <PendingButton pending={pending} name="decision" value="reject" variant="secondary">
          Từ chối
        </PendingButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function MeetingLinkForm({ bookingId, current }: { bookingId: string; current: string | null }) {
  const { state, pending, formProps } = useActionForm(setMeetingLinkAction);
  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={bookingId} />
      <Field label="Đường dẫn phòng học trực tuyến" name="meeting_link" errors={state.fieldErrors?.meeting_link}>
        {(props) => <Input {...props} type="url" defaultValue={current ?? ""} placeholder="https://meet.google.com/…" />}
      </Field>
      <PendingButton pending={pending} variant="secondary" size="sm" className="self-start">
        Lưu đường dẫn
      </PendingButton>
      <FormMessage state={state} />
    </form>
  );
}

export function ReviewForm({ bookingId, revieweeName }: { bookingId: string; revieweeName: string }) {
  const { state, pending, formProps } = useActionForm(submitReviewAction);
  const [rating, setRating] = React.useState(0);

  if (state.ok) return <FormMessage state={state} />;

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={bookingId} />
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Bạn đánh giá {revieweeName} mấy sao?</legend>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="peer sr-only"
                required
              />
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-base border-2 border-border shadow-brutal-sm transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-blue",
                  value <= rating ? "bg-main" : "bg-surface hover:bg-main-soft",
                )}
              >
                <Star className={cn("size-5", value <= rating && "fill-foreground")} aria-hidden="true" />
                <span className="sr-only">{value} sao</span>
              </span>
            </label>
          ))}
        </div>
        {state.fieldErrors?.rating ? (
          <p className="mt-1 text-xs font-bold text-[#b42318]" role="alert">
            {state.fieldErrors.rating[0]}
          </p>
        ) : null}
      </fieldset>
      <Field label="Nhận xét" name="comment" errors={state.fieldErrors?.comment} hint="Không bắt buộc, tối đa 1000 ký tự.">
        {(props) => <Textarea {...props} maxLength={1000} placeholder="Buổi học diễn ra thế nào?" />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} disabled={rating === 0} className="self-start">
        Gửi đánh giá
      </PendingButton>
    </form>
  );
}

function ReasonAndDetails({
  errors,
  withReason,
  detailsPlaceholder,
}: {
  errors: Record<string, string[] | undefined>;
  withReason: boolean;
  detailsPlaceholder: string;
}) {
  return (
    <>
      {withReason ? (
        <Field label="Lý do" name="reason" errors={errors.reason} required>
          {(props) => (
            <Select {...props} defaultValue="">
              <option value="" disabled>
                — Chọn lý do —
              </option>
              {SELECTABLE_REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REPORT_REASON_LABELS[reason]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : (
        <input type="hidden" name="reason" value="other" />
      )}
      <Field label="Mô tả chi tiết" name="details" errors={errors.details} hint="Từ 10 đến 2000 ký tự." required>
        {(props) => <Textarea {...props} minLength={10} maxLength={2000} placeholder={detailsPlaceholder} />}
      </Field>
    </>
  );
}

/** Dispute a session, or (appeal=true) appeal a late-cancellation hold. */
export function DisputeForm({ bookingId, appeal = false }: { bookingId: string; appeal?: boolean }) {
  const { state, pending, formProps } = useActionForm(openDisputeAction);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={bookingId} />
      <ReasonAndDetails
        errors={state.fieldErrors ?? {}}
        withReason={!appeal}
        detailsPlaceholder={
          appeal
            ? "Giải thích vì sao bạn phải hủy sát giờ và vì sao nên được hoàn giờ kỹ năng…"
            : "Mô tả điều đã xảy ra trong buổi học…"
        }
      />
      <FormMessage state={state} />
      <PendingButton pending={pending} variant="danger" className="self-start">
        <Flag aria-hidden="true" />
        {appeal ? "Gửi khiếu nại hủy sát giờ" : "Gửi khiếu nại"}
      </PendingButton>
    </form>
  );
}

export function ReportListingForm({ listingId }: { listingId: string }) {
  const { state, pending, formProps } = useActionForm(reportListingAction);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="listing_id" value={listingId} />
      <ReasonAndDetails
        errors={state.fieldErrors ?? {}}
        withReason
        detailsPlaceholder="Bài đăng này có vấn đề gì?"
      />
      <FormMessage state={state} />
      <PendingButton pending={pending} variant="secondary" size="sm" className="self-start">
        <Flag aria-hidden="true" />
        Gửi báo cáo
      </PendingButton>
    </form>
  );
}
