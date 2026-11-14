-- =============================================================================
-- Skill-Barter: university list
--
-- * Replace the two umbrella entries "Đại học Quốc gia Hà Nội" (VNU) and
--   "Đại học Quốc gia TP. Hồ Chí Minh" (VNU-HCM) with their member universities,
--   which is what students actually attend (USSH, HCMUS, UIT, …).
-- * Add well-known universities in TP. Hồ Chí Minh and VinUni.
--
-- Profiles that pointed at a removed umbrella entry keep working: the foreign
-- key is ON DELETE SET NULL, so they simply show "no university" until the
-- student picks their member school.
-- =============================================================================

-- Make the existing member school's name explicit about its system.
update public.universities
   set name = 'Đại học Bách khoa (ĐHQG TP. Hồ Chí Minh)'
 where short_name = 'HCMUT' and name = 'Đại học Bách khoa TP. Hồ Chí Minh';

insert into public.universities (name, short_name, city) values
  -- Đại học Quốc gia Hà Nội
  ('Đại học Khoa học Tự nhiên (ĐHQG Hà Nội)', 'HUS', 'Hà Nội'),
  ('Đại học Khoa học Xã hội và Nhân văn (ĐHQG Hà Nội)', 'USSH', 'Hà Nội'),
  ('Đại học Ngoại ngữ (ĐHQG Hà Nội)', 'ULIS', 'Hà Nội'),
  ('Đại học Công nghệ (ĐHQG Hà Nội)', 'UET', 'Hà Nội'),
  ('Đại học Kinh tế (ĐHQG Hà Nội)', 'UEB', 'Hà Nội'),
  ('Đại học Giáo dục (ĐHQG Hà Nội)', 'UEd', 'Hà Nội'),
  ('Đại học Việt Nhật (ĐHQG Hà Nội)', 'VJU', 'Hà Nội'),
  ('Đại học Y Dược (ĐHQG Hà Nội)', 'VNU-UMP', 'Hà Nội'),
  ('Đại học Luật (ĐHQG Hà Nội)', 'VNU-UL', 'Hà Nội'),
  ('Trường Quốc tế (ĐHQG Hà Nội)', 'VNU-IS', 'Hà Nội'),
  ('Trường Quản trị và Kinh doanh (ĐHQG Hà Nội)', 'HSB', 'Hà Nội'),
  ('Trường Khoa học Liên ngành và Nghệ thuật (ĐHQG Hà Nội)', 'VNU-SIS', 'Hà Nội'),
  -- Hà Nội, other
  ('Trường Đại học VinUni', 'VinUni', 'Hà Nội'),
  -- Đại học Quốc gia TP. Hồ Chí Minh
  ('Đại học Khoa học Tự nhiên (ĐHQG TP. Hồ Chí Minh)', 'HCMUS', 'TP. Hồ Chí Minh'),
  ('Đại học Khoa học Xã hội và Nhân văn (ĐHQG TP. Hồ Chí Minh)', 'HCMUSSH', 'TP. Hồ Chí Minh'),
  ('Đại học Quốc tế (ĐHQG TP. Hồ Chí Minh)', 'IU', 'TP. Hồ Chí Minh'),
  ('Đại học Công nghệ Thông tin (ĐHQG TP. Hồ Chí Minh)', 'UIT', 'TP. Hồ Chí Minh'),
  ('Đại học Kinh tế - Luật (ĐHQG TP. Hồ Chí Minh)', 'UEL', 'TP. Hồ Chí Minh'),
  ('Đại học Khoa học Sức khỏe (ĐHQG TP. Hồ Chí Minh)', 'UHS', 'TP. Hồ Chí Minh'),
  ('Đại học An Giang (ĐHQG TP. Hồ Chí Minh)', 'AGU', 'An Giang'),
  -- TP. Hồ Chí Minh, other well-known universities
  ('Đại học Y Dược TP. Hồ Chí Minh', 'UMP', 'TP. Hồ Chí Minh'),
  ('Đại học Y khoa Phạm Ngọc Thạch', 'PNTU', 'TP. Hồ Chí Minh'),
  ('Đại học Sư phạm TP. Hồ Chí Minh', 'HCMUE', 'TP. Hồ Chí Minh'),
  ('Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh', 'HCMUTE', 'TP. Hồ Chí Minh'),
  ('Đại học Luật TP. Hồ Chí Minh', 'ULAW', 'TP. Hồ Chí Minh'),
  ('Đại học Ngân hàng TP. Hồ Chí Minh', 'HUB', 'TP. Hồ Chí Minh'),
  ('Đại học Tài chính - Marketing', 'UFM', 'TP. Hồ Chí Minh'),
  ('Đại học Công nghiệp TP. Hồ Chí Minh', 'IUH', 'TP. Hồ Chí Minh'),
  ('Đại học Nông Lâm TP. Hồ Chí Minh', 'NLU', 'TP. Hồ Chí Minh'),
  ('Đại học Kiến trúc TP. Hồ Chí Minh', 'UAH', 'TP. Hồ Chí Minh'),
  ('Đại học Giao thông Vận tải TP. Hồ Chí Minh', 'UTH', 'TP. Hồ Chí Minh'),
  ('Đại học Mở TP. Hồ Chí Minh', 'OU', 'TP. Hồ Chí Minh'),
  ('Đại học Sài Gòn', 'SGU', 'TP. Hồ Chí Minh'),
  ('Đại học Văn Lang', 'VLU', 'TP. Hồ Chí Minh'),
  ('Đại học Hoa Sen', 'HSU', 'TP. Hồ Chí Minh'),
  ('Đại học Công nghệ TP. Hồ Chí Minh', 'HUTECH', 'TP. Hồ Chí Minh'),
  ('Đại học Nguyễn Tất Thành', 'NTTU', 'TP. Hồ Chí Minh'),
  ('Đại học Fulbright Việt Nam', 'FUV', 'TP. Hồ Chí Minh')
on conflict (name) do nothing;

-- Remove the umbrella entries (profiles referencing them fall back to NULL).
delete from public.universities
 where name in ('Đại học Quốc gia Hà Nội', 'Đại học Quốc gia TP. Hồ Chí Minh');
