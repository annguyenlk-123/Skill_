import Link from "next/link";
import { Suspense } from "react";
import { BriefcaseBusiness, Compass, GraduationCap, LayoutDashboard, LogIn, Menu } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

/** Ways into the app from the landing page. Guests can open all of them. */
const APP_LINKS = [
  { href: "/marketplace", label: "Tìm kỹ năng", icon: Compass },
  { href: "/teach", label: "Dạy kỹ năng", icon: GraduationCap },
  { href: "/internships", label: "Tìm dự án", icon: BriefcaseBusiness },
];

const MENU_ID = "landing-menu";
const MENU_ITEM = "flex items-center gap-3 rounded-base px-3 py-3 text-sm font-bold hover:bg-main-soft [&_svg]:size-5";

/** Desktop header links. */
export function LandingNav() {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="hidden items-center gap-1 rounded-full border-2 border-border bg-surface p-1 text-sm font-bold shadow-brutal-sm lg:flex"
    >
      {APP_LINKS.map(({ href, label }) => (
        <Link key={href} href={href} className="rounded-full px-4 py-1.5 whitespace-nowrap transition-colors hover:bg-main">
          {label}
        </Link>
      ))}
      <a href="#cach-hoat-dong" className="rounded-full px-4 py-1.5 whitespace-nowrap transition-colors hover:bg-main">
        Cách hoạt động
      </a>
    </nav>
  );
}

/** Phones only: the header has no room for "Đăng nhập" there, so the menu offers it. */
async function MenuLoginLink() {
  let signedIn = false;
  try {
    signedIn = Boolean(await getCurrentUser());
  } catch (error) {
    unstable_rethrow(error);
  }
  if (signedIn) return null;
  return (
    <Link href="/login" className={cn(MENU_ITEM, "sm:hidden")}>
      <LogIn aria-hidden="true" />
      Đăng nhập
    </Link>
  );
}

/** Phone/tablet menu. The native popover handles Escape, outside clicks and focus. */
export function LandingMenu() {
  return (
    <div className="lg:hidden">
      <button
        type="button"
        popoverTarget={MENU_ID}
        aria-label="Mở menu"
        className="brutal brutal-press flex size-11 cursor-pointer items-center justify-center bg-surface shadow-brutal-sm"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <div
        id={MENU_ID}
        popover="auto"
        className="brutal fixed inset-auto top-20 right-4 m-0 w-64 bg-surface p-2 text-foreground shadow-brutal-sm"
      >
        <nav aria-label="Menu">
          <Link href="/dashboard" className={MENU_ITEM}>
            <LayoutDashboard aria-hidden="true" />
            Bảng điều khiển
          </Link>
          {APP_LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={MENU_ITEM}>
              <Icon aria-hidden="true" />
              {label}
            </Link>
          ))}
          <Suspense>
            <MenuLoginLink />
          </Suspense>
        </nav>
      </div>
    </div>
  );
}
