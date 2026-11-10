import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="dot-grid flex flex-1 flex-col items-center justify-center gap-6 bg-main-soft px-4 py-20 text-center">
      <p className="brutal bg-main px-6 py-2 text-6xl font-black shadow-brutal-lg">404</p>
      <h1 className="text-3xl">Không tìm thấy trang này</h1>
      <p className="max-w-md text-muted-foreground">
        Trang có thể đã bị xóa, hoặc bạn không có quyền xem nội dung này.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Về trang chủ</ButtonLink>
        <ButtonLink href="/marketplace" variant="secondary">
          Khám phá kỹ năng
        </ButtonLink>
      </div>
    </main>
  );
}
