"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  Compass,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Bảng điều khiển", short: "Tổng quan", icon: LayoutDashboard },
  { href: "/marketplace", label: "Khám phá kỹ năng", short: "Khám phá", icon: Compass },
  { href: "/teach", label: "Dạy kỹ năng", short: "Dạy", icon: GraduationCap },
  { href: "/sessions", label: "Buổi học", short: "Buổi học", icon: CalendarClock },
  { href: "/wallet", label: "Ví giờ kỹ năng", short: "Ví", icon: Wallet },
  { href: "/profile", label: "Hồ sơ của tôi", short: "Hồ sơ", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1.5">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-colors",
              active
                ? "border-border bg-main shadow-brutal-sm"
                : "border-transparent hover:border-border hover:bg-surface",
            )}
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminNavLink() {
  const pathname = usePathname();
  const active = isActive(pathname, "/admin");
  return (
    <Link
      href="/admin"
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-colors",
        active ? "border-border bg-lavender shadow-brutal-sm" : "border-transparent hover:border-border hover:bg-surface",
      )}
    >
      <ShieldCheck className="size-4.5" aria-hidden="true" />
      Quản trị
    </Link>
  );
}

/** Bottom tab bar for phones and tablets. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {NAV_ITEMS.filter((item) => item.href !== "/profile").map(({ href, short, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-bold",
                  active ? "bg-main" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
