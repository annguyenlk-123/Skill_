import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarClock, CircleCheck, Clock, ExternalLink, MapPin, MessageSquareText } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getBooking, getBookingReviews, getMyBookingReports } from "@/lib/data/bookings";
import {
  cancelBookingAction,
  confirmCompletionAction,
  declineMutualCancelAction,
  requestMutualCancelAction,
  settleLateCancellationAction,
} from "@/lib/actions/bookings";
import {
  APPEAL_WINDOW_HOURS,
  CANCEL_REASON_LABELS,
  FORMAT_LABELS,
  FREE_CANCEL_HOURS,
  REPORT_REASON_LABELS,
} from "@/lib/constants";
import { getBookingTiming } from "@/lib/booking-state";
import { formatDateTime, formatSessionRange } from "@/lib/format";
import { ActionButtonForm } from "@/components/forms/action-form";
import { DisputeForm, MeetingLinkForm, RespondForm, ReviewForm } from "@/components/forms/booking-forms";
import { Avatar, Stars } from "@/components/ui/display";
import { Badge, BookingStatusBadge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Alert, PageSkeleton } from "@/components/ui/feedback";
import type { CreditState } from "@/types/domain";

export const metadata: Metadata = { title: "Chi tiết buổi học" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CREDIT_STATE_TEXT: Record<CreditState, string> = {
  reserved: "Đang tạm giữ trong ví người học",
  held: "Đang tạm giữ chờ khiếu nại (hủy sát giờ)",
  refunded: "Đã hoàn cho người học",
  paid_to_teacher: "Đã chuyển cho người dạy",
};

function Person({ label, name }: { label: string; name: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={name} size="sm" />
      <div className="min-w-0">
        <p className="text-xs font-bold text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-extrabold">{name}</p>
      </div>
    </div>
  );
}

async function SessionContent({ params, searchParams }: PageProps<"/sessions/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const user = await requireStudent(`/sessions/${id}`);
  // RLS returns the row only to its two participants (and admins).
  const booking = await getBooking(id);
  if (!booking) notFound();

  const [reviews, reports, query] = await Promise.all([
    getBookingReviews(id),
    getMyBookingReports(id),
    searchParams,
  ]);

  const isTeacher = booking.teacher_id === user.id;
  const isLearner = booking.learner_id === user.id;
  const isParticipant = isTeacher || isLearner;
  const teacherName = booking.teacher?.full_name ?? "Người dạy";
  const learnerName = booking.learner?.full_name ?? "Người học";
  const otherName = isTeacher ? learnerName : teacherName;

  const { hasStarted, isLateForLearner, appealDeadline, appealWindowOver } = getBookingTiming(booking);
  const myConfirmation = isTeacher ? booking.teacher_confirmed_at : booking.learner_confirmed_at;
  const otherConfirmation = isTeacher ? booking.learner_confirmed_at : booking.teacher_confirmed_at;
  const myReview = reviews.find((review) => review.reviewer_id === user.id);
  const openReport = reports.find((report) => report.status === "open");

  const isOnline = booking.listing?.format !== "offline";

  return (
    <div className="space-y-6">
      <Link
        href={isTeacher ? "/sessions?tab=teaching" : "/sessions"}
        className="inline-flex items-center gap-1.5 text-sm font-bold underline underline-offset-4"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Tất cả buổi học
      </Link>

      {query.booked === "1" && booking.status === "pending" ? (
        <Alert tone="success" title="Đã gửi yêu cầu đặt lịch">
          {booking.credits} giờ kỹ năng đang được tạm giữ. Bạn sẽ nhận thông báo khi người dạy phản hồi.
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* ------------------------------------------------ Details */}
        <div className="space-y-6">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-2">
                <BookingStatusBadge status={booking.status} />
                <h1 className="text-2xl sm:text-3xl">{booking.listing?.title ?? "Buổi học"}</h1>
              </div>
              <span className="brutal bg-main px-3 py-1.5 text-sm font-black shadow-brutal-sm">
                {booking.credits} giờ kỹ năng
              </span>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex gap-2.5">
                <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="font-bold text-muted-foreground">Thời gian (giờ Việt Nam)</dt>
                  <dd className="font-extrabold">{formatSessionRange(booking.starts_at, booking.ends_at)}</dd>
                </div>
              </div>
              <div className="flex gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="font-bold text-muted-foreground">Thời lượng</dt>
                  <dd className="font-extrabold">{booking.duration_hours} giờ</dd>
                </div>
              </div>
              <div className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="font-bold text-muted-foreground">Hình thức</dt>
                  <dd className="font-extrabold">
                    {booking.listing ? FORMAT_LABELS[booking.listing.format] : "—"}
                    {booking.listing?.location ? ` · ${booking.listing.location}` : ""}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="font-bold text-muted-foreground">Giờ kỹ năng của buổi học</dt>
                <dd className="font-extrabold">{CREDIT_STATE_TEXT[booking.credit_state]}</dd>
              </div>
            </dl>

            <div className="grid gap-4 border-t-2 border-dashed border-border/30 pt-4 sm:grid-cols-2">
              <Person label="Người dạy" name={teacherName} />
              <Person label="Người học" name={learnerName} />
            </div>

            {booking.learner_note ? (
              <div className="rounded-base border-2 border-border bg-muted p-3.5 text-sm">
                <p className="mb-1 flex items-center gap-1.5 font-bold">
                  <MessageSquareText className="size-4" aria-hidden="true" />
                  Lời nhắn của người học
                </p>
                <p className="whitespace-pre-line">{booking.learner_note}</p>
              </div>
            ) : null}

            {booking.status === "confirmed" && isOnline ? (
              booking.meeting_link ? (
                <a
                  href={booking.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brutal brutal-press inline-flex items-center gap-2 bg-blue px-4 py-2.5 text-sm font-extrabold text-white"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  Vào phòng học trực tuyến
                </a>
              ) : (
                <Alert tone="warning">
                  {isTeacher
                    ? "Bạn chưa thêm đường dẫn phòng học. Hãy bổ sung ở khung bên cạnh."
                    : "Người dạy chưa thêm đường dẫn phòng học."}
                </Alert>
              )
            ) : null}

            {booking.status === "cancelled" && booking.cancel_reason ? (
              <Alert tone="warning" title="Buổi học đã bị hủy">
                {CANCEL_REASON_LABELS[booking.cancel_reason]}
                {booking.cancelled_at ? ` · ${formatDateTime(booking.cancelled_at)}` : ""}
              </Alert>
            ) : null}
          </Card>

          {reviews.length > 0 ? (
            <Card className="space-y-4">
              <CardTitle>Đánh giá của buổi học</CardTitle>
              <ul className="space-y-4">
                {reviews.map((review) => (
                  <li key={review.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold">
                        {review.reviewer_id === booking.teacher_id ? teacherName : learnerName}
                      </span>
                      <Badge tone="muted">{review.is_teacher_review ? "đánh giá người dạy" : "đánh giá người học"}</Badge>
                      <Stars value={review.rating} />
                    </div>
                    {review.comment ? <p className="text-sm leading-relaxed">{review.comment}</p> : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {reports.length > 0 ? (
            <Card tone="muted" className="space-y-3">
              <CardTitle>Khiếu nại bạn đã gửi</CardTitle>
              <ul className="space-y-3">
                {reports.map((report) => (
                  <li key={report.id} className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={report.status === "open" ? "main" : "mint"}>
                        {report.status === "open" ? "Đang chờ xử lý" : "Đã giải quyết"}
                      </Badge>
                      <span className="font-bold">{REPORT_REASON_LABELS[report.reason]}</span>
                    </div>
                    <p className="whitespace-pre-line">{report.details}</p>
                    {report.resolution_note ? (
                      <p className="font-bold">Phản hồi của quản trị viên: {report.resolution_note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        {/* ------------------------------------------------ Actions */}
        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          {!isParticipant ? (
            <Alert tone="info">Bạn đang xem buổi học này với quyền quản trị viên.</Alert>
          ) : null}

          {/* Pending */}
          {booking.status === "pending" && isTeacher ? (
            <Card tone="main-soft" className="space-y-4">
              <CardTitle>Phản hồi yêu cầu</CardTitle>
              {hasStarted ? (
                <Alert tone="warning">Khung giờ đã qua nên chỉ có thể từ chối. Giờ kỹ năng sẽ hoàn lại cho người học.</Alert>
              ) : null}
              <RespondForm bookingId={booking.id} needsLink={isOnline} />
            </Card>
          ) : null}

          {booking.status === "pending" && isLearner ? (
            <Card className="space-y-4">
              <CardTitle>Đang chờ người dạy xác nhận</CardTitle>
              <p className="text-sm">Bạn có thể hủy yêu cầu bất cứ lúc nào trước khi được xác nhận và nhận lại 100% giờ kỹ năng.</p>
              <ActionButtonForm
                action={cancelBookingAction}
                fields={{ id: booking.id }}
                label="Hủy yêu cầu"
                confirm="Hủy yêu cầu đặt lịch này? Giờ kỹ năng sẽ được hoàn lại đầy đủ."
              />
            </Card>
          ) : null}

          {/* Confirmed, before start */}
          {booking.status === "confirmed" && isParticipant && !hasStarted ? (
            <>
              {isTeacher && isOnline ? (
                <Card className="space-y-4">
                  <CardTitle>Phòng học</CardTitle>
                  <MeetingLinkForm bookingId={booking.id} current={booking.meeting_link} />
                </Card>
              ) : null}

              <Card className="space-y-4">
                <CardTitle>Cần thay đổi kế hoạch?</CardTitle>

                {booking.mutual_cancel_requested_by === null ? (
                  <div className="space-y-2">
                    <p className="text-sm">
                      <strong>Cùng hủy:</strong> nếu {otherName} đồng ý, buổi học được hủy và hoàn 100% cho người học.
                    </p>
                    <ActionButtonForm
                      action={requestMutualCancelAction}
                      fields={{ id: booking.id }}
                      label="Đề nghị cùng hủy"
                    />
                  </div>
                ) : booking.mutual_cancel_requested_by === user.id ? (
                  <div className="space-y-2">
                    <Alert tone="info">Bạn đã đề nghị cùng hủy. Đang chờ {otherName} đồng ý.</Alert>
                    <ActionButtonForm
                      action={declineMutualCancelAction}
                      fields={{ id: booking.id }}
                      label="Rút lại đề nghị"
                      variant="ghost"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Alert tone="warning" title={`${otherName} đề nghị cùng hủy buổi học`}>
                      Nếu bạn đồng ý, giờ kỹ năng được hoàn 100% cho người học.
                    </Alert>
                    <div className="flex flex-wrap gap-2">
                      <ActionButtonForm
                        action={requestMutualCancelAction}
                        fields={{ id: booking.id }}
                        label="Đồng ý hủy"
                        variant="mint"
                      />
                      <ActionButtonForm
                        action={declineMutualCancelAction}
                        fields={{ id: booking.id }}
                        label="Không đồng ý"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t-2 border-dashed border-border/30 pt-4">
                  {isTeacher ? (
                    <p className="text-sm">
                      <strong>Tự hủy:</strong> giờ kỹ năng được hoàn 100% cho người học.
                    </p>
                  ) : isLateForLearner ? (
                    <Alert tone="warning" title={`Còn dưới ${FREE_CANCEL_HOURS} tiếng trước giờ học`}>
                      Nếu tự hủy lúc này, giờ kỹ năng <strong>không được hoàn tự động</strong>. Bạn có thể gửi khiếu nại
                      trong {APPEAL_WINDOW_HOURS} giờ, hoặc đề nghị cùng hủy ở trên.
                    </Alert>
                  ) : (
                    <p className="text-sm">
                      <strong>Tự hủy:</strong> còn hơn {FREE_CANCEL_HOURS} tiếng trước giờ học nên bạn được hoàn 100%.
                    </p>
                  )}
                  <ActionButtonForm
                    action={cancelBookingAction}
                    fields={{ id: booking.id }}
                    label="Hủy buổi học"
                    variant="danger"
                    confirm={
                      isLearner && isLateForLearner
                        ? "Hủy sát giờ: giờ kỹ năng sẽ KHÔNG được hoàn tự động. Bạn chắc chắn muốn hủy?"
                        : "Bạn chắc chắn muốn hủy buổi học này?"
                    }
                  />
                </div>
              </Card>
            </>
          ) : null}

          {/* Confirmed, after start */}
          {booking.status === "confirmed" && isParticipant && hasStarted ? (
            <>
              <Card tone="mint-soft" className="space-y-4">
                <CardTitle>Xác nhận hoàn thành</CardTitle>
                <ul className="space-y-1.5 text-sm font-bold">
                  <li className="flex items-center gap-2">
                    <CircleCheck className={myConfirmation ? "size-4" : "size-4 opacity-25"} aria-hidden="true" />
                    Bạn: {myConfirmation ? "đã xác nhận" : "chưa xác nhận"}
                  </li>
                  <li className="flex items-center gap-2">
                    <CircleCheck className={otherConfirmation ? "size-4" : "size-4 opacity-25"} aria-hidden="true" />
                    {otherName}: {otherConfirmation ? "đã xác nhận" : "chưa xác nhận"}
                  </li>
                </ul>
                {myConfirmation ? (
                  <p className="text-sm">Đang chờ {otherName} xác nhận để chuyển giờ kỹ năng cho người dạy.</p>
                ) : (
                  <>
                    <p className="text-sm">
                      Khi cả hai xác nhận, {booking.credits} giờ kỹ năng sẽ được chuyển cho người dạy và không thể hoàn tác.
                    </p>
                    <ActionButtonForm
                      action={confirmCompletionAction}
                      fields={{ id: booking.id }}
                      label="Buổi học đã hoàn thành"
                      variant="mint"
                      size="md"
                      icon={<CircleCheck aria-hidden="true" />}
                    />
                  </>
                )}
              </Card>

              <details className="brutal bg-surface p-4">
                <summary className="cursor-pointer text-sm font-bold">Buổi học có vấn đề? Gửi khiếu nại</summary>
                <div className="space-y-3 pt-4">
                  <p className="text-sm text-muted-foreground">
                    Giờ kỹ năng sẽ được tạm giữ cho đến khi quản trị viên giải quyết.
                  </p>
                  <DisputeForm bookingId={booking.id} />
                </div>
              </details>
            </>
          ) : null}

          {/* Completed */}
          {booking.status === "completed" && isParticipant ? (
            <Card tone="main-soft" className="space-y-4">
              <CardTitle>Đánh giá {otherName}</CardTitle>
              {myReview ? (
                <Alert tone="success">Bạn đã đánh giá buổi học này. Cảm ơn bạn!</Alert>
              ) : (
                <ReviewForm bookingId={booking.id} revieweeName={otherName} />
              )}
            </Card>
          ) : null}

          {/* Disputed */}
          {booking.status === "disputed" ? (
            <Alert tone="warning" title="Buổi học đang có khiếu nại">
              Giờ kỹ năng đang được tạm giữ. Quản trị viên sẽ xem xét và quyết định hoàn cho người học hoặc chuyển cho
              người dạy.
            </Alert>
          ) : null}

          {/* Late cancellation hold */}
          {booking.status === "cancelled" && booking.credit_state === "held" && isLearner ? (
            <Card className="space-y-4">
              <CardTitle>Khiếu nại hủy sát giờ</CardTitle>
              {openReport ? (
                <Alert tone="info">Khiếu nại của bạn đang chờ quản trị viên xử lý.</Alert>
              ) : (
                <>
                  <p className="text-sm">
                    Vì hủy khi còn dưới {FREE_CANCEL_HOURS} tiếng, {booking.credits} giờ kỹ năng chưa được hoàn. Nếu có lý
                    do chính đáng, hãy gửi khiếu nại
                    {appealDeadline ? ` trước ${formatDateTime(appealDeadline)}` : ""}. Sau thời
                    hạn này người dạy có thể nhận số giờ đó.
                  </p>
                  <DisputeForm bookingId={booking.id} appeal />
                </>
              )}
            </Card>
          ) : null}

          {booking.status === "cancelled" && booking.credit_state === "held" && isTeacher ? (
            <Card className="space-y-4">
              <CardTitle>Giờ kỹ năng đang tạm giữ</CardTitle>
              <p className="text-sm">
                Người học hủy sát giờ nên {booking.credits} giờ kỹ năng đang được tạm giữ. Nếu sau {APPEAL_WINDOW_HOURS}{" "}
                giờ không có khiếu nại, bạn có thể nhận số giờ này.
              </p>
              {appealWindowOver ? (
                <ActionButtonForm
                  action={settleLateCancellationAction}
                  fields={{ id: booking.id }}
                  label="Nhận giờ kỹ năng bù"
                  variant="mint"
                />
              ) : appealDeadline ? (
                <Alert tone="info">Có thể nhận từ {formatDateTime(appealDeadline)}.</Alert>
              ) : null}
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export default function SessionPage(props: PageProps<"/sessions/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SessionContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
