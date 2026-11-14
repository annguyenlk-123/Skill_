import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { Profile, University } from "@/types/domain";

type Errors = Record<string, string[] | undefined>;

const CITY_ORDER = ["Hà Nội", "TP. Hồ Chí Minh"];

/**
 * Groups universities by city for <optgroup>s: Hà Nội and TP. Hồ Chí Minh first,
 * other cities alphabetically, entries without a city ("Trường khác") last.
 */
function groupByCity(universities: University[]): [string | null, University[]][] {
  const groups = new Map<string | null, University[]>();
  for (const university of universities) {
    const list = groups.get(university.city) ?? [];
    list.push(university);
    groups.set(university.city, list);
  }
  const rank = (city: string | null) => (city === null ? 1e6 : CITY_ORDER.includes(city) ? CITY_ORDER.indexOf(city) : 100);
  return [...groups.entries()]
    .map(([city, list]) => [city, list.sort((a, b) => a.name.localeCompare(b.name, "vi"))] as [string | null, University[]])
    .sort(([a], [b]) => rank(a) - rank(b) || (a ?? "").localeCompare(b ?? "", "vi"));
}

/**
 * Profile inputs shared by the registration form and the profile editor.
 * Tags (interests / skills) are entered as comma-separated text.
 */
export function ProfileFields({
  universities,
  errors,
  profile,
  withBio = false,
}: {
  universities: University[];
  errors: Errors;
  profile?: Profile;
  withBio?: boolean;
}) {
  return (
    <>
      <Field label="Họ và tên" name="full_name" errors={errors.full_name} required>
        {(props) => (
          <Input {...props} autoComplete="name" defaultValue={profile?.full_name} placeholder="Nguyễn Minh Anh" />
        )}
      </Field>

      <Field label="Trường đại học" name="university_id" errors={errors.university_id}>
        {(props) => (
          <Select {...props} defaultValue={profile?.university_id ?? ""}>
            <option value="">— Chọn trường —</option>
            {groupByCity(universities).map(([city, items]) =>
              city ? (
                <optgroup key={city} label={city}>
                  {items.map((university) => (
                    <option key={university.id} value={university.id}>
                      {university.name}
                    </option>
                  ))}
                </optgroup>
              ) : (
                items.map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.name}
                  </option>
                ))
              ),
            )}
          </Select>
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Field label="Ngành học" name="major" errors={errors.major}>
          {(props) => <Input {...props} defaultValue={profile?.major ?? ""} placeholder="Marketing" />}
        </Field>
        <Field label="Năm học" name="year_of_study" errors={errors.year_of_study}>
          {(props) => (
            <Select {...props} defaultValue={profile?.year_of_study ? String(profile.year_of_study) : ""}>
              <option value="">— Chọn —</option>
              {[1, 2, 3, 4, 5, 6, 7].map((year) => (
                <option key={year} value={year}>
                  Năm {year}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {withBio ? (
        <Field label="Giới thiệu ngắn" name="bio" errors={errors.bio} hint="Tối đa 600 ký tự.">
          {(props) => (
            <Textarea
              {...props}
              defaultValue={profile?.bio ?? ""}
              maxLength={600}
              placeholder="Mình là sinh viên năm 3, thích thiết kế và hay làm slide cho câu lạc bộ…"
            />
          )}
        </Field>
      ) : null}

      <Field
        label="Kỹ năng bạn có thể dạy"
        name="skills_to_teach"
        errors={errors.skills_to_teach}
        hint="Cách nhau bằng dấu phẩy. Ví dụ: Canva, Excel, Tiếng Anh giao tiếp"
      >
        {(props) => <Input {...props} defaultValue={profile?.skills_to_teach.join(", ")} />}
      </Field>
      <Field
        label="Kỹ năng bạn muốn học"
        name="skills_to_learn"
        errors={errors.skills_to_learn}
        hint="Cách nhau bằng dấu phẩy. Ví dụ: Python, Thuyết trình"
      >
        {(props) => <Input {...props} defaultValue={profile?.skills_to_learn.join(", ")} />}
      </Field>
      <Field
        label="Sở thích / lĩnh vực quan tâm"
        name="interests"
        errors={errors.interests}
        hint="Cách nhau bằng dấu phẩy."
      >
        {(props) => <Input {...props} defaultValue={profile?.interests.join(", ")} />}
      </Field>
    </>
  );
}
