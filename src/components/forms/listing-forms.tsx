"use client";

import * as React from "react";
import { Plus, Save } from "lucide-react";
import { addSlotAction, createListingAction, updateListingAction } from "@/lib/actions/listings";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { FormMessage } from "@/components/ui/feedback";
import { EXPERIENCE_LABELS, FORMAT_LABELS, SESSION_DURATIONS } from "@/lib/constants";
import type { SkillCategory, SkillListing, TeachingFormat } from "@/types/domain";

/** Create (no `listing`) or edit a skill listing. */
export function ListingForm({ categories, listing }: { categories: SkillCategory[]; listing?: SkillListing }) {
  const { state, pending, formProps } = useActionForm(listing ? updateListingAction : createListingAction);
  const [format, setFormat] = React.useState<TeachingFormat>(listing?.format ?? "online");
  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      {listing ? <input type="hidden" name="id" value={listing.id} /> : null}

      <Field
        label="Tiêu đề"
        name="title"
        errors={errors.title}
        hint="Nói rõ bạn dạy gì, cho ai. Ví dụ: Canva cơ bản cho người mới bắt đầu"
        required
      >
        {(props) => <Input {...props} defaultValue={listing?.title} minLength={8} maxLength={100} />}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Danh mục" name="category_id" errors={errors.category_id} required>
          {(props) => (
            <Select {...props} defaultValue={listing?.category_id ?? ""}>
              <option value="" disabled>
                — Chọn danh mục —
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_vi}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Trình độ phù hợp" name="experience_level" errors={errors.experience_level} required>
          {(props) => (
            <Select {...props} defaultValue={listing?.experience_level ?? "beginner"}>
              {Object.entries(EXPERIENCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <Field
        label="Mô tả"
        name="description"
        errors={errors.description}
        hint="Tối thiểu 40 ký tự. Mô tả trung thực nội dung và kinh nghiệm của bạn."
        required
      >
        {(props) => (
          <Textarea {...props} defaultValue={listing?.description} minLength={40} maxLength={3000} className="min-h-36" />
        )}
      </Field>

      <Field
        label="Người học sẽ đạt được gì"
        name="learning_outcomes"
        errors={errors.learning_outcomes}
        hint="Mỗi dòng một ý, từ 1 đến 8 ý."
        required
      >
        {(props) => (
          <Textarea
            {...props}
            defaultValue={listing?.learning_outcomes.join("\n")}
            placeholder={"Tự thiết kế được poster sự kiện\nBiết dùng mẫu có sẵn và bộ nhận diện màu"}
          />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Cách dạy" name="teaching_method" errors={errors.teaching_method} hint="Không bắt buộc.">
          {(props) => (
            <Textarea
              {...props}
              defaultValue={listing?.teaching_method ?? ""}
              maxLength={1000}
              placeholder="Vừa làm mẫu vừa cho bạn thực hành trên bài của chính bạn…"
            />
          )}
        </Field>
        <Field label="Kiến thức cần có trước" name="prerequisites" errors={errors.prerequisites} hint="Không bắt buộc.">
          {(props) => (
            <Textarea
              {...props}
              defaultValue={listing?.prerequisites ?? ""}
              maxLength={500}
              placeholder="Chỉ cần có laptop và tài khoản Canva miễn phí."
            />
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Hình thức dạy" name="format" errors={errors.format} required>
          {(props) => (
            <Select {...props} value={format} onChange={(event) => setFormat(event.target.value as TeachingFormat)}>
              {Object.entries(FORMAT_LABELS).map(([value, label]) => (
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
          hint={format === "online" ? "Không cần với hình thức trực tuyến." : "Ví dụ: Thư viện Tạ Quang Bửu, Hà Nội"}
          required={format !== "online"}
        >
          {(props) => <Input {...props} defaultValue={listing?.location ?? ""} maxLength={200} />}
        </Field>
      </div>

      <p className="rounded-base border-2 border-border bg-main-soft px-3.5 py-2.5 text-sm font-bold">
        Giá cố định: 1 giờ dạy = 1 giờ kỹ năng. Buổi học dài 1, 2 hoặc 3 giờ tùy khung giờ bạn mở.
      </p>

      <FormMessage state={state} />

      {listing ? (
        <PendingButton pending={pending} className="self-start">
          <Save aria-hidden="true" />
          Lưu thay đổi
        </PendingButton>
      ) : (
        <div className="flex flex-wrap gap-3">
          <PendingButton pending={pending} name="status" value="published" size="lg">
            Đăng kỹ năng
          </PendingButton>
          <PendingButton pending={pending} name="status" value="draft" variant="secondary" size="lg">
            Lưu bản nháp
          </PendingButton>
        </div>
      )}
    </form>
  );
}

export function AddSlotForm({ listingId, minDateTime }: { listingId: string; minDateTime: string }) {
  const { state, pending, formProps } = useActionForm(addSlotAction, { resetOnSuccess: true });
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="listing_id" value={listingId} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Field label="Bắt đầu lúc (giờ Việt Nam)" name="starts_at" errors={errors.starts_at} required>
          {(props) => <Input {...props} type="datetime-local" min={minDateTime} step={900} />}
        </Field>
        <Field label="Thời lượng" name="duration_hours" errors={errors.duration_hours} required>
          {(props) => (
            <Select {...props} defaultValue="1">
              {SESSION_DURATIONS.map((hours) => (
                <option key={hours} value={hours}>
                  {hours} giờ
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <FormMessage state={state} />
      <PendingButton pending={pending} variant="secondary" className="self-start">
        <Plus aria-hidden="true" />
        Thêm khung giờ
      </PendingButton>
    </form>
  );
}
