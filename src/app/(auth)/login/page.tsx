import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { safeRedirectPath } from "@/lib/utils";
import { LoginForm } from "@/components/forms/auth-forms";
import { Alert, SetupNotice, Skeleton } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Đăng nhập" };

const NOTICES: Record<string, string> = {
  auth: "Liên kết xác nhận không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
};

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeRedirectPath(params.next) : undefined;
  const notice = typeof params.error === "string" ? NOTICES[params.error] : undefined;
  return (
    <>
      {notice ? <Alert tone="error">{notice}</Alert> : null}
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
