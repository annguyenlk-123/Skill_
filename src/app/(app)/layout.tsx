import { Suspense } from "react";
import { Logo } from "@/components/ui/display";
import { RoleMobileTabBar, RoleSidebarNav } from "@/components/layout/role-nav";
import { SidebarUserArea, TopBarUserArea, UserAreaFallback } from "@/components/layout/user-area";
import { VipPreviewButton } from "@/components/vip/vip-preview";

/**
 * Application shell: sidebar on desktop, top bar + bottom tab bar on mobile.
 * The shell itself is static; everything that reads the session streams in behind
 * a <Suspense> boundary.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 border-r-2 border-border bg-muted p-5 lg:flex">
        <div className="flex items-center justify-between gap-2">
          <Logo />
          <VipPreviewButton />
        </div>
        {/* Padding keeps the active item's hard shadow from being clipped by the scroll box. */}
        <div className="-mr-1 flex-1 overflow-y-auto pr-1 pb-1">
          <Suspense>
            <RoleSidebarNav />
          </Suspense>
        </div>
        <Suspense fallback={<UserAreaFallback />}>
          <SidebarUserArea />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-2 border-border bg-background px-4 py-3 lg:hidden">
          {/* Phones: mark only, so the balance, avatar and actions always fit. */}
          <Logo className="max-sm:[&>span:last-child]:sr-only" />
          <div className="flex min-w-0 items-center gap-2">
            <VipPreviewButton />
            <Suspense fallback={<UserAreaFallback />}>
              <TopBarUserArea />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-8 sm:pt-10 lg:pb-12">{children}</main>
      </div>

      <Suspense>
        <RoleMobileTabBar />
      </Suspense>
    </div>
  );
}
