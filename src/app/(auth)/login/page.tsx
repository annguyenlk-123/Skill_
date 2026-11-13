import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { safeRedirectPath } from "@/lib/utils";
import { LoginForm } from "@/components/forms/auth-forms";
import { AuthDivider, GoogleButton } from "@/components/forms/google-button";
import { Alert, SetupNotice, Skeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đăng nhập" };

const NOTICES: Record<string, string> = {
  auth: "Không thể tự đăng nhập từ liên kết này (liên kết đã hết hạn, hoặc được mở ở trình duyệt khác với nơi bạn đăng ký). Nếu bạn vừa xác nhận email, hãy đăng nhập bằng email và mật khẩu bên dưới.",
  google: "Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại hoặc dùng email và mật khẩu.",
  google_disabled:
    "Đăng nhập bằng Google chưa được bật cho hệ thống này. Vui lòng dùng email và mật khẩu.",
};

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeRedirectPath(params.next) : undefined;
  const notice = typeof params.error === "string" ? NOTICES[params.error] : undefined;
  return (
    <>
      {notice ? <Alert tone="warning">{notice}</Alert> : null}
      <GoogleButton next={next} />
      <AuthDivider />
      <LoginForm next={next} />
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl">Chào mừng trở lại</h1>
        <p className="text-muted-foreground">Đăng nhập để tiếp tục trao đổi kỹ năng.</p>
      </div>
      {isSupabaseConfigured() ? (
        <Suspense fallback={<Skeleton className="h-64" />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      ) : (
        <SetupNotice />
      )}
      <p className="text-sm font-medium">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-extrabold underline underline-offset-4">
          Đăng ký miễn phí
        </Link>
      </p>
    </div>
  );
}
