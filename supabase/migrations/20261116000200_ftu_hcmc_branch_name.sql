-- Miceskill: use the official name of the Foreign Trade University campus in
-- Hồ Chí Minh City. Since the decision of 6/3/2026 the former "Cơ sở II" is the
-- "Phân hiệu Trường Đại học Ngoại thương tại Thành phố Hồ Chí Minh".
--
-- Profiles reference universities by id, so every student who picked this
-- campus shows the new name automatically. Only the display name changes.

update public.universities
   set name = 'Phân hiệu Trường Đại học Ngoại thương tại TP. Hồ Chí Minh'
 where short_name = 'FTU2' and city = 'TP. Hồ Chí Minh';
