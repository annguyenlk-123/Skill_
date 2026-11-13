import { getCurrentUser } from "@/lib/auth";
import { MobileTabBar, SidebarNav, type NavVariant } from "@/components/layout/nav-links";

/**
 * Picks the navigation for the signed-in role. Students (and guests) and
 * businesses get clearly separate menus. This only decides what to SHOW —
 * every page and database function enforces the role itself.
 */
async function getNavVariant(): Promise<NavVariant> {
  const user = await getCurrentUser().catch(() => null);
  return user?.profile.role === "business" ? "business" : "student";
}

export async function RoleSidebarNav() {
  return <SidebarNav variant={await getNavVariant()} />;
}

export async function RoleMobileTabBar() {
  return <MobileTabBar variant={await getNavVariant()} />;
}
