# Skill-Barter

Nền tảng trao đổi kỹ năng giữa sinh viên: **1 giờ dạy = 1 giờ kỹ năng (Skill-Credit)**, dùng để học kỹ năng khác từ sinh viên khác.

Tài liệu sản phẩm: [`MASTER PROJECT PROMPT.md`](MASTER%20PROJECT%20PROMPT.md), [`PROJECT CONTEXT.md`](PROJECT%20CONTEXT.md), [`CLAUDE.md`](CLAUDE.md).

## Trạng thái: Phase 1 (Core MVP)

Luồng chính đã được cài đặt: **Đăng ký → Đăng kỹ năng → Mở khung giờ → Đặt lịch → Xác nhận → Hoàn thành → Chuyển giờ kỹ năng → Đánh giá**.

| Khu vực | Route |
|---|---|
| Landing page | `/` |
| Xác thực (email + mật khẩu) | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback` |
| Bảng điều khiển | `/dashboard` |
| Chợ kỹ năng (tìm, lọc, sắp xếp) | `/marketplace`, `/marketplace/[id]` |
| Dạy kỹ năng (bài đăng + khung giờ) | `/teach`, `/teach/new`, `/teach/[id]` |
| Buổi học (đặt, xác nhận, hủy, khiếu nại, đánh giá) | `/sessions`, `/sessions/[id]` |
| Ví giờ kỹ năng + sổ giao dịch | `/wallet` |
| Hồ sơ | `/profile` |
| Quản trị | `/admin` |

**Chưa làm trong Phase 1** (theo kế hoạch): đăng nhập Google, ảnh đại diện / tải file (Supabase Storage), video giới thiệu, hồ sơ năng lực công khai, kỹ năng xác thực, tài khoản doanh nghiệp, dự án thực chiến, AI.

## Công nghệ

- Next.js 16 (App Router, Cache Components, Server Actions, `src/proxy.ts`), React 19, TypeScript strict
- Tailwind CSS 4 + design system Neo-Brutalism (`src/app/globals.css`, `src/components/ui`)
- Supabase: PostgreSQL, Auth, Row Level Security
- Zod (kiểm tra dữ liệu phía server), Lucide, Motion

## Cài đặt trên máy (Windows)

Yêu cầu: Node.js 20.9+ và npm.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Mở <http://localhost:3000>. Khi chưa cấu hình Supabase, landing page vẫn chạy; các trang cần dữ liệu sẽ hiện thông báo "Chưa kết nối Supabase".

## Kết nối Supabase (Cloud)

1. Tạo project tại <https://supabase.com/dashboard>.
2. **Chạy migration.** Mở *SQL Editor* và chạy lần lượt, đúng thứ tự, nội dung của 3 file trong `supabase/migrations/`:
   1. `20261111000100_core_schema.sql` — bảng, ràng buộc, dữ liệu danh mục và trường đại học
   2. `20261111000200_functions.sql` — toàn bộ logic giờ kỹ năng / đặt lịch
   3. `20261111000300_rls.sql` — Row Level Security và phân quyền

   (Nếu dùng Supabase CLI: `supabase link --project-ref <ref>` rồi `supabase db push`.)
3. **Điền biến môi trường** vào `.env.local` (lấy ở *Project Settings → API*):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (hoặc anon key cũ)
   - `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` khi chạy local)
4. **Cấu hình Auth** (*Authentication → URL Configuration*):
   - *Site URL*: `http://localhost:3000` (hoặc domain thật)
   - *Redirect URLs*: thêm `http://localhost:3000/auth/callback` và `https://<domain>/auth/callback`
5. Khởi động lại `npm run dev`.

> Phase 1 **không dùng service-role key**. Mọi thao tác đặc quyền chạy trong hàm PostgreSQL `SECURITY DEFINER`.

### Tạo tài khoản quản trị

Đăng ký một tài khoản bình thường, rồi chạy trong SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'email-cua-ban@example.com');
```

Vai trò không thể tự thay đổi từ ứng dụng (không có quyền ghi cột `role`).

### Thử luồng chính

Cần 2 tài khoản (A dạy, B học). Mẹo khi thử nghiệm: tắt *Confirm email* trong *Authentication → Sign In / Providers → Email* để đăng nhập ngay sau khi đăng ký.

1. A: `/teach/new` → đăng kỹ năng → mở một khung giờ.
2. B: `/marketplace` → chọn kỹ năng → đặt lịch (giờ kỹ năng bị tạm giữ).
3. A: `/sessions?tab=teaching` → nhận lời.
4. Sau giờ bắt đầu: cả A và B bấm "Buổi học đã hoàn thành" → giờ kỹ năng chuyển cho A.
5. Cả hai để lại đánh giá. Kiểm tra `/wallet` của mỗi người.

## Quy tắc giờ kỹ năng (Phase 1)

- Tài khoản mới: tặng **2 giờ kỹ năng**, đúng một lần (trigger trên `auth.users` + unique index).
- Buổi học chỉ dài **1, 2 hoặc 3 giờ**; giờ kỹ năng luôn là số nguyên.
- Đặt lịch: giờ kỹ năng chuyển từ *khả dụng* sang *tạm giữ*. Chỉ khi **cả hai** xác nhận hoàn thành mới chuyển cho người dạy.
- Hủy:
  | Tình huống | Kết quả |
  |---|---|
  | Người dạy từ chối yêu cầu | Hoàn 100% |
  | Người dạy hủy (bất cứ lúc nào trước giờ học) | Hoàn 100% |
  | Người học hủy trước giờ học ≥ 12 tiếng | Hoàn 100% |
  | Hai bên cùng đồng ý hủy | Hoàn 100% |
  | Người học hủy khi còn < 12 tiếng | **Không hoàn tự động**; người học được khiếu nại |
- Chống trùng lặp: mỗi cặp *(người dùng, loại giao dịch, buổi học)* chỉ tồn tại một lần trong sổ (unique index), nên không thể hoàn hai lần hay thưởng hai lần.

### Các giả định cần bạn xác nhận

Những điểm tài liệu chưa quy định, đã chọn mặc định hợp lý (đổi trong `20261111000200_functions.sql`):

1. **Yêu cầu chưa được người dạy xác nhận** thì người học hủy lúc nào cũng được hoàn 100% (quy tắc 12 tiếng chỉ áp dụng cho buổi đã xác nhận).
2. **Hủy sát giờ:** giờ kỹ năng được *tạm giữ*. Người học có **72 giờ** để khiếu nại; quản trị viên quyết định hoàn hoặc chuyển cho người dạy. Hết 72 giờ mà không có khiếu nại, người dạy tự bấm nhận.
3. **Xác nhận hoàn thành** được phép từ thời điểm buổi học *bắt đầu*.
4. **Bài đăng hiển thị ngay** khi người dạy bấm đăng; quản trị viên gỡ sau nếu vi phạm (hậu kiểm).
5. Một người không thể tự đặt lịch của mình, và không thể có hai buổi trùng giờ.

## Bảo mật

- RLS bật trên mọi bảng; quyền được cấp tường minh (không dựa vào quyền mặc định).
- `bookings`, `credit_accounts`, `credit_transactions`, `reviews` **chỉ đọc** với client. Mọi thay đổi đi qua hàm RPC kiểm tra `auth.uid()`.
- Client chỉ được sửa một số cột của hồ sơ; không có quyền ghi `role`, `is_suspended`, số dư.
- Quyền quản trị được kiểm tra trong database (`private.require_admin()`), không chỉ ẩn giao diện.
- `src/proxy.ts` chỉ làm mới phiên và chuyển hướng "lạc quan"; kiểm tra thật nằm ở `src/lib/auth.ts`, Server Action và RLS.

## Kiểm tra

```powershell
npm run typecheck   # next typegen + tsc
npm run lint
npm run test:db     # chạy migration + 29 kiểm thử luồng giờ kỹ năng / RLS trên PGlite
npm run build
```

`npm run test:db` chạy SQL thật trong PGlite (PostgreSQL biên dịch sang WASM) với schema `auth` giả lập. Nó xác nhận migration chạy được và các quy tắc giờ kỹ năng đúng, nhưng **không thay thế** việc thử trên project Supabase thật.

## Triển khai lên Vercel

1. Đẩy mã nguồn lên GitHub, import vào Vercel.
2. Khai báo 3 biến môi trường như `.env.example` (với `NEXT_PUBLIC_SITE_URL` là domain thật). Biến `NEXT_PUBLIC_*` được nhúng lúc build, nên phải có **trước khi build**.
3. Thêm `https://<domain>/auth/callback` vào Redirect URLs của Supabase.

## Cấu trúc thư mục

```
supabase/migrations/     SQL: schema, hàm nghiệp vụ, RLS
scripts/test-db.mjs      Kiểm thử database trên PGlite
src/app/                 Routes (App Router)
  (auth)/                Đăng nhập, đăng ký, quên mật khẩu
  (app)/                 Khu vực ứng dụng (sidebar / tab bar)
src/components/ui/       Design system Neo-Brutalism
src/components/forms/    Form phía client
src/lib/actions/         Server Actions (kiểm tra dữ liệu + gọi RPC)
src/lib/data/            Truy vấn dữ liệu (server-only)
src/lib/auth.ts          Lấy người dùng hiện tại, requireUser / requireAdmin
src/types/domain.ts      Kiểu dữ liệu
```

## Phase 2: Doanh nghiệp, Hồ sơ năng lực, Dự án thực chiến

### Tính năng

| Khu vực | Đường dẫn | Ai dùng |
| --- | --- | --- |
| Đăng ký doanh nghiệp | `/register?type=business`, `/business/register` | Doanh nghiệp |
| Bảng điều khiển, hồ sơ công ty | `/business`, `/business/profile` | Doanh nghiệp |
| Đăng và quản lý dự án, duyệt ứng viên | `/business/projects`, `/business/projects/[id]` | Doanh nghiệp đã xác minh |
| Tìm sinh viên | `/business/students` | Doanh nghiệp |
| Dự án thực chiến | `/internships`, `/internships/[id]` | Công khai (ứng tuyển cần tài khoản sinh viên) |
| Đơn ứng tuyển | `/internships/applications` | Sinh viên |
| Hồ sơ năng lực | `/portfolio/[userId]` (công khai), `/portfolio/edit` | Sinh viên |
| Quản trị | `/admin?tab=businesses`, `?tab=projects`, `?tab=reports` | Admin |

### Database

Chạy thêm migration `supabase/migrations/20261114000100_phase2_business_projects_portfolio.sql`
(sau các migration trước đó, đúng thứ tự tên file). Migration chỉ thêm mới: 4 bảng
(`businesses`, `projects`, `project_applications`, `portfolio_items`), 1 cột trong `reports`,
các hàm và chính sách RLS. Không có biến môi trường mới.

### Quy tắc Phase 2

- **Tài khoản doanh nghiệp đứng ngoài nền kinh tế giờ kỹ năng:** không được tặng giờ, không đăng
  kỹ năng, không đặt buổi học.
- **Vai trò:** người dùng chỉ tự chọn được "sinh viên" hoặc "doanh nghiệp" lúc đăng ký; không thể
  tự thành admin. Tài khoản sinh viên mới (ví dụ đăng nhập bằng Google) có thể chuyển sang doanh
  nghiệp một lần tại `/business/register` khi chưa có hoạt động nào.
- **Xác minh:** doanh nghiệp gửi tên, mã số thuế, email liên hệ; admin duyệt. Chỉ doanh nghiệp đã
  xác minh mới đăng/mở tuyển dự án. Đổi tên hoặc mã số thuế phải xác minh lại. Bị thu hồi xác
  minh thì các dự án đang tuyển tự đóng.
- **Dự án:** hiện ngay sau khi đăng; admin có thể gỡ. Mỗi sinh viên một đơn cho mỗi dự án; số
  người được nhận không vượt số vị trí (kiểm tra trong database).
- **Thông tin liên hệ:** mã số thuế, email, điện thoại của doanh nghiệp không công khai. Sinh viên
  chỉ thấy liên hệ của doanh nghiệp sau khi được nhận. Liên hệ sinh viên điền trong đơn chỉ doanh
  nghiệp của dự án đó thấy.
- **Thanh toán:** hai bên tự thanh toán ngoài nền tảng. Không có cổng thanh toán.
- **Hồ sơ năng lực:** số giờ dạy/học, đánh giá và dự án hoàn thành do database tổng hợp từ dữ liệu
  thật, sinh viên không sửa được. Kỹ năng "Đã xác thực" khi có ≥ 3 buổi dạy hoàn thành, ≥ 2 đánh
  giá và điểm trung bình ≥ 4,0 trong danh mục đó. Mục tự khai được gắn nhãn "Tự khai".
- **Gợi ý dự án:** so khớp kỹ năng trong hồ sơ với kỹ năng dự án yêu cầu (`src/lib/matching.ts`),
  không dùng AI.

### Bật đăng nhập bằng Google

Nút "Tiếp tục với Google" chỉ hoạt động sau khi bật nhà cung cấp Google trong Supabase:

1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID
   (loại Web application).
2. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Supabase Dashboard → Authentication → Providers → Google: bật, dán Client ID và Client Secret.
4. Authentication → URL Configuration: Redirect URLs phải có `<địa chỉ web>/auth/callback`
   (ví dụ `http://localhost:3000/auth/callback` và địa chỉ production).

Khi chưa bật, nút Google báo "chưa được bật" và đăng nhập bằng email vẫn hoạt động bình thường.
Client Secret chỉ nằm trong Supabase, không đưa vào mã nguồn hay biến môi trường của ứng dụng.
