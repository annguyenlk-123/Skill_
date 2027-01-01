import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { ADSENSE_CLIENT_ID } from "@/lib/ads";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Miceskill — Đổi kỹ năng, không mất phí",
    template: "%s | Miceskill",
  },
  description:
    "Nền tảng trao đổi kỹ năng dành cho sinh viên Việt Nam. Dạy điều bạn giỏi để nhận Cheese, dùng Cheese để học điều bạn muốn.",
  // Lets AdSense verify site ownership without loading any ad code.
  other: ADSENSE_CLIENT_ID ? { "google-adsense-account": ADSENSE_CLIENT_ID } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
