import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import type { Business } from "@/types/domain";

/** Explains what the business must do before it can publish projects. */
export function VerificationNotice({ business, showAction = true }: { business: Business; showAction?: boolean }) {
  if (business.status === "verified") return null;

  if (business.status === "pending") {
    return (
      <Alert tone="info" title="Hồ sơ đang chờ xác minh">
        Quản trị viên đang kiểm tra thông tin doanh nghiệp. Bạn sẽ nhận thông báo khi có kết quả; trong lúc chờ, bạn
        chưa thể đăng dự án.
      </Alert>
    );
  }

  const rejected = business.status === "rejected";
  return (
    <Alert
      tone={rejected ? "error" : "warning"}
      title={rejected ? "Hồ sơ chưa được duyệt" : "Hoàn thiện hồ sơ để đăng dự án"}
    >
      <div className="space-y-3">
        <p>
          {rejected
            ? (business.review_note ?? "Hãy kiểm tra lại thông tin và gửi lại hồ sơ.")
            : "Điền thông tin doanh nghiệp và gửi xác minh. Chỉ doanh nghiệp đã xác minh mới đăng được dự án."}
        </p>
        {showAction ? (
          <ButtonLink href="/business/profile" size="sm">
            {rejected ? "Sửa và gửi lại hồ sơ" : "Hoàn thiện hồ sơ"}
          </ButtonLink>
        ) : null}
      </div>
    </Alert>
  );
}
