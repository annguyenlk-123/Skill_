"use client";

import Link from "next/link";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
} from "@/lib/actions/auth";
import { PendingButton, useActionForm } from "@/components/forms/action-form";
import { ProfileFields } from "@/components/forms/profile-fields";
import { Field, Input } from "@/components/ui/form";
import { FormMessage } from "@/components/ui/feedback";
import type { University } from "@/types/domain";

export function LoginForm({ next }: { next?: string }) {
  const { state, pending, formProps } = useActionForm(loginAction);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field label="Email" name="email" errors={errors.email} required>
        {(props) => <Input {...props} type="email" autoComplete="email" placeholder="ban@truong.edu.vn" />}
      </Field>
      <Field label="Mật khẩu" name="password" errors={errors.password} required>
        {(props) => <Input {...props} type="password" autoComplete="current-password" />}
      </Field>
      <div className="-mt-1 text-right">
        <Link href="/forgot-password" className="text-sm font-bold underline underline-offset-4">
          Quên mật khẩu?
        </Link>
      </div>
      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block pendingLabel="Đang đăng nhập…">
        Đăng nhập
      </PendingButton>
    </form>
  );
}

export function RegisterForm({ universities }: { universities: University[] }) {
  const { state, pending, formProps } = useActionForm(registerAction);
  const errors = state.fieldErrors ?? {};

  if (state.ok) {
    return <FormMessage state={state} />;
  }

  return (
    <form {...formProps} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" name="email" errors={errors.email} required>
          {(props) => <Input {...props} type="email" autoComplete="email" placeholder="ban@truong.edu.vn" />}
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
      <ProfileFields universities={universities} errors={errors} />
      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block pendingLabel="Đang tạo tài khoản…">
        Tạo tài khoản và nhận 2 giờ kỹ năng
      </PendingButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { state, pending, formProps } = useActionForm(forgotPasswordAction);
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field label="Email đã đăng ký" name="email" errors={state.fieldErrors?.email} required>
        {(props) => <Input {...props} type="email" autoComplete="email" />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block pendingLabel="Đang gửi…">
        Gửi liên kết đặt lại mật khẩu
      </PendingButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const { state, pending, formProps } = useActionForm(resetPasswordAction);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <Field
        label="Mật khẩu mới"
        name="password"
        errors={errors.password}
        hint="Ít nhất 8 ký tự, gồm chữ và số."
        required
      >
        {(props) => <Input {...props} type="password" autoComplete="new-password" />}
      </Field>
      <Field label="Nhập lại mật khẩu mới" name="confirm_password" errors={errors.confirm_password} required>
        {(props) => <Input {...props} type="password" autoComplete="new-password" />}
      </Field>
      <FormMessage state={state} />
      <PendingButton pending={pending} size="lg" block>
        Lưu mật khẩu mới
      </PendingButton>
    </form>
  );
}
