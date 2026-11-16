-- Miceskill: the HCMC campus of the Foreign Trade University is abbreviated
-- "FTUHCMC" instead of "FTU2". Profiles reference universities by id, so every
-- student of this campus shows the new abbreviation automatically.

update public.universities
   set short_name = 'FTUHCMC'
 where short_name = 'FTU2' and city = 'TP. Hồ Chí Minh';
