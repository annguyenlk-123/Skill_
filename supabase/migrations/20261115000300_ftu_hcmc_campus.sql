-- Skill-Barter: Foreign Trade University campus in TP. Hồ Chí Minh.
-- The existing entry becomes explicitly the Hà Nội campus so the two are
-- distinguishable in the (city-grouped) university picker.

update public.universities
   set name = 'Đại học Ngoại thương (Hà Nội)'
 where short_name = 'FTU' and city = 'Hà Nội';

insert into public.universities (name, short_name, city) values
  ('Đại học Ngoại thương – Cơ sở II (TP. Hồ Chí Minh)', 'FTU2', 'TP. Hồ Chí Minh')
on conflict (name) do nothing;
