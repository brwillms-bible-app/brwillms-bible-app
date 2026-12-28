/** The LORD / God is not listed among biblical people (council D21, Barry approved Dec 28, 2026). */
const DIVINE_IDS = new Set(["the_lord", "the-lord", "god", "yhwh", "char-the_lord", "char_the_lord"]);
const DIVINE_NAMES = new Set(["the lord", "god", "god the father", "the lord god", "lord"]);

export function isGodOrLordPerson(id?: string | null, name?: string | null): boolean {
  const normalizedId = (id ?? "").trim().toLowerCase().replace(/-/g, "_");
  if (DIVINE_IDS.has((id ?? "").trim().toLowerCase()) || DIVINE_IDS.has(normalizedId)) return true;
  const normalizedName = (name ?? "").trim().toLowerCase().replace(/[’']/g, "'");
  return DIVINE_NAMES.has(normalizedName);
}

export function withoutGodOrLord<T extends string>(names: T[] | undefined): T[] | undefined {
  if (!names) return names;
  return names.filter((name) => !isGodOrLordPerson(undefined, name));
}
