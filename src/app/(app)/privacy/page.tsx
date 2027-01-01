import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/display";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư",
  description: "Miceskill thu thập dữ liệu gì, dùng để làm gì, ai xem được, và cookie quảng cáo của Google.",
};

const LINK = "font-bold underline underline-offset-4";

/** Keep this in step with what the app really stores (see supabase/migrations) and with the ad setup. */
const SECTIONS: { title: string; items: React.ReactNode[] }[] = [
  {
    title: "Dữ liệu chúng tôi lưu",
    items: [
      "Tài khoản: họ tên, email và thông tin đăng nhập. Nếu bạn đăng nhập bằng Google, chúng tôi nhận tên và email từ tài khoản Google đó.",
      "Hồ sơ bạn tự điền: trường, ngành, năm học, giới thiệu, kỹ năng, kinh nghiệm và sản phẩm.",
      "Hoạt động: bài đăng, lịch học, giao dịch Cheese, đánh giá, đơn ứng tuyển, thông báo và báo cáo.",
      "Tài khoản doanh nghiệp: tên công ty, mã số thuế, email và số điện thoại liên hệ.",
    ],
  },
  {
    title: "Dùng để làm gì",
    items: [
      "Vận hành việc đặt lịch, trao đổi Cheese, hồ sơ năng lực và ứng tuyển dự án.",
      "Xử lý khiếu nại, xác minh doanh nghiệp và ngăn hành vi gian lận.",
      "Gửi email xác nhận tài khoản và đặt lại mật khẩu.",
    ],
  },
  {
    title: "Ai xem được",
    items: [
      "Công khai, kể cả với người chưa đăng nhập: họ tên, hồ sơ, hồ sơ năng lực, bài đăng và đánh giá của bạn.",
      "Không công khai: email đăng nhập, số dư và lịch sử Cheese, buổi học, đơn ứng tuyển.",
      "Khi bạn ứng tuyển, doanh nghiệp của dự án xem được nội dung đơn và thông tin liên hệ bạn ghi trong đơn.",
      "Quản trị viên xem được dữ liệu cần thiết để xử lý khiếu nại và vận hành nền tảng.",
      "Dữ liệu được lưu trên Supabase và trang web chạy trên Vercel, là hai nhà cung cấp hạ tầng của chúng tôi.",
    ],
  },
  {
    title: "Cookie và quảng cáo",
    items: [
      "Miceskill dùng cookie cần thiết để giữ bạn ở trạng thái đăng nhập.",
      "Trang web có thể hiển thị quảng cáo của Google AdSense. Các nhà cung cấp bên thứ ba, bao gồm Google, dùng cookie để phân phát quảng cáo dựa trên những lần bạn truy cập trang web này hoặc các trang web khác.",
      "Cookie quảng cáo cho phép Google và các đối tác của Google phân phát quảng cáo cho bạn dựa trên lượt truy cập đó.",
      <>
        Bạn có thể tắt quảng cáo được cá nhân hóa trong{" "}
        <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className={LINK}>
          Cài đặt quảng cáo của Google
        </a>
        , hoặc tắt cookie của các nhà cung cấp khác tại{" "}
        <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" className={LINK}>
          aboutads.info
        </a>
        .
      </>,
      <>
        Xem thêm:{" "}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          Cách Google sử dụng thông tin từ trang web dùng dịch vụ của Google
        </a>
        .
      </>,
    ],
  },
  {
    title: "Quyền của bạn",
    items: [
      "Xem và sửa hồ sơ, bài đăng, kinh nghiệm của mình bất cứ lúc nào sau khi đăng nhập.",
      "Ẩn buổi học khỏi lịch sử và xóa thông báo của mình.",
      "Chặn hoặc xóa cookie trong trình duyệt. Nếu chặn cookie cần thiết, bạn sẽ không đăng nhập được.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Miceskill"
        title="Chính sách quyền riêng tư"
        description="Cập nhật lần cuối: 02/01/2027"
      />
      {SECTIONS.map((section) => (
        <Card key={section.title} className="space-y-3">
          <h2 className="text-xl">{section.title}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
            {section.items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
