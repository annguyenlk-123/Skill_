import { ArrowRight } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ButtonLink } from "@/components/ui/button";

/** Signed-out header actions; also the Suspense fallback while the session is checked. */
export function GuestActions() {
  return (
    <div className="flex items-center gap-2">
      <ButtonLink href="/login" variant="secondary" className="hidden min-w-32 sm:inline-flex">
        Đăng nhập
      </ButtonLink>
      <ButtonLink href="/register" className="min-w-32">
        Đăng ký
      </ButtonLink>
    </div>
  );
}

/** Landing-page header actions: a signed-in visitor gets one way back into the app. */
export async function LandingAuthActions() {
  let signedIn = false;
  try {
    signedIn = Boolean(await getCurrentUser());
  } catch (error) {
    // Let Next.js's own control-flow errors (dynamic rendering bailout) through.
    unstable_rethrow(error);
    // Supabase not reachable / not set up: fall back to the public actions.
  }

  if (!signedIn) return <GuestActions />;

  return (
    <ButtonLink href="/dashboard">
      Vào tài khoản
      <ArrowRight aria-hidden="true" />
    </ButtonLink>
  );
}
