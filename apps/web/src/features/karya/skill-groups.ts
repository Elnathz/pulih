import type { KaryaSkill } from "./constants";

export function groupKaryaSkills(skills: readonly KaryaSkill[]) {
  const groups = new Map<string, KaryaSkill[]>();
  for (const skill of skills) {
    const category = skill.category?.trim() || "Lainnya";
    const group = groups.get(category) ?? [];
    group.push(skill);
    groups.set(category, group);
  }
  return groups;
}
