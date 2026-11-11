import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { getUniversities } from "@/lib/data/reference";
import { RegisterForm } from "@/components/forms/auth-forms";
import { MigrationNotice, SetupNotice, Skeleton, isMissingSchemaError } from "@/components/ui/feedback";
import type { University } from "@/types/domain";

export const metadata: Metadata = { title: "Đăng ký" };

async function RegisterContent() {
  let universities: University[];
  try {
    universities = await getUniversities();
  } catch (error) {
    if (isMissingSchemaError(error)) return <MigrationNotice />;
    throw error;
  }
  return <RegisterForm universities={universities} />;
}

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl">Tạo tài khoản</h1>
        <p className="text-muted-foreground">
          Mỗi tài khoản vừa có thể dạy, vừa có thể học. Bạn nhận ngay 2 giờ kỹ năng dùng thử.
        </p>
      </div>
      {isSupabaseConfigured() ? (
        <Suspense fallback={<Skeleton className="h-96" />}>
          <RegisterContent />
        </Suspense>
      ) : (
        <SetupNotice />
      )}
      <p className="text-sm font-medium">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-extrabold underline underline-offset-4">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
