import { Sparkles, Star } from "lucide-react";
import { Logo } from "@/components/ui/display";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="dot-grid relative hidden flex-col justify-between overflow-hidden border-r-2 border-border bg-main p-10 lg:flex">
        <Logo />
        <div className="relative space-y-5">
          <h2 className="text-5xl leading-[1.2]">
            Kỹ năng của bạn
            <br />
            <span className="whitespace-nowrap">
              là <span className="bg-surface px-2">tiền tệ</span>.
            </span>
          </h2>
          <p className="max-w-sm text-base font-semibold">
            Dạy 1 giờ, nhận 1 giờ kỹ năng. Dùng giờ kỹ năng để học bất cứ điều gì từ sinh viên khác.
          </p>
          <div className="brutal inline-flex items-center gap-2 bg-surface px-4 py-2 text-sm font-extrabold">
            <Sparkles className="size-4" aria-hidden="true" />
            Tặng 2 giờ kỹ năng khi đăng ký
          </div>
        </div>
        <div aria-hidden="true">
          <div className="brutal absolute top-24 right-10 size-20 rotate-12 bg-pink" />
          <div className="absolute right-28 bottom-40 size-16 rounded-full border-2 border-border bg-lavender shadow-brutal" />
          <Star className="absolute top-56 right-8 size-10 fill-surface" />
        </div>
        <p className="text-xs font-bold">Nền tảng trao đổi kỹ năng dành cho sinh viên Việt Nam</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-lg">{children}</div>
      </main>
    </div>
  );
}
