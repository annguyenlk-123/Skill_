"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Compass,
  GraduationCap,
  IdCard,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** Which side of the product the navigation is for. Guests see the student side. */
export type NavVariant = "student" | "business";

interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Only an exact path match marks the item active (for section roots). */
  exact?: boolean;
  /** Hidden from the phone tab bar (reachable from elsewhere). */
  desktopOnly?: boolean;
}

const STUDENT_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Bảng điều khiển", short: "Tổng quan", icon: LayoutDashboard },
  { href: "/marketplace", label: "Khám phá kỹ năng", short: "Khám phá", icon: Compass },
  { href: "/teach", label: "Dạy kỹ năng", short: "Dạy", icon: GraduationCap },
  { href: "/sessions", label: "Buổi học", short: "Buổi học", icon: CalendarClock },
  { href: "/internships", label: "Dự án thực chiến", short: "Dự án", icon: BriefcaseBusiness },
  // On phones the wallet is reached through the balance chip in the top bar,
  // which frees a tab for the portfolio.
  { href: "/wallet", label: "Ví giờ kỹ năng", short: "Ví", icon: Wallet, desktopOnly: true },
  { href: "/portfolio", label: "Hồ sơ năng lực", short: "Năng lực", icon: IdCard },
  { href: "/profile", label: "Hồ sơ của tôi", short: "Hồ sơ", icon: UserRound, desktopOnly: true },
];

const BUSINESS_ITEMS: NavItem[] = [
  { href: "/business", label: "Bảng điều khiển", short: "Tổng quan", icon: LayoutDashboard, exact: true },
  { href: "/business/projects", label: "Dự án của tôi", short: "Dự án", icon: BriefcaseBusiness },
  { href: "/business/students", label: "Tìm sinh viên", short: "Sinh viên", icon: UsersRound },
  { href: "/business/profile", label: "Hồ sơ doanh nghiệp", short: "Công ty", icon: Building2 },
];

const ITEMS: Record<NavVariant, NavItem[]> = { student: STUDENT_ITEMS, business: BUSINESS_ITEMS };

function isActive(pathname: string, item: Pick<NavItem, "href" | "exact">) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarNav({ variant = "student" }: { variant?: NavVariant }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1.5">
      {ITEMS[variant].map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-colors",
              active
                ? "border-border bg-main shadow-brutal-sm"
                : "border-transparent hover:border-border hover:bg-surface",
            )}
          >
            <Icon className="size-4.5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminNavLink() {
  const pathname = usePathname();
  const active = isActive(pathname, { href: "/admin" });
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
export function MobileTabBar({ variant = "student" }: { variant?: NavVariant }) {
  const pathname = usePathname();
  const items = ITEMS[variant].filter((item) => !item.desktopOnly);
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {items.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-0.5 py-2 text-[11px] font-bold whitespace-nowrap",
                  active ? "bg-main" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {item.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
