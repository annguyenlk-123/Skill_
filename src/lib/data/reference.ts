import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SkillCategory, University } from "@/types/domain";

export async function getUniversities(): Promise<University[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("universities").select("id, name, short_name, city").order("name");
  if (error) throw error;
  return data as University[];
}

export async function getCategories(): Promise<SkillCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("skill_categories")
    .select("id, slug, name_vi, icon, color, sort_order")
    .order("sort_order");
  if (error) throw error;
  return data as SkillCategory[];
}
