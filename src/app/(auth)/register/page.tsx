import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, GraduationCap } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { getUniversities } from "@/lib/data/reference";
import { RegisterForm } from "@/components/forms/auth-forms";
import { BusinessRegisterForm } from "@/components/forms/business-forms";
import { AuthDivider, GoogleButton } from "@/components/forms/google-button";
import { MigrationNotice, SetupNotice, Skeleton, isMissingSchemaError } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import type { University } from "@/types/domain";

export const metadata: Metadata = { title: "Đăng ký" };

const ACCOUNT_TYPES = [
  { key: "student", label: "Sinh viên", href: "/register", icon: GraduationCap },
  { key: "business", label: "Doanh nghiệp", href: "/register?type=business", icon: Building2 },
] as const;

async function StudentRegister() {
  let universities: University[];
  try {
    universities = await getUniversities();
  } catch (error) {
    if (isMissingSchemaError(error)) return <MigrationNotice />;
    throw error;
  }
  return (
    <>
      <GoogleButton label="Đăng ký bằng Google" />
      <AuthDivider />
      <RegisterForm universities={universities} />
    </>
  );
}

function BusinessRegister() {
  return (
    <>
      <BusinessRegisterForm />
      <p className="text-sm text-muted-foreground">
        Muốn dùng tài khoản Google?{" "}
        <Link href="/business/register" className="font-bold text-foreground underline underline-offset-4">
          Đăng nhập bằng Google rồi chuyển sang tài khoản doanh nghiệp
        </Link>
        .
      </p>
    </>
  );
}

async function RegisterContent({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const params = await searchParams;
  const type = params.type === "business" ? "business" : "student";

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl">{type === "business" ? "Tài khoản doanh nghiệp" : "Tạo tài khoản"}</h1>
        <p className="text-muted-foreground">
          {type === "business"
            ? "Đăng dự án ngắn hạn có trả thù lao và tìm sinh viên có năng lực đã được kiểm chứng. Hồ sơ cần được xác minh trước khi đăng dự án."
            : "Mỗi tài khoản vừa có thể dạy, vừa có thể học. Bạn nhận ngay 2 giờ kỹ năng dùng thử."}
        </p>
      </div>

      <div role="tablist" aria-label="Loại tài khoản" className="inline-flex rounded-base border-2 border-border bg-surface p-1 shadow-brutal-sm">
        {ACCOUNT_TYPES.map(({ key, label, href, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            role="tab"
            aria-selected={type === key}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-extrabold whitespace-nowrap",
              type === key ? "bg-main" : "hover:bg-muted",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>

      {type === "business" ? <BusinessRegister /> : <StudentRegister />}
    </div>
  );
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <div className="space-y-6">
      {isSupabaseConfigured() ? (
        <Suspense fallback={<Skeleton className="h-96" />}>
          <RegisterContent searchParams={searchParams} />
        </Suspense>
      ) : (
        <>
          <h1 className="text-4xl">Tạo tài khoản</h1>
          <SetupNotice />
        </>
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
