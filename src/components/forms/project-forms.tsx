"use client";

import { Flag, Plus, Send } from "lucide-react";
import { addPortfolioItemAction, applyToProjectAction, reportProjectAction } from "@/lib/actions/projects";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { FormMessage } from "@/components/ui/feedback";
import { PORTFOLIO_KIND_LABELS, REPORT_REASON_LABELS } from "@/lib/constants";
import type { ReportReason } from "@/types/domain";

/** Application to a project. The portfolio is attached automatically. */
export function ApplyForm({ projectId, defaultContact }: { projectId: string; defaultContact?: string }) {
  const { state, pending, formProps } = useActionForm(applyToProjectAction);
  const errors = state.fieldErrors ?? {};

  if (state.ok) return <FormMessage state={state} />;

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="project_id" value={projectId} />
      <Field
        label="Vì sao bạn phù hợp?"
        name="cover_note"
        errors={errors.cover_note}
        hint="Tối thiểu 20 ký tự. Nêu kinh nghiệm liên quan và thời gian bạn có thể làm."
        required
      >
        {(props) => <Textarea {...props} minLength={20} maxLength={1500} className="min-h-32" />}
      </Field>
      <Field
        label="Cách liên hệ với bạn"
        name="contact"
        errors={errors.contact}
        hint="Email, số điện thoại hoặc Zalo. Chỉ doanh nghiệp này nhìn thấy."
        required
      >
        {(props) => <Input {...props} defaultValue={defaultContact} minLength={5} maxLength={160} />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} block pendingLabel="Đang gửi…">
        <Send aria-hidden="true" />
        Gửi đơn ứng tuyển
      </PendingButton>
    </form>
  );
}

const PROJECT_REPORT_REASONS: ReportReason[] = ["misleading", "inappropriate", "other"];

export function ReportProjectForm({ projectId }: { projectId: string }) {
  const { state, pending, formProps } = useActionForm(reportProjectAction);
  const errors = state.fieldErrors ?? {};

  if (state.ok) return <FormMessage state={state} />;

  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="project_id" value={projectId} />
      <Field label="Lý do" name="reason" errors={errors.reason} required>
        {(props) => (
          <Select {...props} defaultValue="">
            <option value="" disabled>
              — Chọn lý do —
            </option>
            {PROJECT_REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {REPORT_REASON_LABELS[reason]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Chi tiết" name="details" errors={errors.details} required>
        {(props) => <Textarea {...props} minLength={10} maxLength={2000} className="min-h-20" />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} variant="secondary" size="sm" className="self-start">
        <Flag aria-hidden="true" />
        Gửi báo cáo
      </PendingButton>
    </form>
  );
}

/** Adds one self-declared entry (experience, personal project or work sample). */
export function PortfolioItemForm() {
  const { state, pending, formProps } = useActionForm(addPortfolioItemAction, { resetOnSuccess: true });
  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Field label="Loại" name="kind" errors={errors.kind} required>
          {(props) => (
            <Select {...props} defaultValue="work_sample">
              {Object.entries(PORTFOLIO_KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Tiêu đề" name="title" errors={errors.title} required>
          {(props) => <Input {...props} minLength={3} maxLength={120} placeholder="Bộ poster tuyển thành viên CLB" />}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tổ chức / nơi thực hiện" name="organization" errors={errors.organization} hint="Không bắt buộc.">
          {(props) => <Input {...props} maxLength={120} placeholder="CLB Truyền thông NEU" />}
        </Field>
        <Field label="Thời gian" name="period" errors={errors.period} hint="Không bắt buộc.">
          {(props) => <Input {...props} maxLength={60} placeholder="03/2026 – 06/2026" />}
        </Field>
      </div>
      <Field label="Mô tả" name="description" errors={errors.description} hint="Bạn đã làm gì, kết quả ra sao.">
        {(props) => <Textarea {...props} maxLength={1000} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Đường dẫn sản phẩm" name="url" errors={errors.url} hint="Không bắt buộc. Bắt đầu bằng https://">
          {(props) => <Input {...props} type="url" maxLength={300} placeholder="https://drive.google.com/…" />}
        </Field>
        <Field label="Kỹ năng liên quan" name="skills" errors={errors.skills} hint="Cách nhau bằng dấu phẩy, tối đa 8.">
          {(props) => <Input {...props} placeholder="Canva, Content" />}
        </Field>
      </div>
      <FormMessage state={state} />
      <PendingButton pending={pending} className="self-start" pendingLabel="Đang thêm…">
        <Plus aria-hidden="true" />
        Thêm vào hồ sơ
      </PendingButton>
    </form>
  );
}
