import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/env";
import { ResetPasswordForm } from "@/components/forms/auth-forms";
import { SetupNotice } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đặt lại mật khẩu" };

export default function ResetPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl">Đặt lại mật khẩu</h1>
        <p className="text-muted-foreground">Nhập mật khẩu mới cho tài khoản của bạn.</p>
      </div>
      {isSupabaseConfigured() ? <ResetPasswordForm /> : <SetupNotice />}
    </div>
  );
}
