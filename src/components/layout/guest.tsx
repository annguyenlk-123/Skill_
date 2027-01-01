import { ButtonLink } from "@/components/ui/button";

/** Sign-in URL that brings the visitor back to `next` afterwards. */
export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}

/** One-line bar on personal pages telling a signed-out visitor they are only browsing. */
export function GuestNotice({ next }: { next: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-base border-2 border-border bg-main-soft px-4 py-3">
      <p className="text-sm font-bold">Bạn đang xem thử. Đăng nhập để sử dụng.</p>
      <ButtonLink href={loginHref(next)} size="sm">
        Đăng nhập
      </ButtonLink>
    </div>
  );
}
