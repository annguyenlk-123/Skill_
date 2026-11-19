import Link from "next/link";
import { Cheese, LogOut, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getCreditAccount } from "@/lib/data/wallet";
import { logoutAction } from "@/lib/actions/auth";
import { Avatar } from "@/components/ui/display";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { AdminNavLink } from "@/components/layout/nav-links";

async function loadUserWithBalance() {
  const user = await getCurrentUser();
  if (!user) return null;
  const account = await getCreditAccount(user.id).catch(() => null);
  return { user, available: account?.available ?? 0 };
}

function CreditChip({ available }: { available: number }) {
  return (
    <Link
      href="/wallet"
      className="brutal brutal-press inline-flex items-center gap-1.5 bg-main px-3 py-1.5 text-sm font-black shadow-brutal-sm"
      aria-label={`Số dư: ${available} Cheese`}
    >
      <Cheese className="size-4" aria-hidden="true" />
      <span className="tabular-nums">{available}</span>
      {/* Phones under 390px: icon + number only, so the top bar (with the VIP star) still fits. */}
      <span className="font-bold max-[389px]:sr-only">Cheese</span>
    </Link>
  );
}

/** Business accounts have no skill credits: show the account type instead. */
function BusinessChip() {
  return (
    // Text only (no icon) so it fits next to "Thoát" at the same 14px size.
    <span className="inline-flex shrink-0 items-center rounded-base border-2 border-border bg-blue-soft px-2.5 py-1 text-sm font-bold whitespace-nowrap">
      Doanh nghiệp
    </span>
  );
}

function GuestActions({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "flex items-center gap-2" : "flex flex-col gap-2"}>
      <ButtonLink href="/login" variant="secondary" size="sm" block={!compact}>
        Đăng nhập
      </ButtonLink>
      <ButtonLink href="/register" size="sm" block={!compact}>
        Đăng ký
      </ButtonLink>
    </div>
  );
}

/** Desktop sidebar footer: admin link, balance, identity and sign-out. */
export async function SidebarUserArea() {
  const data = await loadUserWithBalance();
  if (!data) return <GuestActions />;
  const { user, available } = data;

  return (
    <div className="flex flex-col gap-3">
      {user.profile.role === "admin" ? <AdminNavLink /> : null}
      <div className="brutal bg-surface p-3 shadow-brutal-sm">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.profile.full_name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">{user.profile.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          {user.profile.role === "business" ? <BusinessChip /> : <CreditChip available={available} />}
          <form action={logoutAction}>
            {/* No side padding so "Thoát" lines up with the name/email above; hover underlines instead of
                drawing an outline that would touch the card border. */}
            {/* Plain text button: no lift/press effect, just an underline on hover. */}
            <button
              type="submit"
              aria-label="Đăng xuất"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 text-sm font-bold whitespace-nowrap hover:underline [&_svg]:size-4"
            >
              <LogOut aria-hidden="true" />
              Thoát
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/** Mobile top bar: balance chip + compact identity / sign-out. */
export async function TopBarUserArea() {
  const data = await loadUserWithBalance();
  if (!data) return <GuestActions compact />;
  const { user, available } = data;

  return (
    <div className="flex items-center gap-2">
      {user.profile.role === "admin" ? (
        <ButtonLink href="/admin" variant="lavender" size="icon" className="size-9 shadow-brutal-sm" aria-label="Quản trị">
          <ShieldCheck aria-hidden="true" />
        </ButtonLink>
      ) : null}
      {user.profile.role === "business" ? null : <CreditChip available={available} />}
      <Link
        href={user.profile.role === "business" ? "/business/profile" : "/profile"}
        aria-label={user.profile.role === "business" ? "Hồ sơ doanh nghiệp" : "Hồ sơ của tôi"}
      >
        <Avatar name={user.profile.full_name} size="sm" />
      </Link>
      <form action={logoutAction}>
        <button
          type="submit"
          aria-label="Đăng xuất"
          className="flex size-10 cursor-pointer items-center justify-center rounded-base hover:bg-muted [&_svg]:size-4"
        >
          <LogOut aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}

export function UserAreaFallback() {
  return <Skeleton className="h-10 w-28" />;
}
