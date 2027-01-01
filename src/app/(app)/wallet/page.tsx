import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDownLeft, ArrowUpRight, Cheese, Lock, ReceiptText } from "lucide-react";
import { getStudentViewer } from "@/lib/auth";
import { getCreditAccount, getCreditTransactions } from "@/lib/data/wallet";
import { TX_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime, formatSigned } from "@/lib/format";
import { GuestNotice } from "@/components/layout/guest";
import { PageHeader, StatCard } from "@/components/ui/display";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";
import type { CreditTxType } from "@/types/domain";

export const metadata: Metadata = { title: "Ví Cheese" };

const TX_TONES: Record<CreditTxType, BadgeTone> = {
  signup_bonus: "main",
  booking_reserve: "lavender",
  booking_refund: "blue",
  learning_expense: "pink",
  teaching_reward: "mint",
  cancellation_fee: "danger",
  cancellation_compensation: "mint",
  admin_adjustment: "neutral",
};

async function WalletContent() {
  const user = await getStudentViewer();
  const [account, transactions] = user
    ? await Promise.all([getCreditAccount(user.id), getCreditTransactions(user.id)])
    : [null, []];
  const available = account?.available ?? 0;
  const reserved = account?.reserved ?? 0;

  return (
    <div className="space-y-8">
      {user ? null : <GuestNotice next="/wallet" />}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="brutal dot-grid relative overflow-hidden bg-main p-6 shadow-brutal-lg sm:p-8">
          <div aria-hidden="true" className="absolute -top-6 -right-6 size-28 rounded-full border-2 border-border bg-pink" />
          <div aria-hidden="true" className="brutal absolute right-16 bottom-6 size-12 rotate-12 bg-lavender" />
          <p className="relative text-xs font-extrabold tracking-widest uppercase">Số dư khả dụng</p>
          <p className="relative mt-3 flex items-baseline gap-3">
            <span className="text-7xl font-black tabular-nums">{available}</span>
            <span className="text-xl font-extrabold">Cheese</span>
          </p>
          <p className="relative mt-4 max-w-xs text-sm font-bold">1 giờ dạy hoàn thành = 1 Cheese. 1 giờ học = 1 Cheese.</p>
          <div className="relative mt-6 flex flex-wrap gap-2">
            <ButtonLink href="/marketplace" variant="secondary" size="sm">
              Dùng để học
            </ButtonLink>
            <ButtonLink href="/teach" variant="secondary" size="sm">
              Dạy để nhận thêm
            </ButtonLink>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Đang tạm giữ"
            value={reserved}
            hint="Cho các buổi học chưa hoàn thành"
            icon={<Lock />}
            tone="bg-lavender-soft"
          />
          <StatCard
            label="Tổng đã nhận"
            value={account?.total_earned ?? 0}
            hint="Từ các buổi dạy"
            icon={<ArrowDownLeft />}
            tone="bg-mint-soft"
          />
          <StatCard
            label="Tổng đã chi"
            value={account?.total_spent ?? 0}
            hint="Cho các buổi học"
            icon={<ArrowUpRight />}
            tone="bg-pink-soft"
          />
        </div>
      </div>

      <Card className="space-y-5">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <ReceiptText className="size-5" aria-hidden="true" />
            Lịch sử giao dịch
          </CardTitle>
          <CardDescription>
            Mọi thay đổi số dư đều được ghi lại tại đây. Số dư chỉ thay đổi qua các giao dịch do hệ thống thực hiện.
          </CardDescription>
        </div>

        {transactions.length === 0 ? (
          <EmptyState icon={<Cheese />} title="Chưa có giao dịch nào" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-border text-xs tracking-wide uppercase">
                  <th scope="col" className="py-2 pr-3 font-extrabold">Thời gian</th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">Loại</th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">Mô tả</th>
                  <th scope="col" className="py-2 pr-3 text-right font-extrabold">Khả dụng</th>
                  <th scope="col" className="py-2 pr-3 text-right font-extrabold">Tạm giữ</th>
                  <th scope="col" className="py-2 text-right font-extrabold">Số dư sau</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-border/20 align-top last:border-0">
                    <td className="py-3 pr-3 whitespace-nowrap text-muted-foreground">{formatDateTime(tx.created_at)}</td>
                    <td className="py-3 pr-3">
                      <Badge tone={TX_TONES[tx.type]}>{TX_TYPE_LABELS[tx.type]}</Badge>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium">{tx.description}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Mã: <span className="font-mono">{tx.id.slice(0, 8)}</span>
                        {tx.booking_id ? (
                          <>
                            {" · "}
                            <Link href={`/sessions/${tx.booking_id}`} className="font-bold underline underline-offset-2">
                              Xem buổi học
                            </Link>
                          </>
                        ) : null}
                      </p>
                    </td>
                    <td
                      className={cn(
                        "py-3 pr-3 text-right font-black tabular-nums",
                        tx.amount > 0 && "text-[#0a7a45]",
                        tx.amount < 0 && "text-[#b42318]",
                      )}
                    >
                      {tx.amount === 0 ? "—" : formatSigned(tx.amount)}
                    </td>
                    <td className="py-3 pr-3 text-right font-bold tabular-nums text-muted-foreground">
                      {tx.reserved_delta === 0 ? "—" : formatSigned(tx.reserved_delta)}
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums">{tx.available_after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function WalletPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Ví"
        title="Ví Cheese"
        description="Cheese là đơn vị trao đổi nội bộ của Miceskill, không quy đổi thành tiền."
      />
      <Suspense fallback={<PageSkeleton />}>
        <WalletContent />
      </Suspense>
    </div>
  );
}
