import type { Metadata } from "next";
import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { ForgotPasswordForm } from "@/components/forms/auth-forms";
import { SetupNotice } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Quên mật khẩu" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl">Quên mật khẩu?</h1>
        <p className="text-muted-foreground">Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.</p>
      </div>
      {isSupabaseConfigured() ? <ForgotPasswordForm /> : <SetupNotice />}
      <p className="text-sm font-medium">
        <Link href="/login" className="font-extrabold underline underline-offset-4">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </div>
  );
}
