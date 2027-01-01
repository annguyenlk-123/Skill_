-- 20 SAMPLE skill listings with made-up teachers. Not a migration: run by hand.
-- Every teacher bio says the account is a sample, and the accounts have no password,
-- so nobody can sign in to them. Safe to run again. Undo with sample_listings_remove.sql.
begin;

create temp table sample_rows (
  n int, name text, major text, yr int, slug text, title text, description text,
  outcomes text[], prereq text, method text, lvl text, fmt text, place text
) on commit drop;

insert into sample_rows values
(1,'Lê Hoàng Phúc','Ngôn ngữ Nhật',3,'ngoai-ngu','Tiếng Nhật N5 cho người mới bắt đầu','Học bảng chữ Hiragana, Katakana và những mẫu câu chào hỏi, giới thiệu bản thân qua tình huống hằng ngày.',array['Đọc và viết được Hiragana, Katakana','Tự giới thiệu bản thân bằng tiếng Nhật'],null,'Học qua thẻ từ và luyện nói theo cặp.','beginner','online',null),
(2,'Trần Thảo Vy','Ngôn ngữ Hàn Quốc',2,'ngoai-ngu','Phát âm tiếng Hàn chuẩn từ bảng chữ cái','Luyện Hangul, patchim và cách nối âm, kèm đoạn hội thoại ngắn trong quán cà phê và cửa hàng.',array['Đọc trôi chảy chữ Hangul','Gọi món và hỏi giá bằng tiếng Hàn'],null,'Nghe mẫu, nhại lại và sửa âm từng câu.','beginner','online',null),
(3,'Phạm Gia Bảo','Khoa học máy tính',4,'lap-trinh','Python cơ bản qua các bài toán nhỏ','Làm quen biến, vòng lặp, hàm và đọc ghi tệp bằng những bài tập gần với việc học hằng ngày.',array['Viết được chương trình Python ngắn','Tự đọc lỗi và sửa lỗi cơ bản'],'Có máy tính cài sẵn Python.','Vừa gõ code vừa giải thích từng dòng.','beginner','online',null),
(4,'Nguyễn Khánh Linh','Kỹ thuật phần mềm',3,'lap-trinh','Làm trang web cá nhân với HTML và CSS','Từ một trang trắng đến trang giới thiệu bản thân có bố cục rõ ràng, hiển thị tốt trên điện thoại.',array['Dựng bố cục bằng Flexbox','Đưa trang web lên mạng miễn phí'],null,'Làm cùng nhau một trang hoàn chỉnh.','beginner','online',null),
(5,'Đỗ Minh Quân','Hệ thống thông tin',4,'lap-trinh','Truy vấn SQL từ SELECT đến JOIN','Thực hành trên bộ dữ liệu cửa hàng: lọc, gom nhóm, nối bảng và viết báo cáo doanh số đơn giản.',array['Viết được câu lệnh JOIN nhiều bảng','Gom nhóm và tính tổng theo tháng'],'Biết khái niệm bảng dữ liệu.','Giải bài tập theo mức khó tăng dần.','intermediate','online',null),
(6,'Vũ Ngọc Hân','Thiết kế đồ họa',3,'thiet-ke','Thiết kế giao diện ứng dụng bằng Figma','Học khung, thành phần dùng lại và tự động căn chỉnh, rồi dựng ba màn hình cho một ứng dụng đặt đồ uống.',array['Dùng thành thạo Auto Layout','Tạo bản mẫu bấm được để trình bày'],'Có tài khoản Figma miễn phí.','Dựng lại một mẫu có sẵn rồi tự biến tấu.','intermediate','online',null),
(7,'Bùi Anh Khoa','Truyền thông đa phương tiện',2,'thiet-ke','Chụp ảnh đẹp bằng điện thoại','Cách chọn ánh sáng, bố cục và chỉnh màu nhanh cho ảnh chân dung, món ăn và phong cảnh.',array['Áp dụng quy tắc một phần ba','Chỉnh màu ảnh bằng ứng dụng miễn phí'],null,'Ra ngoài chụp thực tế rồi cùng xem lại ảnh.','beginner','offline','Khuôn viên trường'),
(8,'Hoàng Mai Chi','Mỹ thuật ứng dụng',4,'thiet-ke','Vẽ minh họa kỹ thuật số trên iPad','Làm quen lớp vẽ, cọ và phối màu để hoàn thành một nhân vật đơn giản theo phong cách riêng.',array['Phác thảo và lên nét gọn gàng','Tự chọn bảng màu hài hòa'],'Có máy tính bảng và bút cảm ứng.','Vẽ theo từng bước và nhận góp ý.','beginner','hybrid','Thư viện trường'),
(9,'Đặng Quốc Huy','Marketing',3,'marketing','Viết nội dung bán hàng trên mạng xã hội','Tìm ý, viết tiêu đề và lời kêu gọi cho bài đăng, rồi so sánh các phiên bản để chọn bài tốt hơn.',array['Viết được ba kiểu mở bài khác nhau','Lập lịch đăng bài trong một tuần'],null,'Sửa trực tiếp trên bài viết của bạn.','beginner','online',null),
(10,'Ngô Thanh Trúc','Quản trị kinh doanh',4,'marketing','Khảo sát khách hàng cho bài tập nhóm','Đặt câu hỏi không dẫn dắt, chọn mẫu khảo sát và biến kết quả thành nhận định dùng được trong báo cáo.',array['Soạn bảng hỏi rõ ràng','Trình bày kết quả bằng biểu đồ phù hợp'],null,'Làm trên đề tài thật của nhóm bạn.','intermediate','online',null),
(11,'Dương Tuấn Kiệt','Kế toán',3,'tin-hoc-van-phong','Excel: hàm tìm kiếm và PivotTable','Dùng XLOOKUP, SUMIFS và PivotTable để tổng hợp bảng điểm, chi tiêu và danh sách lớp nhanh hơn.',array['Tra cứu dữ liệu giữa hai bảng','Tạo báo cáo tổng hợp bằng PivotTable'],'Biết nhập công thức cơ bản.','Thực hành trên tệp mẫu có sẵn.','intermediate','online',null),
(12,'Lý Bảo Ngọc','Văn học',2,'tin-hoc-van-phong','Trình bày tiểu luận chuẩn bằng Word','Tạo mục lục tự động, đánh số trang, chèn chú thích và trích dẫn để không phải sửa tay trước hạn nộp.',array['Tạo mục lục và danh mục hình tự động','Quản lý trích dẫn trong Word'],null,'Sửa ngay trên bài tiểu luận của bạn.','beginner','online',null),
(13,'Trịnh Đức Anh','Toán ứng dụng',3,'mon-hoc','Ôn Xác suất thống kê giữa kỳ','Hệ thống lại biến cố, phân phối và kiểm định bằng sơ đồ, sau đó giải các dạng bài thường gặp.',array['Nhận biết đúng dạng phân phối','Giải được bài kiểm định cơ bản'],'Đã học Toán cao cấp 1.','Tóm tắt lý thuyết rồi giải bài theo dạng.','intermediate','online',null),
(14,'Phan Thu Hà','Tài chính ngân hàng',2,'mon-hoc','Kinh tế vi mô bằng ví dụ đời thường','Hiểu cung cầu, độ co giãn và chi phí cơ hội qua giá trà sữa, vé xe buýt và tiền thuê trọ.',array['Vẽ và đọc được đồ thị cung cầu','Giải thích độ co giãn bằng ví dụ'],null,'Thảo luận tình huống và vẽ đồ thị cùng nhau.','beginner','offline','Phòng tự học của trường'),
(15,'Hồ Nhật Nam','Luật',4,'giao-tiep','Tranh biện cho người chưa từng thử','Cách dựng luận điểm, phản biện lịch sự và giữ bình tĩnh khi bị hỏi dồn, kèm một trận đấu tập ngắn.',array['Dựng luận điểm theo ba phần','Phản biện mà không công kích cá nhân'],null,'Đấu tập theo cặp và nhận góp ý.','beginner','hybrid','Hội trường nhỏ của trường'),
(16,'Mai Phương Uyên','Quan hệ công chúng',3,'giao-tiep','Luyện phỏng vấn thực tập','Phỏng vấn thử, sửa câu trả lời giới thiệu bản thân và chuẩn bị câu hỏi để hỏi lại nhà tuyển dụng.',array['Trả lời theo cấu trúc rõ ràng','Tự tin nói về điểm yếu của mình'],'Chuẩn bị sẵn bản CV.','Phỏng vấn giả lập và xem lại từng câu.','beginner','online',null),
(17,'Tạ Hải Đăng','Sư phạm Âm nhạc',2,'khac','Đệm guitar bốn hợp âm đầu tiên','Học tư thế cầm đàn, chuyển hợp âm và hai điệu đệm cơ bản để chơi được một bài hát quen thuộc.',array['Chuyển mượt bốn hợp âm cơ bản','Đệm trọn vẹn một bài hát đơn giản'],'Có đàn guitar.','Tập chậm từng đoạn rồi ghép lại.','beginner','hybrid','Câu lạc bộ âm nhạc của trường'),
(18,'Cao Yến Nhi','Công nghệ thực phẩm',4,'khac','Nấu ba bữa gọn nhẹ cho sinh viên ở trọ','Lên thực đơn, đi chợ tiết kiệm và nấu ba món đủ chất chỉ với một bếp điện và một chiếc chảo.',array['Lên thực đơn một tuần','Bảo quản thực phẩm đúng cách'],null,'Nấu cùng nhau qua video.','beginner','online',null),
(19,'Lương Trí Dũng','Giáo dục thể chất',3,'khac','Cầu lông cơ bản: di chuyển và phát cầu','Tập cầm vợt, bước chân và phát cầu ngắn dài, kết thúc bằng vài ván đánh đôi cho vui.',array['Phát cầu đúng luật và đúng điểm rơi','Di chuyển về vị trí trung tâm sau mỗi cú đánh'],'Mang giày thể thao.','Khởi động, tập kỹ thuật rồi đánh thử.','beginner','offline','Nhà thi đấu của trường'),
(20,'Châu Minh Thư','Tâm lý học',4,'khac','Quản lý thời gian mùa thi','Lập kế hoạch ôn theo tuần, chia nhỏ việc lớn và giữ nhịp học đều mà vẫn có thời gian nghỉ.',array['Lập lịch ôn thi thực tế','Chia đề tài lớn thành việc nhỏ trong ngày'],null,'Cùng lập kế hoạch cho đúng lịch thi của bạn.','beginner','online',null);

-- Accounts: no password and an unroutable address, so they cannot be signed in to.
-- The sign-up trigger creates the matching profile.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000',
  ('5a3b1e00-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'authenticated', 'authenticated', 'sample-' || n || '@example.invalid', '',
  '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', name),
  now(), now(), '', '', '', ''
from sample_rows
on conflict (id) do nothing;

-- A different, shuffled university for each account.
update public.profiles p
   set full_name = r.name, major = r.major, year_of_study = r.yr, university_id = u.id,
       skills_to_teach = array[left(r.title, 40)],
       bio = 'Tài khoản mẫu để minh họa, không phải sinh viên thật.'
  from sample_rows r
  join (select id, row_number() over (order by md5(id::text)) as n from public.universities) u on u.n = r.n
 where p.id = ('5a3b1e00-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid;

insert into public.skill_listings (id, teacher_id, category_id, title, description,
  learning_outcomes, prerequisites, teaching_method, experience_level, format, location, status, created_at)
select ('5a3b1e01-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid,
  ('5a3b1e00-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid, c.id, r.title,
  r.description, r.outcomes, r.prereq, r.method,
  r.lvl::public.experience_level, r.fmt::public.teaching_format, r.place, 'published',
  now() - make_interval(hours => r.n * 7)
from sample_rows r join public.skill_categories c on c.slug = r.slug
on conflict (id) do nothing;

-- Dated before every real listing, so samples never push real ones down the list.
update public.skill_listings
   set created_at = (select min(created_at) from public.skill_listings where id::text not like '5a3b1e01-%')
                    - make_interval(hours => right(id::text, 2)::int * 7)
 where id::text like '5a3b1e01-0000-4000-8000-%'
   and exists (select 1 from public.skill_listings where id::text not like '5a3b1e01-%');

-- Two open slots each, on different days and hours over the coming weeks.
insert into public.availability_slots (listing_id, teacher_id, starts_at, duration_hours, ends_at)
select l.id, l.teacher_id, s.starts_at, s.hours, s.starts_at + make_interval(hours => s.hours)
from sample_rows r
join public.skill_listings l on l.id = ('5a3b1e01-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid
cross join lateral (values
  ((date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(days => 3 + r.n % 11, hours => 8 + r.n % 12)) at time zone 'Asia/Ho_Chi_Minh', 1),
  ((date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(days => 20 + r.n * 2, hours => 9 + r.n % 10)) at time zone 'Asia/Ho_Chi_Minh', 1 + r.n % 2)
) s (starts_at, hours)
where not exists (select 1 from public.availability_slots a where a.listing_id = l.id);

commit;

select count(*) as sample_listings from public.skill_listings where id::text like '5a3b1e01-%';
