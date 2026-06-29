/**
 * Generate avatar initials from a name.
 * Rule: first letter of the first word + first letter of the last word.
 *  - "Rahul Sharma"               -> "RS"
 *  - "Aman Jatashankar Prajapati" -> "AP"
 *  - "State Bank"                  -> "SB"
 *  - "Anjan"                       -> "AN"
 * Always derived from the actual name — never hardcoded.
 */
export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const first = parts[0][0] ?? "";
  const last = parts[parts.length - 1][0] ?? "";
  return (first + last).toUpperCase();
}
