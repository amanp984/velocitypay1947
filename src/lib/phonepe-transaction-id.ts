export function createPhonePeTransactionId(random: () => number = Math.random): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const digits = "0123456789";
  const pick = (characters: string) => {
    const sample = random();
    const scaled = Number.isFinite(sample) ? Math.floor(sample * characters.length) : 0;
    const index = Math.min(characters.length - 1, Math.max(0, scaled));
    return characters[index] ?? characters[0] ?? "";
  };

  return `${pick(letters)}${Array.from({ length: 22 }, () => pick(digits)).join("")}${pick(letters)}`;
}