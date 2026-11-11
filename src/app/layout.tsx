import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Skill-Barter — Đổi kỹ năng, không tốn tiền",
    template: "%s | Skill-Barter",
  },
  description:
    "Nền tảng trao đổi kỹ năng dành cho sinh viên Việt Nam. Dạy điều bạn giỏi để nhận giờ kỹ năng, dùng giờ kỹ năng để học điều bạn muốn.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
