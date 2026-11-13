// Rule-based matching between a student's skills and a project's requirements.
// Deliberately simple and transparent: a requirement counts as matched when it
// and one of the student's skills contain each other (case / accent insensitive).
// No AI, no hidden scores — the UI shows exactly which skills matched.

function normalise(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9+#. ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Returns the project's required skills that the student's skills cover. */
export function matchedSkills(required: string[], studentSkills: string[]): string[] {
  const mine = studentSkills.map(normalise).filter((skill) => skill.length >= 2);
  if (mine.length === 0) return [];
  return required.filter((skill) => {
    const wanted = normalise(skill);
    if (wanted.length < 2) return false;
    return mine.some((own) => own === wanted || own.includes(wanted) || wanted.includes(own));
  });
}

/** Share of a project's requirements the student covers, 0–1. */
export function matchRatio(required: string[], studentSkills: string[]): number {
  if (required.length === 0) return 0;
  return matchedSkills(required, studentSkills).length / required.length;
}
