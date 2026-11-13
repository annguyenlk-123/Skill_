"use client";

import * as React from "react";
import { Save, Send } from "lucide-react";
import { registerBusinessAction } from "@/lib/actions/auth";
import {
  convertToBusinessAction,
  createProjectAction,
  respondToApplicationAction,
  submitBusinessProfileAction,
  updateProjectAction,
} from "@/lib/actions/business";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { FormMessage } from "@/components/ui/feedback";
import { TYPICAL_PROJECT_DAYS, WORK_FORMAT_LABELS } from "@/lib/constants";
import { toVietnamDateInput } from "@/lib/format";
import type { ApplicationStatus, Business, Project, SkillCategory, TeachingFormat } from "@/types/domain";

/** Email sign-up for a business account (no skill credits, needs verification). */
export function BusinessRegisterForm() {
  const { state, pending, formProps } = useActionForm(registerBusinessAction);
  const errors = state.fieldErrors ?? {};

  if (state.ok) return <FormMessage state={state} />;

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field label="Tên doanh nghiệp" name="company_name" errors={errors.company_name} required>
        {(props) => <Input {...props} autoComplete="organization" maxLength={120} placeholder="Công ty TNHH Sao Mai" />}
      </Field>
      <Field label="Họ tên người liên hệ" name="full_name" errors={errors.full_name} required>
        {(props) => <Input {...props} autoComplete="name" maxLength={80} placeholder="Trần Thu Lan" />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email công việc" name="email" errors={errors.email} required>
          {(props) => <Input {...props} type="email" autoComplete="email" placeholder="tuyendung@congty.vn" />}
        </Field>
        <Field
          label="Mật khẩu"
          name="password"
          errors={errors.password}
          hint="Ít nhất 8 ký tự, gồm chữ và số."
          required
        >
          {(props) => <Input {...props} type="password" autoComplete="new-password" />}
        </Field>
      </div>
      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block pendingLabel="Đang tạo tài khoản…">
        Tạo tài khoản doanh nghiệp
      </PendingButton>
    </form>
  );
}

/** One-time switch of a fresh student account (e.g. from Google) to a business account. */
export function ConvertBusinessForm() {
  const { state, pending, formProps } = useActionForm(convertToBusinessAction, {
    confirm:
      "Chuyển tài khoản này thành tài khoản doanh nghiệp? Bạn sẽ không dùng được các tính năng dạy/học bằng giờ kỹ năng, và không thể chuyển ngược lại.",
  });
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field label="Tên doanh nghiệp" name="company_name" errors={state.fieldErrors?.company_name} required>
        {(props) => <Input {...props} autoComplete="organization" maxLength={120} placeholder="Công ty TNHH Sao Mai" />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} pendingLabel="Đang chuyển…">
        Chuyển sang tài khoản doanh nghiệp
      </PendingButton>
    </form>
  );
}

export function BusinessProfileForm({ business }: { business: Business }) {
  const { state, pending, formProps } = useActionForm(submitBusinessProfileAction);
  const errors = state.fieldErrors ?? {};
  const isVerified = business.status === "verified";

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Tên doanh nghiệp"
          name="company_name"
          errors={errors.company_name}
          hint={isVerified ? "Đổi tên sẽ cần xác minh lại." : undefined}
          required
        >
          {(props) => <Input {...props} defaultValue={business.company_name} maxLength={120} />}
        </Field>
        <Field
          label="Mã số thuế"
          name="tax_code"
          errors={errors.tax_code}
          hint={isVerified ? "Đổi mã số thuế sẽ cần xác minh lại." : "10 chữ số. Dùng để quản trị viên xác minh, không hiển thị công khai."}
          required
        >
          {(props) => (
            <Input {...props} defaultValue={business.tax_code ?? ""} inputMode="numeric" maxLength={14} placeholder="0101234567" />
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Lĩnh vực" name="industry" errors={errors.industry} hint="Không bắt buộc.">
          {(props) => <Input {...props} defaultValue={business.industry ?? ""} maxLength={80} placeholder="F&B, Thương mại điện tử…" />}
        </Field>
        <Field label="Website" name="website" errors={errors.website} hint="Không bắt buộc.">
          {(props) => (
            <Input {...props} type="url" defaultValue={business.website ?? ""} maxLength={200} placeholder="https://congty.vn" />
          )}
        </Field>
      </div>

      <Field
        label="Giới thiệu doanh nghiệp"
        name="description"
        errors={errors.description}
        hint="Tối thiểu 30 ký tự. Hiển thị cho sinh viên trên trang dự án."
        required
      >
        {(props) => (
          <Textarea {...props} defaultValue={business.description ?? ""} minLength={30} maxLength={1500} className="min-h-32" />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Email liên hệ"
          name="contact_email"
          errors={errors.contact_email}
          hint="Chỉ sinh viên bạn đã nhận mới thấy."
          required
        >
          {(props) => <Input {...props} type="email" defaultValue={business.contact_email ?? ""} maxLength={160} />}
        </Field>
        <Field
          label="Số điện thoại / Zalo"
          name="contact_phone"
          errors={errors.contact_phone}
          hint="Không bắt buộc. Chỉ sinh viên bạn đã nhận mới thấy."
        >
          {(props) => <Input {...props} type="tel" defaultValue={business.contact_phone ?? ""} maxLength={30} />}
        </Field>
      </div>

      <FormMessage state={state} />
      <PendingButton pending={pending} className="self-start" pendingLabel="Đang lưu…">
        {isVerified ? <Save aria-hidden="true" /> : <Send aria-hidden="true" />}
        {isVerified ? "Lưu hồ sơ" : "Lưu và gửi xác minh"}
      </PendingButton>
    </form>
  );
}

/** Create (no `project`) or edit a micro-internship project. */
export function ProjectForm({
  categories,
  project,
  minDeadline,
}: {
  categories: SkillCategory[];
  project?: Project;
  /** Earliest selectable deadline as a Vietnam date ("2026-11-20"). */
  minDeadline: string;
}) {
  const { state, pending, formProps } = useActionForm(project ? updateProjectAction : createProjectAction);
  const [format, setFormat] = React.useState<TeachingFormat>(project?.work_format ?? "online");
  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      {project ? <input type="hidden" name="id" value={project.id} /> : null}

      <Field
        label="Tiêu đề dự án"
        name="title"
        errors={errors.title}
        hint="Nói rõ việc cần làm. Ví dụ: Viết 5 bài đăng Facebook cho quán cà phê"
        required
      >
        {(props) => <Input {...props} defaultValue={project?.title} minLength={8} maxLength={120} />}
      </Field>

      <Field
        label="Mô tả công việc"
        name="description"
        errors={errors.description}
        hint="Tối thiểu 40 ký tự. Bối cảnh, yêu cầu và cách hai bên phối hợp."
        required
      >
        {(props) => (
          <Textarea {...props} defaultValue={project?.description} minLength={40} maxLength={4000} className="min-h-36" />
        )}
      </Field>

      <Field
        label="Sản phẩm cần bàn giao"
        name="deliverables"
        errors={errors.deliverables}
        hint="Sinh viên sẽ nộp gì khi kết thúc dự án."
        required
      >
        {(props) => (
          <Textarea
            {...props}
            defaultValue={project?.deliverables}
            minLength={10}
            maxLength={2000}
            placeholder="5 bài đăng kèm hình minh họa, bàn giao qua Google Docs."
          />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Kỹ năng yêu cầu"
          name="required_skills"
          errors={errors.required_skills}
          hint="Cách nhau bằng dấu phẩy, từ 1 đến 10 kỹ năng."
          required
        >
          {(props) => (
            <Input {...props} defaultValue={project?.required_skills.join(", ")} placeholder="Content, Canva, Tiếng Anh" />
          )}
        </Field>
        <Field label="Lĩnh vực kỹ năng" name="category_id" errors={errors.category_id} hint="Không bắt buộc. Giúp sinh viên lọc dự án.">
          {(props) => (
            <Select {...props} defaultValue={project?.category_id ?? ""}>
              <option value="">— Không chọn —</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_vi}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field
          label="Thời lượng (ngày)"
          name="duration_days"
          errors={errors.duration_days}
          hint={`Thường từ ${TYPICAL_PROJECT_DAYS.min} đến ${TYPICAL_PROJECT_DAYS.max} ngày.`}
          required
        >
          {(props) => <Input {...props} type="number" min={1} max={30} step={1} defaultValue={project?.duration_days ?? 5} />}
        </Field>
        <Field label="Thù lao (VND)" name="compensation_vnd" errors={errors.compensation_vnd} hint="Tổng thù lao cho một sinh viên." required>
          {(props) => (
            <Input
              {...props}
              type="number"
              min={50000}
              max={100000000}
              step={10000}
              defaultValue={project?.compensation_vnd ?? ""}
              placeholder="800000"
            />
          )}
        </Field>
        <Field label="Số vị trí" name="positions" errors={errors.positions} required>
          {(props) => <Input {...props} type="number" min={1} max={20} step={1} defaultValue={project?.positions ?? 1} />}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Hạn nộp đơn" name="application_deadline" errors={errors.application_deadline} required>
          {(props) => (
            <Input
              {...props}
              type="date"
              min={minDeadline}
              defaultValue={project ? toVietnamDateInput(project.application_deadline) : ""}
            />
          )}
        </Field>
        <Field label="Hình thức làm việc" name="work_format" errors={errors.work_format} required>
          {(props) => (
            <Select {...props} value={format} onChange={(event) => setFormat(event.target.value as TeachingFormat)}>
              {Object.entries(WORK_FORMAT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field
          label="Địa điểm"
          name="location"
          errors={errors.location}
          hint={format === "online" ? "Không cần khi làm từ xa." : "Ví dụ: Quận 1, TP. Hồ Chí Minh"}
          required={format !== "online"}
        >
          {(props) => <Input {...props} defaultValue={project?.location ?? ""} maxLength={160} />}
        </Field>
      </div>

      <p className="rounded-base border-2 border-border bg-main-soft px-3.5 py-2.5 text-sm font-bold">
        Thù lao do doanh nghiệp và sinh viên tự thanh toán trực tiếp với nhau. Skill-Barter không giữ hay chuyển tiền.
      </p>

      <FormMessage state={state} />

      {project ? (
        <PendingButton pending={pending} className="self-start" pendingLabel="Đang lưu…">
          <Save aria-hidden="true" />
          Lưu thay đổi
        </PendingButton>
      ) : (
        <div className="flex flex-wrap gap-2">
          <PendingButton pending={pending} name="status" value="open" pendingLabel="Đang đăng…">
            <Send aria-hidden="true" />
            Đăng và mở tuyển
          </PendingButton>
          <PendingButton pending={pending} name="status" value="draft" variant="secondary" pendingLabel="Đang lưu…">
            Lưu bản nháp
          </PendingButton>
        </div>
      )}
    </form>
  );
}

/** Shortlist / accept / reject one applicant, with an optional message. */
export function ApplicationDecisionForm({
  applicationId,
  status,
  seatsLeft,
}: {
  applicationId: string;
  status: ApplicationStatus;
  seatsLeft: number;
}) {
  const { state, pending, formProps } = useActionForm(respondToApplicationAction);
  return (
    <form {...formProps} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={applicationId} />
      <Input
        name="note"
        maxLength={1000}
        placeholder="Lời nhắn cho ứng viên (không bắt buộc)"
        aria-label="Lời nhắn cho ứng viên"
      />
      <div className="flex flex-wrap gap-2">
        <PendingButton
          pending={pending}
          name="decision"
          value="accept"
          variant="mint"
          size="sm"
          disabled={seatsLeft <= 0}
          title={seatsLeft <= 0 ? "Dự án đã nhận đủ số người" : undefined}
        >
          Nhận
        </PendingButton>
        {status === "pending" ? (
          <PendingButton pending={pending} name="decision" value="shortlist" variant="lavender" size="sm">
            Vào vòng trong
          </PendingButton>
        ) : null}
        <PendingButton pending={pending} name="decision" value="reject" variant="secondary" size="sm">
          Từ chối
        </PendingButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
