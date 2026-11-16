# Hướng dẫn đọc hiểu code Skill-Barter

Tài liệu này giải thích **toàn bộ** dự án theo cách dễ hiểu nhất: dùng công nghệ gì, mỗi thư mục/file làm gì, dữ liệu chạy qua hệ thống ra sao, và vì sao code được viết như vậy. Không cần biết lập trình sâu — đọc từ trên xuống là được.

> Mẹo: mở file này trong VS Code, bấm `Ctrl + Shift + V` để xem dạng đẹp. Các tên file trong tài liệu đều có thật trong dự án, bạn có thể mở song song để đối chiếu.

---

## Mục lục

1. [Bức tranh tổng thể (giải thích bằng ví dụ nhà hàng)](#1-bức-tranh-tổng-thể)
2. [Các nền tảng và thư viện](#2-các-nền-tảng-và-thư-viện)
3. [Cấu trúc thư mục](#3-cấu-trúc-thư-mục)
4. [Một thao tác đi qua hệ thống như thế nào (ví dụ: đặt lịch học)](#4-một-thao-tác-đi-qua-hệ-thống-như-thế-nào)
5. [Next.js: những khái niệm cần biết](#5-nextjs-những-khái-niệm-cần-biết)
6. [Supabase: database, đăng nhập, phân quyền](#6-supabase-database-đăng-nhập-phân-quyền)
7. [Database: các bảng và hàm](#7-database-các-bảng-và-hàm)
8. [Thư mục `src/lib`: bộ não phía server](#8-thư-mục-srclib-bộ-não-phía-server)
9. [Thư mục `src/components`: các mảnh giao diện](#9-thư-mục-srccomponents-các-mảnh-giao-diện)
10. [Thư mục `src/app`: các trang của web](#10-thư-mục-srcapp-các-trang-của-web)
11. [Giao diện Neo-Brutalism: màu, chữ, viền, bóng](#11-giao-diện-neo-brutalism)
12. [Kiểm thử, chạy thử và đưa lên mạng](#12-kiểm-thử-chạy-thử-và-đưa-lên-mạng)
13. [Lộ trình tự học code này](#13-lộ-trình-tự-học-code-này)
14. [Từ điển thuật ngữ](#14-từ-điển-thuật-ngữ)

---

## 1. Bức tranh tổng thể

Hãy tưởng tượng Skill-Barter là một **nhà hàng**:

| Nhà hàng | Skill-Barter | Công nghệ |
|---|---|---|
| Phòng ăn, thực đơn, bàn ghế | Giao diện web mà người dùng nhìn thấy | **React** + **Tailwind CSS** |
| Bồi bàn nhận order, mang món ra | Server nhận yêu cầu, gọi database, trả trang web | **Next.js** |
| Bếp + kho nguyên liệu + sổ sách | Nơi lưu toàn bộ dữ liệu và xử lý các việc quan trọng (trừ/cộng Cheese) | **Supabase** (PostgreSQL) |
| Bảo vệ kiểm tra thẻ nhân viên | Kiểm tra ai được xem/sửa dữ liệu nào | **RLS** + hàm trong database |
| Tòa nhà mở cửa 24/7 | Máy chủ chạy web trên Internet | **Vercel** |
| Tủ lưu công thức nấu ăn, có ghi lại mọi lần sửa | Nơi lưu code và lịch sử thay đổi | **GitHub** |

Luồng cơ bản:

```
Người dùng (trình duyệt)
      │  bấm nút, điền form
      ▼
Next.js (chạy trên Vercel)  ──►  kiểm tra dữ liệu nhập (Zod)
      │                           kiểm tra đã đăng nhập chưa
      ▼
Supabase (PostgreSQL)       ──►  RLS: người này có quyền không?
      │                           Hàm database: đủ Cheese không? khung giờ trống không?
      ▼
Lưu kết quả  ──►  Next.js vẽ lại trang  ──►  người dùng thấy kết quả
```

**Nguyên tắc quan trọng nhất của dự án:** mọi việc liên quan đến Cheese (tiền) và quyền hạn đều được **database tự kiểm tra**. Giao diện chỉ là lớp vỏ; dù ai đó bỏ qua giao diện và gửi lệnh trực tiếp thì database vẫn chặn.

---

## 2. Các nền tảng và thư viện

### 2.1. Nền tảng (dịch vụ bên ngoài)

| Tên | Là gì | Dùng để làm gì trong dự án |
|---|---|---|
| **Supabase** | Dịch vụ cung cấp database PostgreSQL + hệ thống đăng nhập | Lưu người dùng, kỹ năng, buổi học, ví Cheese, dự án…; đăng nhập email/Google; phân quyền dữ liệu |
| **Vercel** | Dịch vụ "thuê máy chủ" cho web Next.js | Chạy web tại `miceskill.vercel.app` (tên cũ `skillbarter-drab.vercel.app` vẫn chạy); tự build lại mỗi khi nhánh `main` trên GitHub có code mới |
| **GitHub** | Nơi lưu code có lịch sử | Lưu code; nhánh `testing` để làm việc, nhánh `main` để đưa lên mạng |
| **Google Cloud (OAuth)** | Dịch vụ đăng nhập bằng Google | Nút "Tiếp tục với Google" (cấu hình trong Supabase) |

### 2.2. Thư viện chính (`dependencies` trong `package.json`)

Thư viện = code người khác viết sẵn để mình dùng lại, cài bằng lệnh `npm install`.

| Thư viện | Là gì (nói đơn giản) | Ở đâu trong code |
|---|---|---|
| `next` (16) | Khung (framework) để làm web: tạo trang, định tuyến URL, chạy code phía server | Toàn bộ `src/app`, `src/proxy.ts`, `next.config.ts` |
| `react`, `react-dom` (19) | Thư viện vẽ giao diện bằng các "component" (khối giao diện tái sử dụng) | Mọi file `.tsx` |
| `@supabase/supabase-js` | Bộ công cụ để code nói chuyện với Supabase (đọc/ghi dữ liệu, đăng nhập) | Gián tiếp qua `@supabase/ssr` |
| `@supabase/ssr` | Phiên bản Supabase dành cho web chạy trên server, lưu phiên đăng nhập vào **cookie** | `src/lib/supabase/server.ts`, `src/proxy.ts` |
| `zod` (4) | Kiểm tra dữ liệu người dùng nhập (email đúng dạng chưa, tiêu đề đủ dài chưa…) | `src/lib/validation.ts`, `src/lib/validation-phase2.ts` |
| `lucide-react` | Bộ icon (biểu tượng) dạng nét | Hầu hết các trang, ví dụ icon `Cheese` (cục phô mai) cho Cheese |
| `class-variance-authority` (cva) | Tạo các "biến thể" cho component (nút vàng / nút xanh / nút nhỏ / nút to) | `src/components/ui/button.tsx`, `badge.tsx` |
| `clsx` + `tailwind-merge` | Ghép các class CSS lại với nhau và loại bỏ class trùng | Hàm `cn()` trong `src/lib/utils.ts` |
| `server-only` | "Khóa an toàn": file nào có dòng `import "server-only"` sẽ báo lỗi nếu lỡ bị đưa xuống trình duyệt | `src/lib/auth.ts`, `src/lib/data/*`… |

### 2.3. Công cụ phát triển (`devDependencies`)

| Công cụ | Dùng để |
|---|---|
| `typescript` | Ngôn ngữ JavaScript có **kiểu dữ liệu**: bắt lỗi kiểu "gửi chữ vào chỗ cần số" ngay khi viết code |
| `tailwindcss` (4) + `@tailwindcss/turbopack` | Viết giao diện bằng class ngắn, ví dụ `p-4` = đệm 16px, `bg-main` = nền vàng |
| `eslint` + `eslint-config-next` | Soát lỗi và thói quen code xấu |
| `@electric-sql/pglite` | Một PostgreSQL thu nhỏ chạy ngay trên máy để **test database** mà không cần Supabase thật |
| `@types/*` | Khai báo kiểu cho TypeScript |

---

## 3. Cấu trúc thư mục

```
Skill_Barter_Prj/
├── src/                        ← TOÀN BỘ code web
│   ├── app/                    ← Các TRANG (mỗi thư mục = 1 đường dẫn URL)
│   ├── components/             ← Các MẢNH giao diện dùng lại (nút, thẻ, form…)
│   ├── lib/                    ← Logic phía server: đọc dữ liệu, xử lý form, kiểm tra
│   ├── types/domain.ts         ← Định nghĩa "hình dạng" dữ liệu (một Booking có những trường gì…)
│   └── proxy.ts                ← "Người gác cổng": chạy trước mọi trang
├── supabase/migrations/        ← Các file SQL tạo bảng, hàm, quyền trong database
├── scripts/test-db.mjs         ← Bộ test tự động cho database (47 bài test)
├── package.json                ← Danh sách thư viện + lệnh chạy (npm run …)
├── next.config.ts              ← Cấu hình Next.js
├── .env.local                  ← Khóa kết nối Supabase (KHÔNG đưa lên GitHub)
├── .env.example                ← Mẫu của .env.local (không chứa khóa thật)
├── README.md                   ← Hướng dẫn cài đặt, quy tắc Cheese
└── CLAUDE.md, MASTER PROJECT PROMPT.md, PROJECT CONTEXT.md  ← Tài liệu yêu cầu sản phẩm
```

**Cách nghĩ đơn giản:**
- `app/` = **những gì người dùng thấy** (trang).
- `components/` = **những viên gạch** để xây trang.
- `lib/` = **những việc làm sau hậu trường** (lấy dữ liệu, lưu dữ liệu).
- `supabase/migrations/` = **bản thiết kế database**.

---

## 4. Một thao tác đi qua hệ thống như thế nào

Ví dụ: **sinh viên bấm "Đặt lịch" trên một kỹ năng.** Đây là chuỗi file tham gia, theo đúng thứ tự:

### Bước 1 — Trang hiển thị form
`src/app/(app)/marketplace/[id]/page.tsx` lấy thông tin kỹ năng và các khung giờ trống (qua `src/lib/data/listings.ts`), rồi hiển thị component `BookingForm`.

### Bước 2 — Form trên trình duyệt
`src/components/forms/booking-forms.tsx` → `BookingForm`:
- Dòng đầu file có `"use client"` → component này chạy **trên trình duyệt** (vì cần phản hồi khi người dùng chọn khung giờ).
- Dùng hook `useActionForm` (trong `src/components/forms/action-form.tsx`) để gửi form tới server mà không tải lại trang, và giữ nguyên dữ liệu đã nhập nếu có lỗi.

### Bước 3 — Server Action nhận form
`src/lib/actions/bookings.ts` → `createBookingAction`:
```ts
const user = await getCurrentUser();          // 1. Đã đăng nhập chưa?
if (!user) return NOT_SIGNED_IN;

const parsed = bookingSchema.safeParse(...);  // 2. Dữ liệu hợp lệ không? (Zod)
if (!parsed.success) return validationError(parsed.error);

const result = await callRpc("create_booking", { ... }); // 3. Gọi hàm trong database
if (result.failure) return result.failure;

revalidatePath("/", "layout");                // 4. Báo Next.js vẽ lại các trang
redirect(`/sessions/${result.data}?booked=1`);// 5. Chuyển sang trang buổi học
```
- Dòng đầu file có `"use server"` → mọi hàm trong file chạy **trên server**, trình duyệt chỉ "gọi" chúng.

### Bước 4 — Hàm trong database làm việc thật
`supabase/migrations/20261111000200_functions.sql` → `public.create_booking`:
1. Kiểm tra người gọi đã đăng nhập và không bị khóa.
2. Khóa dòng khung giờ (để 2 người không đặt cùng lúc).
3. Kiểm tra: khung giờ còn trống? không tự đặt kỹ năng của mình? không trùng giờ với buổi khác? đủ Cheese?
4. Tạo buổi học + **giữ** số Cheese (chuyển từ "khả dụng" sang "tạm giữ") + ghi vào sổ giao dịch + gửi thông báo cho người dạy.

Tất cả nằm trong **một giao dịch (transaction)**: nếu bất kỳ bước nào lỗi, mọi bước trước đó tự hủy. Không bao giờ có chuyện mất Cheese mà không có buổi học.

### Bước 5 — Lỗi được dịch sang tiếng Việt
Nếu database báo `INSUFFICIENT_CREDITS`, file `src/lib/errors.ts` đổi thành "Bạn không đủ Cheese. Hãy dạy một buổi để nhận thêm." và form hiển thị câu này.

**Mọi tính năng khác (hủy buổi, ứng tuyển dự án, duyệt doanh nghiệp…) đều đi theo đúng khuôn này:**
`Trang` → `Form (client)` → `Server Action (lib/actions)` → `Hàm database (migrations)` → `revalidate` → `Trang cập nhật`.

---

## 5. Next.js: những khái niệm cần biết

### 5.1. Định tuyến bằng thư mục (App Router)
Mỗi thư mục trong `src/app` có file `page.tsx` = một trang:

| File | Đường dẫn |
|---|---|
| `src/app/page.tsx` | `/` (trang chủ) |
| `src/app/(app)/wallet/page.tsx` | `/wallet` |
| `src/app/(app)/marketplace/[id]/page.tsx` | `/marketplace/abc-123` (`[id]` = phần thay đổi) |

- **Thư mục trong ngoặc tròn** như `(app)`, `(auth)` là **nhóm trang**: không xuất hiện trên URL, chỉ để dùng chung một khung giao diện (`layout.tsx`).
  - `(app)` = các trang bên trong, có thanh bên trái và thanh dưới trên điện thoại.
  - `(auth)` = trang đăng nhập/đăng ký, có nửa trái màu vàng.
- `layout.tsx` = khung bao quanh các trang con (header, menu).
- `error.tsx` = trang hiện khi có lỗi.
- `not-found.tsx` = trang 404.
- `route.ts` = một "API" không có giao diện. Ví dụ `src/app/auth/callback/route.ts` nhận người dùng quay về sau khi đăng nhập Google hoặc bấm link trong email.

### 5.2. Server Component và Client Component
- **Mặc định**, component chạy **trên server**: được phép đọc database, an toàn, trình duyệt chỉ nhận HTML kết quả.
- File có dòng `"use client"` ở đầu chạy **trên trình duyệt**: dùng khi cần tương tác (bấm, gõ, trạng thái đang tải…). Ví dụ: các form trong `src/components/forms/`.

### 5.3. Server Actions (`"use server"`)
Hàm chạy trên server nhưng có thể được gọi trực tiếp từ form. Tất cả nằm trong `src/lib/actions/`. Mỗi action luôn:
1. kiểm tra đăng nhập, 2. kiểm tra dữ liệu bằng Zod, 3. gọi Supabase, 4. trả về `ActionState` = `{ ok, message, fieldErrors }` để form hiển thị kết quả.

### 5.4. `Suspense` và "Cache Components"
Dự án bật `cacheComponents` trong `next.config.ts`. Nghĩa là: phần khung trang (tiêu đề, bố cục) được tạo sẵn và hiện **ngay lập tức**, còn phần cần dữ liệu riêng của người dùng thì "chảy" vào sau.

Vì vậy hầu hết các trang có dạng:
```tsx
async function WalletContent() { ...đọc dữ liệu... }       // phần cần dữ liệu

export default function WalletPage() {
  return (
    <PageHeader title="Ví Cheese" />                           // hiện ngay
    <Suspense fallback={<PageSkeleton />}>                    // khung xám trong lúc chờ
      <WalletContent />
    </Suspense>
  );
}
```

### 5.5. `src/proxy.ts` — người gác cổng
Chạy **trước mọi trang**:
- Làm mới phiên đăng nhập (cookie) nếu sắp hết hạn.
- Chưa đăng nhập mà vào `/dashboard`, `/wallet`, `/business`… → chuyển về `/login`.
- Đã đăng nhập mà vào `/login` → chuyển về `/dashboard`.

> Đây chỉ là lớp "tiện lợi". Lớp bảo vệ thật nằm ở `src/lib/auth.ts`, trong từng Server Action, và trong database.

### 5.6. `revalidatePath` và `redirect`
- `revalidatePath("/", "layout")`: báo Next.js "dữ liệu đã đổi, vẽ lại trang". Ví dụ sau khi đặt lịch, số Cheese ở góc trên tự cập nhật.
- `redirect("/...")`: chuyển người dùng sang trang khác.

---

## 6. Supabase: database, đăng nhập, phân quyền

### 6.1. Kết nối
- `.env.local` chứa `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Khóa này **được phép công khai** vì mọi bảng đều có RLS bảo vệ.
- Dự án **không dùng** khóa "service-role" (khóa toàn quyền). Việc đặc quyền được làm trong hàm database có kiểm tra.
- `src/lib/env.ts` đọc 2 biến trên; `src/lib/supabase/server.ts` tạo kết nối gắn với cookie của người đang dùng → mọi truy vấn chạy **với danh tính người đó**, nên RLS luôn được áp dụng.

### 6.2. Đăng nhập
| Cách | Code |
|---|---|
| Email + mật khẩu | `registerAction`, `loginAction` trong `src/lib/actions/auth.ts` |
| Google | `signInWithGoogleAction` → Google → `src/app/auth/callback/route.ts` |
| Quên mật khẩu | `forgotPasswordAction` gửi email → link về `/auth/callback` → `/reset-password` |
| Doanh nghiệp | `registerBusinessAction` (gửi kèm `account_type: "business"`) |

Khi có tài khoản mới, một **trigger** trong database (`private.handle_new_user`) tự động:
- tạo hồ sơ (`profiles`), tạo ví (`credit_accounts`);
- sinh viên: tặng **2 Cheese**; doanh nghiệp: không tặng, tạo hồ sơ công ty nháp.
- Không bao giờ đọc vai trò "admin" từ dữ liệu người dùng gửi lên.

`src/lib/auth.ts` có các hàm kiểm tra dùng trong trang:
- `getCurrentUser()` — lấy người đang đăng nhập (hoặc `null`).
- `requireUser()` — bắt buộc đăng nhập.
- `requireStudent()` — chỉ sinh viên (doanh nghiệp bị chuyển về `/business`).
- `requireBusiness()` — chỉ doanh nghiệp.
- `requireAdmin()` — chỉ admin.

### 6.3. Phân quyền — 3 lớp
1. **RLS (Row Level Security)** — trong `20261111000300_rls.sql` và các migration sau. Mỗi bảng có "chính sách" ai được đọc/ghi dòng nào. Ví dụ: chỉ xem được ví của mình.
2. **Quyền theo cột** — người dùng không có quyền sửa cột `role`, `is_suspended`, số dư, trạng thái buổi học… Có cố cũng nhận lỗi *permission denied*.
3. **Hàm `SECURITY DEFINER`** — các việc quan trọng (đặt lịch, hoàn Cheese, duyệt đơn) chỉ làm được qua hàm database; hàm tự kiểm tra mọi điều kiện rồi mới ghi.

### 6.4. Migrations — bản thiết kế database
Mỗi file trong `supabase/migrations/` là một bước thay đổi database, chạy **theo thứ tự tên file**:

| File | Nội dung |
|---|---|
| `20261111000100_core_schema.sql` | Tạo các bảng Phase 1, danh mục, trường học |
| `20261111000200_functions.sql` | Các hàm: đặt lịch, hủy, hoàn Cheese, đánh giá, khiếu nại, admin… |
| `20261111000300_rls.sql` | Bật RLS + cấp quyền cho từng bảng |
| `20261113000100_clear_history_notifications.sql` | Ẩn lịch sử buổi học, xóa thông báo |
| `20261113000200_stats_views_security_invoker.sql` | Sửa thống kê để khách chưa đăng nhập xem được chợ kỹ năng |
| `20261114000100_phase2_business_projects_portfolio.sql` | Phase 2: doanh nghiệp, dự án, đơn ứng tuyển, hồ sơ năng lực |
| `20261115000200_universities_member_schools.sql` | Danh sách trường thành viên ĐHQG + TP.HCM + VinUni |
| `20261115000300_ftu_hcmc_campus.sql` | Ngoại thương cơ sở II TP.HCM |
| `20261115000400_currency_bart.sql` | Đổi tên đơn vị "giờ kỹ năng" → "Cheese" trong thông báo và sổ giao dịch |

> Migration đã chạy thì **không sửa lại**; muốn thay đổi gì thì viết file migration mới.

---

## 7. Database: các bảng và hàm

### 7.1. Các bảng

| Bảng | Lưu gì |
|---|---|
| `profiles` | Hồ sơ người dùng: tên, trường, ngành, kỹ năng, vai trò (`student`/`business`/`admin`) |
| `universities`, `skill_categories` | Danh sách trường, danh mục kỹ năng |
| `skill_listings` | Bài đăng kỹ năng của người dạy |
| `availability_slots` | Khung giờ dạy (1, 2 hoặc 3 giờ) |
| `bookings` | Buổi học: ai dạy, ai học, giờ nào, trạng thái, Cheese đang ở đâu |
| `credit_accounts` | Ví: số Cheese khả dụng, đang tạm giữ, tổng đã nhận/đã chi |
| `credit_transactions` | **Sổ giao dịch** — mọi lần Cheese thay đổi đều ghi 1 dòng, không bao giờ sửa/xóa |
| `reviews` | Đánh giá sau buổi học |
| `notifications` | Thông báo |
| `reports` | Báo cáo vi phạm, khiếu nại |
| `businesses` | Hồ sơ doanh nghiệp + trạng thái xác minh |
| `projects` | Dự án thực chiến (việc ngắn hạn có thù lao) |
| `project_applications` | Đơn ứng tuyển của sinh viên |
| `portfolio_items` | Kinh nghiệm/sản phẩm sinh viên tự khai |

**View** (bảng "ảo", tính từ bảng thật): `marketplace_listings` (dữ liệu cho chợ kỹ năng), `listing_stats`, `teacher_stats` (điểm, số buổi), `student_directory` (cho doanh nghiệp tìm sinh viên).

### 7.2. Vòng đời một buổi học và Cheese

```
Đặt lịch ──► pending (Cheese: tạm giữ)
   │
   ├─ Người dạy từ chối ──────────────► cancelled (hoàn 100%)
   ▼
confirmed (đã xác nhận)
   │
   ├─ Hủy trước ≥ 12 tiếng / người dạy hủy / hai bên đồng ý ─► cancelled (hoàn 100%)
   ├─ Người học hủy < 12 tiếng ─► cancelled (Cheese bị GIỮ 72 giờ, có thể khiếu nại)
   ├─ Có tranh chấp ─► disputed ─► admin quyết định
   ▼
Hai bên xác nhận hoàn thành ──► completed (Cheese chuyển cho người dạy)
```

Trạng thái của Cheese trong mỗi buổi (`credit_state`): `reserved` (tạm giữ) → `paid_to_teacher` (đã trả người dạy) hoặc `refunded` (đã hoàn) hoặc `held` (giữ vì hủy sát giờ).

### 7.3. Các hàm chính (gọi bằng `supabase.rpc("tên_hàm")`)

| Nhóm | Hàm |
|---|---|
| Buổi học | `create_booking`, `respond_to_booking`, `set_meeting_link`, `cancel_booking`, `request_mutual_cancel`, `decline_mutual_cancel`, `confirm_completion`, `open_dispute`, `settle_late_cancellation`, `submit_review` |
| Lịch sử | `hide_booking_from_history`, `clear_booking_history` |
| Doanh nghiệp | `register_business`, `get_my_business`, `submit_business_profile` |
| Dự án | `apply_to_project`, `respond_to_application`, `withdraw_application`, `complete_application`, `application_business_contact` |
| Hồ sơ năng lực | `portfolio_summary`, `portfolio_skills`, `portfolio_projects` |
| Admin | `admin_resolve_booking`, `admin_adjust_credits`, `admin_moderate_listing`, `admin_set_user_suspended`, `admin_close_report`, `admin_list_businesses`, `admin_review_business`, `admin_moderate_project` |

Hàm phụ trong schema `private` (người dùng không gọi được): `apply_credit` (nơi **duy nhất** thay đổi số dư), `refund_booking`, `pay_teacher`, `notify`, `is_admin`, `require_user`…

### 7.4. Bảo vệ chống gian lận bằng chính database
- **Chỉ 1 lần tặng Cheese chào mừng** cho mỗi người (unique index).
- **Mỗi loại giao dịch chỉ 1 lần cho mỗi buổi học** → không thể nhận thưởng/hoàn tiền 2 lần.
- **Một khung giờ chỉ 1 buổi học đang hoạt động** → không đặt trùng.
- **Một người học không có 2 buổi trùng giờ**; người dạy không mở 2 khung giờ trùng nhau.
- **Số dư không bao giờ âm** (ràng buộc `check`).
- **Số người được nhận vào dự án không vượt số vị trí.**

---

## 8. Thư mục `src/lib`: bộ não phía server

| File | Vai trò |
|---|---|
| `supabase/server.ts` | Tạo kết nối Supabase cho mỗi yêu cầu |
| `env.ts` | Đọc URL và khóa Supabase từ biến môi trường |
| `auth.ts` | `getCurrentUser`, `requireUser`, `requireStudent`, `requireBusiness`, `requireAdmin` |
| `origin.ts` | Tính địa chỉ web hiện tại, tạo link quay về `/auth/callback` (cho email và Google) |
| `validation.ts` | Luật kiểm tra form Phase 1 (đăng ký, kỹ năng, khung giờ, đặt lịch, đánh giá…) bằng Zod |
| `validation-phase2.ts` | Luật kiểm tra form Phase 2 (doanh nghiệp, dự án, ứng tuyển, hồ sơ năng lực) |
| `errors.ts` | Bảng dịch mã lỗi database → câu tiếng Việt (`toUserMessage`, `toAuthMessage`) |
| `constants.ts` | Hằng số và nhãn tiếng Việt: trạng thái buổi học, loại giao dịch, 12 tiếng hủy miễn phí, 72 giờ khiếu nại… |
| `format.ts` | Định dạng ngày giờ Việt Nam, "2 Cheese", "800.000 đ", điểm "4,9" |
| `booking-state.ts` | Tính các mốc thời gian của buổi học (đã bắt đầu chưa? còn dưới 12 tiếng không?) để quyết định **hiện nút nào** |
| `matching.ts` | So khớp kỹ năng của sinh viên với yêu cầu dự án (đơn giản, minh bạch, không dùng AI) |
| `sample-data.ts` | Dữ liệu mẫu hiển thị ở trang chủ (có ghi rõ "Dữ liệu mẫu") |
| `utils.ts` | `cn()` ghép class CSS, `initials()` lấy chữ cái đầu tên, `safeRedirectPath()` chống chuyển hướng tới web lạ |
| `data/*.ts` | **Đọc** dữ liệu: `listings`, `bookings`, `wallet`, `reference`, `admin`, `business`, `projects`, `portfolio` |
| `actions/*.ts` | **Ghi** dữ liệu (Server Actions): `auth`, `profile`, `listings`, `bookings`, `history`, `admin`, `business`, `projects` |

**Quy ước dễ nhớ:** `data/` = hỏi database ("cho tôi xem…"), `actions/` = yêu cầu database làm gì đó ("hãy đặt lịch…").

Và `src/types/domain.ts`: mô tả hình dạng từng loại dữ liệu (ví dụ một `Booking` có `starts_at`, `status`, `credits`…). TypeScript dùng file này để bắt lỗi khi code dùng sai trường.

---

## 9. Thư mục `src/components`: các mảnh giao diện

### `ui/` — viên gạch cơ bản (dùng ở mọi nơi)
| File | Gồm |
|---|---|
| `button.tsx` | `Button`, `ButtonLink` với các biến thể màu (`primary` vàng, `secondary` trắng, `blue`, `danger`…) và cỡ (`sm`, `md`, `lg`, `icon`) |
| `card.tsx` | Khung thẻ có viền đen + bóng |
| `badge.tsx` | Nhãn nhỏ bo tròn + nhãn trạng thái (buổi học, dự án, đơn ứng tuyển…) |
| `form.tsx` | `Input`, `Textarea`, `Select`, `Label`, `Field` (nhãn + ô nhập + lỗi) |
| `feedback.tsx` | `Alert` (thông báo màu), `EmptyState` (khi chưa có dữ liệu), `Skeleton` (khung xám lúc tải), thông báo chưa kết nối Supabase |
| `display.tsx` | `Logo`, `Avatar` (chữ cái đầu tên), `Rating`, `Stars`, `PageHeader`, `StatCard` |
| `share-link.tsx` | Liên kết rút gọn + nút "Sao chép" |
| `reveal.tsx` | Hiệu ứng hiện dần khi cuộn (thuần CSS) |
| `submit-button.tsx` | Nút gửi tự hiện vòng quay khi đang xử lý |

### `forms/` — các form (đều là Client Component)
| File | Form |
|---|---|
| `action-form.tsx` | Nền tảng của mọi form: `useActionForm`, `PendingButton`, `ActionButtonForm` (nút 1 cú bấm như "Hủy", "Xác nhận") |
| `auth-forms.tsx` | Đăng nhập, đăng ký, quên/đặt lại mật khẩu |
| `google-button.tsx` | Nút "Tiếp tục với Google" |
| `profile-fields.tsx`, `profile-form.tsx` | Các ô hồ sơ (dùng chung cho đăng ký và trang hồ sơ); ô chọn trường nhóm theo thành phố |
| `listing-forms.tsx` | Tạo/sửa bài đăng kỹ năng, thêm khung giờ |
| `booking-forms.tsx` | Đặt lịch, chấp nhận/từ chối, link phòng học, đánh giá, khiếu nại, báo cáo |
| `business-forms.tsx` | Đăng ký doanh nghiệp, hồ sơ công ty, tạo/sửa dự án, duyệt ứng viên |
| `project-forms.tsx` | Ứng tuyển, báo cáo dự án, thêm mục hồ sơ năng lực |
| `admin-forms.tsx` | Các form của admin |
| `confirm-button.tsx` | Nút hỏi "Bạn chắc chứ?" trước khi làm |

### `layout/` — khung trang
| File | Vai trò |
|---|---|
| `nav-links.tsx` | Menu thanh bên (máy tính) và thanh dưới (điện thoại); 2 bộ menu: sinh viên và doanh nghiệp |
| `role-nav.tsx` | Chọn bộ menu theo vai trò người đang đăng nhập |
| `user-area.tsx` | Góc người dùng: số dư Cheese, avatar, nút thoát, nút Quản trị |
| `landing-auth-actions.tsx` | Nút "Đăng nhập/Đăng ký" hoặc "Vào tài khoản" ở trang chủ |

### Khác
`listings/listing-card.tsx` (thẻ kỹ năng), `projects/project-card.tsx` (thẻ dự án), `business/verification-notice.tsx` (thông báo trạng thái xác minh doanh nghiệp).

---

## 10. Thư mục `src/app`: các trang của web

| Đường dẫn | Ai dùng | Làm gì |
|---|---|---|
| `/` | Mọi người | Trang giới thiệu |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Khách | Đăng nhập, đăng ký (sinh viên/doanh nghiệp), lấy lại mật khẩu |
| `/dashboard` | Sinh viên | Tổng quan: số Cheese, thống kê, buổi học sắp tới, thông báo |
| `/marketplace`, `/marketplace/[id]` | Mọi người | Chợ kỹ năng: tìm, lọc, xem chi tiết, đặt lịch |
| `/teach`, `/teach/new`, `/teach/[id]` | Sinh viên | Quản lý bài đăng dạy, mở khung giờ, xem yêu cầu |
| `/sessions`, `/sessions/[id]` | Sinh viên | Danh sách và chi tiết buổi học: xác nhận, hủy, hoàn thành, đánh giá, khiếu nại |
| `/wallet` | Sinh viên | Ví Cheese + lịch sử giao dịch |
| `/profile` | Sinh viên | Sửa hồ sơ |
| `/portfolio`, `/portfolio/[userId]`, `/portfolio/edit` | Công khai / chủ hồ sơ | Hồ sơ năng lực có số liệu thật + link chia sẻ |
| `/internships`, `/internships/[id]`, `/internships/applications` | Sinh viên | Dự án thực chiến: xem, ứng tuyển, theo dõi đơn |
| `/business`, `/business/profile`, `/business/projects…`, `/business/students`, `/business/register` | Doanh nghiệp | Bảng điều khiển, hồ sơ công ty, dự án, ứng viên, tìm sinh viên |
| `/admin` | Admin | Khiếu nại, doanh nghiệp, dự án, báo cáo, bài đăng, người dùng, giao dịch |
| `/auth/callback` | Hệ thống | Nhận người dùng quay về sau Google / link email |

Khuôn mẫu chung của **mọi trang**: kiểm tra quyền (`requireStudent`…) → đọc dữ liệu (`lib/data`) → hiển thị bằng component (`components/`), phần cần dữ liệu đặt trong `<Suspense>`.

---

## 11. Giao diện Neo-Brutalism

Phong cách: **viền đen dày 2px, bóng đổ cứng (không mờ), màu tươi, chữ đậm**.

Tất cả màu, bóng, bo góc được khai báo **một chỗ duy nhất** trong `src/app/globals.css` (khối `@theme`):

| Biến | Màu | Dùng cho |
|---|---|---|
| `background` / `surface` | Trắng `#FFFFFF` | Nền trang, nền thẻ |
| `foreground`, `border` | Đen `#111111` | Chữ, viền |
| `muted` | Xám nhạt `#F2F2F2` | Thanh bên, nền phụ |
| `main` | Vàng `#FFD23F` | Màu chủ đạo, nút chính |
| `blue`, `pink`, `lavender`, `mint`, `danger` | Xanh, hồng, tím, xanh lá, đỏ (mỗi màu có bản nhạt `-soft`) | Màu nhấn, trạng thái |

Các class tự định nghĩa:
- `.brutal` = viền đen 2px + bo góc + bóng cứng 4px.
- `.brutal-press` = nhấc lên khi rê chuột, nhấn lún xuống khi bấm.
- `.dot-grid` = nền chấm bi.

Tailwind cho phép viết thẳng trong code: `bg-main` (nền vàng), `p-4` (đệm 16px), `rounded-base` (bo góc 10px), `shadow-brutal-sm` (bóng 2px)… **Không viết mã màu trực tiếp trong component** — luôn dùng các biến trên để đổi màu một chỗ là đổi toàn web.

Font chữ: **Be Vietnam Pro** (hỗ trợ tốt tiếng Việt), khai báo trong `src/app/layout.tsx`.

---

## 12. Kiểm thử, chạy thử và đưa lên mạng

### Các lệnh (`package.json`)
| Lệnh | Làm gì |
|---|---|
| `npm run dev` | Chạy web trên máy tại `http://localhost:3000` (tự cập nhật khi sửa code) |
| `npm run typecheck` | Kiểm tra lỗi kiểu TypeScript |
| `npm run lint` | Soát lỗi code bằng ESLint |
| `npm run test:db` | Chạy **47 bài test database** (PGlite) |
| `npm run build` | Build bản production (giống Vercel làm) |
| `npm run check` | Chạy tất cả các lệnh kiểm tra trên |

### `scripts/test-db.mjs` làm gì?
Dựng một PostgreSQL thu nhỏ ngay trên máy, chạy **toàn bộ migration**, rồi đóng vai từng người dùng để thử:
- đặt lịch, hủy, hoàn tiền đúng luật;
- cố gian lận: tự cộng Cheese, sửa dữ liệu người khác, tự thành admin, đặt trùng giờ…;
- cuối cùng kiểm tra **tổng số dư luôn khớp với sổ giao dịch**.

### Quy trình làm việc
1. Sửa code → xem trên `localhost:3000`.
2. Nếu có thay đổi database → viết file migration mới → chạy test → chạy migration trên Supabase (SQL Editor).
3. `git commit` + `git push` lên nhánh `testing`, rồi đưa sang `main`.
4. Vercel thấy `main` có code mới → tự build và cập nhật web online.

> Lưu ý: web trên máy và web trên Vercel **dùng chung một database Supabase**. Chạy migration là có hiệu lực ngay với cả hai.

---

## 13. Lộ trình tự học code này

Đọc theo thứ tự này, mỗi bước mở file tương ứng:

1. **`src/types/domain.ts`** — hiểu dữ liệu trông như thế nào.
2. **`supabase/migrations/20261111000100_core_schema.sql`** — xem các bảng (đọc phần `create table`).
3. **`src/app/(app)/wallet/page.tsx`** — một trang đơn giản: kiểm tra quyền → đọc dữ liệu → hiển thị.
4. **`src/lib/data/wallet.ts`** — cách đọc dữ liệu từ Supabase.
5. **`src/components/ui/button.tsx`** + **`src/app/globals.css`** — cách giao diện được dựng.
6. **Đi trọn luồng đặt lịch ở [mục 4](#4-một-thao-tác-đi-qua-hệ-thống-như-thế-nào)**: `booking-forms.tsx` → `actions/bookings.ts` → hàm `create_booking` trong `20261111000200_functions.sql`.
7. **`supabase/migrations/20261111000300_rls.sql`** — cách phân quyền.
8. **`scripts/test-db.mjs`** — đọc tên các bài test để hiểu luật của hệ thống.
9. Phase 2: **`20261114000100_phase2_business_projects_portfolio.sql`** + `src/app/(app)/internships`, `business`, `portfolio`.

Mẹo: trong VS Code, giữ `Ctrl` và bấm vào tên hàm để nhảy tới nơi nó được viết.

---

## 14. Từ điển thuật ngữ

| Thuật ngữ | Nghĩa dễ hiểu |
|---|---|
| **Framework** | Bộ khung có sẵn quy tắc để xây ứng dụng (Next.js) |
| **Component** | Một khối giao diện tái sử dụng, như viên gạch Lego (`Button`, `Card`) |
| **Server / Client** | Server = máy chủ (an toàn, có quyền đọc database); Client = trình duyệt của người dùng |
| **Server Action** | Hàm chạy trên server, được form gọi trực tiếp |
| **Route** | Một đường dẫn URL, ví dụ `/wallet` |
| **Layout** | Khung dùng chung cho nhiều trang |
| **Database** | Kho dữ liệu có cấu trúc (bảng, dòng, cột) |
| **SQL** | Ngôn ngữ để làm việc với database |
| **Migration** | File SQL mô tả một bước thay đổi database, chạy theo thứ tự |
| **RLS** | Row Level Security: quy tắc ai được xem/sửa dòng dữ liệu nào |
| **RPC** | Gọi một hàm nằm trong database (`supabase.rpc(...)`) |
| **Trigger** | Đoạn code database tự chạy khi có sự kiện (ví dụ có tài khoản mới) |
| **Transaction** | Một nhóm thao tác "hoặc thành công tất cả, hoặc không gì cả" |
| **View** | Bảng ảo, tính toán từ bảng thật |
| **Enum** | Danh sách giá trị cố định (ví dụ trạng thái: `pending`, `confirmed`…) |
| **Validation** | Kiểm tra dữ liệu nhập có hợp lệ không |
| **OAuth** | Cách đăng nhập bằng tài khoản của bên khác (Google) |
| **Cookie** | Mẩu thông tin trình duyệt lưu, dùng để nhớ bạn đã đăng nhập |
| **Environment variable** (`.env`) | Biến cấu hình bí mật nằm ngoài code (khóa Supabase) |
| **Deploy** | Đưa web lên máy chủ thật để mọi người truy cập |
| **Commit / Push** | Lưu một phiên bản code / đẩy phiên bản đó lên GitHub |
| **Branch** (nhánh) | Một dòng phát triển code riêng (`testing`, `main`) |
| **Lint** | Soát lỗi và phong cách code |
| **TypeScript type** | Mô tả kiểu dữ liệu để máy bắt lỗi sớm |
| **Hook** | Hàm đặc biệt của React để quản lý trạng thái (`useState`, `useActionForm`) |
| **Suspense** | Hiển thị khung chờ trong lúc phần dữ liệu đang tải |
