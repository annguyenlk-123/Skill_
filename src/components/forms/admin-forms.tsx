"use client";

import {
  adminAdjustCreditsAction,
  adminCloseReportAction,
  adminModerateListingAction,
  adminModerateProjectAction,
  adminResolveBookingAction,
  adminReviewBusinessAction,
} from "@/lib/actions/admin";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { FormMessage } from "@/components/ui/feedback";

/** Decide where the credits of a disputed / held booking go. */
export function ResolveBookingForm({ bookingId }: { bookingId: string }) {
  const { state, pending, formProps } = useActionForm(adminResolveBookingAction, {
    confirm: "Quyết định này sẽ chuyển giờ kỹ năng và không thể hoàn tác. Tiếp tục?",
  });
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={bookingId} />
      <Field label="Ghi chú giải quyết (gửi cho hai bên)" name="note" errors={state.fieldErrors?.note} required>
        {(props) => <Textarea {...props} minLength={5} maxLength={1000} className="min-h-20" />}
      </Field>
      <div className="flex flex-wrap gap-2">
        <PendingButton pending={pending} name="outcome" value="refund_learner" variant="blue" size="sm">
          Hoàn cho người học
        </PendingButton>
        <PendingButton pending={pending} name="outcome" value="pay_teacher" variant="mint" size="sm">
          Chuyển cho người dạy
        </PendingButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function ModerateListingForm({ listingId, isRejected }: { listingId: string; isRejected: boolean }) {
  const { state, pending, formProps } = useActionForm(adminModerateListingAction);
  return (
    <form {...formProps} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <input type="hidden" name="id" value={listingId} />
      <div className="flex-1 space-y-2">
        <Input name="note" maxLength={500} placeholder="Ghi chú cho người đăng (không bắt buộc)" aria-label="Ghi chú kiểm duyệt" />
        <FormMessage state={state} />
      </div>
      {isRejected ? (
        <PendingButton pending={pending} name="decision" value="approve" variant="mint" size="sm">
          Khôi phục
        </PendingButton>
      ) : (
        <PendingButton pending={pending} name="decision" value="reject" variant="danger" size="sm">
          Gỡ bài
        </PendingButton>
      )}
    </form>
  );
}

export function CloseReportForm({ reportId }: { reportId: string }) {
  const { state, pending, formProps } = useActionForm(adminCloseReportAction);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form {...formProps} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={reportId} />
      <Input name="note" maxLength={1000} placeholder="Ghi chú xử lý (không bắt buộc)" aria-label="Ghi chú xử lý" />
      <div className="flex flex-wrap gap-2">
        <PendingButton pending={pending} name="decision" value="resolve" variant="mint" size="sm">
          Đã xử lý
        </PendingButton>
        <PendingButton pending={pending} name="decision" value="dismiss" variant="secondary" size="sm">
          Bỏ qua
        </PendingButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function AdjustCreditsForm({ userId }: { userId: string }) {
  const { state, pending, formProps } = useActionForm(adminAdjustCreditsAction, {
    resetOnSuccess: true,
    confirm: "Điều chỉnh số dư sẽ được ghi vào sổ giao dịch. Tiếp tục?",
  });
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={userId} />
      <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
        <Field label="Số giờ (±)" name="amount" errors={errors.amount} required>
          {(props) => <Input {...props} type="number" step={1} min={-100} max={100} placeholder="+1" />}
        </Field>
        <Field label="Lý do" name="description" errors={errors.description} required>
          {(props) => <Input {...props} minLength={5} maxLength={200} />}
        </Field>
      </div>
      <PendingButton pending={pending} variant="secondary" size="sm" className="self-start">
        Điều chỉnh số dư
      </PendingButton>
      <FormMessage state={state} />
    </form>
  );
}

/** Approve or reject a business's verification request. */
export function ReviewBusinessForm({ businessId, isVerified }: { businessId: string; isVerified: boolean }) {
  const { state, pending, formProps } = useActionForm(adminReviewBusinessAction, {
    confirm: isVerified ? "Thu hồi xác minh? Các dự án đang tuyển của doanh nghiệp sẽ bị đóng." : undefined,
  });
  return (
    <form {...formProps} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={businessId} />
      <Input name="note" maxLength={500} placeholder="Ghi chú cho doanh nghiệp (nên có khi từ chối)" aria-label="Ghi chú xác minh" />
      <div className="flex flex-wrap gap-2">
        {isVerified ? null : (
          <PendingButton pending={pending} name="decision" value="approve" variant="mint" size="sm">
            Xác minh
          </PendingButton>
        )}
        <PendingButton pending={pending} name="decision" value="reject" variant={isVerified ? "danger" : "secondary"} size="sm">
          {isVerified ? "Thu hồi xác minh" : "Từ chối"}
        </PendingButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function ModerateProjectForm({ projectId, isRemoved }: { projectId: string; isRemoved: boolean }) {
  const { state, pending, formProps } = useActionForm(adminModerateProjectAction);
  return (
    <form {...formProps} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <input type="hidden" name="id" value={projectId} />
      <div className="flex-1 space-y-2">
        <Input name="note" maxLength={500} placeholder="Ghi chú cho doanh nghiệp (không bắt buộc)" aria-label="Ghi chú kiểm duyệt" />
        <FormMessage state={state} />
      </div>
      {isRemoved ? (
        <PendingButton pending={pending} name="decision" value="approve" variant="mint" size="sm">
          Khôi phục
        </PendingButton>
      ) : (
        <PendingButton pending={pending} name="decision" value="reject" variant="danger" size="sm">
          Gỡ dự án
        </PendingButton>
      )}
    </form>
  );
}
