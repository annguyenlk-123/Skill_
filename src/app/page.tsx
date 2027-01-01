import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  Code,
  Cheese,
  GraduationCap,
  IdCard,
  Languages,
  Megaphone,
  Mic,
  Palette,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Table,
  UserCheck,
} from "lucide-react";
import { SAMPLE_LISTINGS, SAMPLE_PROJECTS } from "@/lib/sample-data";
import { DisplayAdCard } from "@/components/ads/display-ad-card";
import { ListingCard } from "@/components/listings/listing-card";
import { GuestActions, LandingAuthActions } from "@/components/layout/landing-auth-actions";
import { LandingMenu, LandingNav } from "@/components/layout/landing-nav";
import { Logo } from "@/components/ui/display";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Reveal } from "@/components/ui/reveal";
import { VipPreviewButton } from "@/components/vip/vip-preview";
import { ComingSoonBadge } from "@/components/vip/plan-card";
import { BUSINESS_PLANS, STUDENT_PLANS, formatVnd } from "@/lib/vip-plans";
import { cn } from "@/lib/utils";

const STEPS = [
  { icon: GraduationCap, title: "Chia sẻ kỹ năng", text: "Đăng điều bạn giỏi và mở khung giờ rảnh.", tone: "bg-main" },
  { icon: Cheese, title: "Nhận Cheese", text: "Dạy xong 1 giờ, bạn nhận 1 Cheese.", tone: "bg-mint" },
  { icon: BookOpen, title: "Học điều mới", text: "Dùng Cheese để học từ sinh viên khác.", tone: "bg-pink" },
  { icon: IdCard, title: "Xây hồ sơ năng lực", text: "Mỗi buổi dạy là một bằng chứng năng lực thật.", tone: "bg-lavender" },
];

const CATEGORIES = [
  { slug: "ngoai-ngu", name: "Ngoại ngữ", icon: Languages, tone: "bg-blue-soft" },
  { slug: "lap-trinh", name: "Lập trình", icon: Code, tone: "bg-lavender-soft" },
  { slug: "thiet-ke", name: "Thiết kế", icon: Palette, tone: "bg-pink-soft" },
  { slug: "marketing", name: "Marketing", icon: Megaphone, tone: "bg-main-soft" },
  { slug: "tin-hoc-van-phong", name: "Tin học văn phòng", icon: Table, tone: "bg-mint-soft" },
  { slug: "mon-hoc", name: "Môn học đại cương", icon: BookOpen, tone: "bg-blue-soft" },
  { slug: "giao-tiep", name: "Giao tiếp & thuyết trình", icon: Mic, tone: "bg-pink-soft" },
];

const TRUST = [
  {
    icon: Scale,
    title: "Cheese được giữ an toàn",
    text: "Khi đặt lịch, Cheese chỉ được tạm giữ. Người dạy chỉ nhận khi cả hai xác nhận buổi học hoàn thành.",
  },
  {
    icon: UserCheck,
    title: "Đánh giá từ buổi học thật",
    text: "Chỉ người đã tham gia buổi học hoàn thành mới được đánh giá. Không có đánh giá ảo.",
  },
  {
    icon: ShieldCheck,
    title: "Khiếu nại có người xử lý",
    text: "Buổi học có vấn đề? Gửi khiếu nại để quản trị viên xem xét và hoàn Cheese khi hợp lý.",
  },
];

const FAQ = [
  {
    q: "Miceskill có mất phí không?",
    a: "Trao đổi kỹ năng giữa sinh viên không dùng tiền. Bạn dạy để nhận Cheese và dùng Cheese để học.",
  },
  {
    q: "Cheese là gì?",
    a: "Là đơn vị trao đổi nội bộ: 1 giờ dạy hoàn thành = 1 Cheese. Cheese không quy đổi thành tiền mặt.",
  },
  {
    q: "Tôi chưa dạy ai bao giờ thì bắt đầu thế nào?",
    a: "Tài khoản mới được tặng 2 Cheese để học thử. Sau đó hãy đăng một kỹ năng bạn tự tin — một môn đại cương, Canva hay Excel đều được.",
  },
  {
    q: "Nếu tôi phải hủy buổi học thì sao?",
    a: "Hủy trước giờ học ít nhất 12 tiếng: hoàn 100%. Người dạy từ chối hoặc hủy: hoàn 100%. Hủy sát giờ sẽ không hoàn tự động nhưng bạn có thể gửi khiếu nại.",
  },
  {
    q: "Buổi học diễn ra ở đâu?",
    a: "Trực tuyến qua đường dẫn do người dạy cung cấp (Google Meet, Zoom…) hoặc gặp trực tiếp tại địa điểm ghi trong bài đăng.",
  },
  {
    q: "Có chắc tôi sẽ tìm được người dạy kỹ năng mình cần không?",
    a: "Không phải kỹ năng nào cũng luôn có người dạy. Bạn có thể lọc theo lịch trống và xem các kỹ năng thay thế trong chợ kỹ năng.",
  },
];

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-3 text-center">
      <p className="inline-block rounded-full border-2 border-border bg-surface px-3 py-1 text-xs font-extrabold tracking-widest uppercase">
        {eyebrow}
      </p>
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      {text ? <p className="text-muted-foreground">{text}</p> : null}
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-border bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Mark matches the 44px star button and header buttons. */}
          <Logo markClassName="size-11" className="max-sm:[&>span:last-child]:sr-only" />
          <LandingNav />
          <div className="flex items-center gap-2">
            {/* Same 44px height as the header buttons next to it. */}
            <VipPreviewButton className="size-11" />
            <Suspense fallback={<GuestActions />}>
              <LandingAuthActions />
            </Suspense>
            <LandingMenu />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="dot-grid border-b-2 border-border bg-main-soft">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,10fr)_minmax(0,11fr)]">
            <div className="max-w-[34rem] space-y-9 lg:space-y-7">
              <Badge tone="neutral" className="px-3 py-1 text-sm">
                <Sparkles aria-hidden="true" />
                Dành cho sinh viên Việt Nam
              </Badge>
              {/*
               * Each sentence stays on one line; the font size scales with the
               * column width (each line is ~9.2em wide) so it never overflows.
               */}
              <h1 className="text-[length:min(calc((100vw_-_3rem)/9.2),3.6rem)] leading-[1.2] whitespace-nowrap lg:text-[length:min(calc((100vw_-_6rem)*0.476/9.2),3.4rem)]">
                <span className="block">
                  Dạy điều <span className="whitespace-nowrap">bạn giỏi.</span>
                </span>
                <span className="block">
                  Học điều{" "}
                  <span className="whitespace-nowrap">
                    bạn{" "}
                    <span className="relative inline-block">
                      <span className="relative z-10">cần</span>
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-1 -z-0 h-4 bg-pink sm:h-5" />
                    </span>
                    .
                  </span>
                </span>
              </h1>
              <p className="text-base font-medium text-muted-foreground">
                Miceskill là nơi sinh viên trao đổi kỹ năng bằng thời gian thay vì tiền.{" "}
                <strong className="text-foreground">1 giờ dạy = 1 Cheese</strong> để học bất cứ điều gì từ bạn khác.
              </p>
              {/* Plain GET form: opens the marketplace with the results, no account needed. */}
              <form action="/marketplace" method="get" role="search" className="flex gap-2 sm:max-w-lg">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden="true" />
                  <Input
                    type="search"
                    name="q"
                    maxLength={80}
                    placeholder="Bạn muốn học gì?"
                    aria-label="Tìm kỹ năng muốn học"
                    className="pl-10"
                  />
                </div>
                <Button type="submit">Tìm kiếm</Button>
              </form>
              {/* Two equal-width buttons side by side (stacked full width on phones). */}
              <div className="grid gap-3 sm:max-w-lg sm:grid-cols-2">
                <ButtonLink href="/register">
                  Bắt đầu
                  <ArrowRight aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="/marketplace" variant="secondary">
                  Khám phá kỹ năng
                </ButtonLink>
              </div>
              <p className="flex items-start gap-2 text-sm font-medium text-muted-foreground">
                <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>Tặng 2 Cheese khi đăng ký · Không cần thẻ thanh toán</span>
              </p>
            </div>

            {/* Exchange illustration */}
            {/* Phones/tablets: extra room above, since the circle and star poke out of the top. */}
            <div className="relative mx-auto w-full max-w-md max-lg:mt-20" aria-hidden="true">
              <div className="absolute -top-6 -left-4 size-24 rounded-full border-2 border-border bg-pink" />
              <div className="brutal absolute -right-1 -bottom-5 size-20 sm:-right-3 rotate-12 bg-main" />
              {/* Outline in the same pink as the fill: no dark stroke. */}
              <Star className="absolute -top-8 right-10 size-12 fill-main text-main" />

              <div className="relative space-y-5">
                <div className="brutal -rotate-2 bg-surface p-5 shadow-brutal-lg">
                  <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">Minh Anh dạy</p>
                  <p className="mt-1 text-2xl font-black">Canva · 1 giờ</p>
                  <p className="mt-3 inline-flex items-center gap-1 rounded-full border-2 border-border bg-leaf px-3 py-1 text-sm font-black">
                    +1
                    <Cheese className="size-4" aria-label="Cheese" />
                  </p>
                </div>
                <div className="flex justify-center">
                  <span className="brutal flex size-14 items-center justify-center rounded-full bg-main text-2xl font-black">
                    ⇅
                  </span>
                </div>
                <div className="brutal rotate-2 bg-leaf p-5 text-foreground shadow-brutal-lg">
                  <p className="text-xs font-extrabold tracking-widest uppercase opacity-80">Minh Anh học</p>
                  <p className="mt-1 text-2xl font-black">Excel · 1 giờ</p>
                  <p className="mt-3 inline-flex items-center gap-1 rounded-full border-2 border-border bg-surface px-3 py-1 text-sm font-black text-foreground">
                    −1
                    <Cheese className="size-4" aria-label="Cheese" />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* VIP membership (coming soon) — right under the hero */}
        <section id="vip" className="scroll-mt-20 border-b-2 border-border px-4 py-12 sm:px-6 sm:py-16">
          <div className="brutal mx-auto grid max-w-6xl gap-8 bg-surface p-6 shadow-brutal-lg sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-stretch">
            {/* Text column spans the full height of the cards: badges at the top, button at the bottom. */}
            <div className="flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="inline-block rounded-full border-2 border-border bg-surface px-3 py-1 text-xs font-extrabold tracking-widest uppercase">
                    Miceskill VIP
                  </p>
                  <ComingSoonBadge />
                </div>
                <h2 className="text-2xl sm:text-3xl">Gói thành viên cho sinh viên và doanh nghiệp</h2>
              </div>
              <ButtonLink href="/vip" variant="primary" className="self-start">
                <Star aria-hidden="true" />
                Khám phá gói VIP
              </ButtonLink>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2">
              {[
                {
                  label: "Sinh viên",
                  icon: GraduationCap,
                  from: Math.min(...STUDENT_PLANS.filter((p) => p.period === "/tháng").map((p) => p.price)),
                  points: STUDENT_PLANS[0].benefits.slice(0, 3),
                  tone: "bg-main-soft",
                },
                {
                  label: "Doanh nghiệp",
                  icon: BriefcaseBusiness,
                  from: Math.min(...BUSINESS_PLANS.filter((p) => p.price > 0).map((p) => p.price)),
                  points: [{ icon: BadgeCheck, text: "Có gói Basic miễn phí" }, ...BUSINESS_PLANS[1].benefits.slice(0, 2)],
                  tone: "bg-mint-soft",
                },
              ].map((group) => (
                <li key={group.label} className={cn("brutal flex h-full flex-col gap-4 p-5 shadow-brutal-sm", group.tone)}>
                  <div className="flex items-center gap-3">
                    <span className="brutal flex size-10 shrink-0 items-center justify-center bg-surface shadow-brutal-sm">
                      <group.icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-lg">{group.label}</h3>
                      <p className="text-sm font-bold text-muted-foreground">
                        Từ <span className="text-foreground">{formatVnd(group.from)}</span>/tháng
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-2 text-sm font-medium">
                    {group.points.map(({ icon: PointIcon, text }) => (
                      <li key={text} className="flex gap-2">
                        <PointIcon className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        {text}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="cach-hoat-dong" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-10">
            <SectionHeading eyebrow="Cách hoạt động" title="Bốn bước, không cần tiền" />
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <Reveal className="h-full">
                    <div className="brutal h-full space-y-3 bg-surface p-5">
                      <div className="flex items-center justify-between">
                        <span className={cn("brutal flex size-12 items-center justify-center shadow-brutal-sm", step.tone)}>
                          <step.icon className="size-6" aria-hidden="true" />
                        </span>
                        <span className="text-4xl font-black text-foreground/15">0{index + 1}</span>
                      </div>
                      <h3 className="text-xl">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Ad break between two sections; an empty frame until AdSense is switched on. */}
        <DisplayAdCard className="px-4 pb-16 sm:px-6 sm:pb-20" />

        {/* Categories */}
        <section id="danh-muc" className="scroll-mt-20 border-y-2 border-border bg-lavender-soft px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-10">
            <SectionHeading
              eyebrow="Danh mục"
              title="Kỹ năng nào cũng có giá trị"
              text="Từ một môn đại cương đến kỹ năng đi làm — ai cũng có điều để dạy."
            />
            <ul className="flex flex-wrap justify-center gap-3">
              {CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/marketplace?category=${category.slug}`}
                    className={cn("brutal brutal-press flex items-center gap-2.5 px-5 py-3 font-extrabold", category.tone)}
                  >
                    <category.icon className="size-5" aria-hidden="true" />
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Sample listings */}
        <section className="px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-10">
            <SectionHeading
              eyebrow="Ví dụ minh họa"
              title="Một bài đăng kỹ năng trông như thế nào?"
              text="Các thẻ dưới đây là dữ liệu mẫu để minh họa giao diện, không phải thành viên thật."
            />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SAMPLE_LISTINGS.map((listing) => (
                <li key={listing.id}>
                  <Reveal className="h-full">
                    <ListingCard listing={listing} href={null} sample />
                  </Reveal>
                </li>
              ))}
            </ul>
            <div className="text-center">
              <ButtonLink
                href="/marketplace"
                variant="secondary"
                size="lg"
                className="h-auto min-h-12 max-w-full py-3 text-center whitespace-normal text-balance"
              >
                Xem các kỹ năng đang được đăng thật
                <ArrowRight aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* Portfolio + internships (Phase 2 preview) */}
        <section className="border-y-2 border-border bg-blue px-4 py-16 text-white sm:px-6 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
            <div className="space-y-5">
              <p className="inline-block rounded-full border-2 border-border bg-main px-3 py-1 text-xs font-extrabold tracking-widest text-foreground uppercase">
                Mới
              </p>
              <h2 className="text-3xl sm:text-4xl">Từ buổi dạy đến hồ sơ năng lực và dự án thực chiến</h2>
              <p className="text-base font-medium opacity-90">
                Số giờ dạy, đánh giá và buổi học hoàn thành của bạn trở thành hồ sơ năng lực có bằng chứng — và là
                tấm vé đến các dự án ngắn hạn có trả thù lao từ doanh nghiệp đã được xác minh.
              </p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href="/internships" variant="primary">
                  <BriefcaseBusiness aria-hidden="true" />
                  Xem dự án đang tuyển
                </ButtonLink>
                <ButtonLink href="/register?type=business" variant="secondary">
                  Tôi là doanh nghiệp
                </ButtonLink>
              </div>
              <p className="text-sm font-bold opacity-90">Các thẻ bên cạnh là ví dụ minh họa, không phải dự án thật.</p>
            </div>
            <ul className="space-y-4">
              {SAMPLE_PROJECTS.map((project) => (
                <li key={project.title} className="brutal flex flex-wrap items-center justify-between gap-3 bg-surface p-4 text-foreground">
                  <div className="min-w-0">
                    <p className="font-extrabold">{project.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {project.skill} · {project.duration}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="muted">Dữ liệu mẫu</Badge>
                    <span className="rounded-full border-2 border-border bg-mint px-3 py-1 text-sm font-black">{project.pay}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Trust */}
        <section id="an-toan" className="scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-10">
            <SectionHeading eyebrow="An toàn & tin cậy" title="Trao đổi với người lạ, nhưng không phải liều" />
            <ul className="grid gap-5 md:grid-cols-3">
              {TRUST.map((item) => (
                <li key={item.title}>
                  <Reveal className="h-full">
                    <div className="brutal h-full space-y-3 bg-mint-soft p-6">
                      <span className="brutal flex size-12 items-center justify-center bg-surface shadow-brutal-sm">
                        <item.icon className="size-6" aria-hidden="true" />
                      </span>
                      <h3 className="text-xl">{item.title}</h3>
                      <p className="text-sm">{item.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <DisplayAdCard className="px-4 pb-16 sm:px-6 sm:pb-20" />

        {/* FAQ */}
        <section id="hoi-dap" className="scroll-mt-20 border-t-2 border-border bg-muted px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl space-y-10">
            <SectionHeading eyebrow="Hỏi đáp" title="Câu hỏi thường gặp" />
            <div className="space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="brutal group bg-surface shadow-brutal-sm open:shadow-brutal">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-extrabold [&::-webkit-details-marker]:hidden">
                    <span className="text-pretty">{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-border bg-main text-lg leading-none transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t-2 border-border bg-main px-4 py-16 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
            <h2 className="text-4xl sm:text-5xl">Bạn giỏi điều gì? Dạy thử một giờ nhé.</h2>
            <p className="max-w-xl font-semibold">Tạo tài khoản, nhận 2 Cheese và đặt buổi học đầu tiên ngay hôm nay.</p>
            <ButtonLink href="/register" size="lg" variant="secondary">
              Tham gia Miceskill
              <ArrowRight aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-border bg-foreground px-4 py-10 text-background sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm space-y-3">
            <p className="text-xl font-black">Miceskill</p>
            <p className="text-sm opacity-80">
              Kỹ năng của bạn là tiền tệ. Thời gian của bạn tạo ra giá trị. Đóng góp của bạn xây dựng tương lai.
            </p>
          </div>
          <nav aria-label="Liên kết chân trang" className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm font-bold whitespace-nowrap">
            <Link href="/marketplace" className="hover:underline">Khám phá kỹ năng</Link>
            <Link href="/teach" className="hover:underline">Dạy kỹ năng</Link>
            <Link href="/internships" className="hover:underline">Dự án thực chiến</Link>
            <a href="#danh-muc" className="hover:underline">Danh mục</a>
            <a href="#an-toan" className="hover:underline">An toàn</a>
            <Link href="/register" className="hover:underline">Đăng ký</Link>
            <Link href="/login" className="hover:underline">Đăng nhập</Link>
            <a href="#cach-hoat-dong" className="hover:underline">Cách hoạt động</a>
            <a href="#hoi-dap" className="hover:underline">Hỏi đáp</a>
            <Link href="/privacy" className="hover:underline">Quyền riêng tư</Link>
          </nav>
        </div>
        <p className="mx-auto mt-8 max-w-6xl border-t border-background/20 pt-6 text-xs opacity-70">
          Miceskill đang ở giai đoạn thử nghiệm (MVP). Nội dung gắn nhãn “Dữ liệu mẫu” chỉ nhằm minh họa.
        </p>
      </footer>
    </>
  );
}
