"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl space-y-5 py-10">
      <h1 className="text-3xl">Không tải được dữ liệu</h1>
      <Alert tone="error" title="Đã có lỗi xảy ra">
        Có thể kết nối tới máy chủ dữ liệu đang gặp sự cố, hoặc cơ sở dữ liệu chưa được cài đặt đầy đủ (chưa chạy
        migration). Vui lòng thử lại.
        {error.digest ? <span className="mt-1 block text-xs opacity-70">Mã lỗi: {error.digest}</span> : null}
      </Alert>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>Thử lại</Button>
        <ButtonLink href="/" variant="secondary">
          Về trang chủ
        </ButtonLink>
      </div>
    </div>
  );
}
