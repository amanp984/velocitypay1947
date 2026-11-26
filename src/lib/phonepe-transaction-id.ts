export function createPhonePeTransactionId(random: () => number = Math.random): string {
  return String(Math.floor(100_000_000_000 + random() * 900_000_000_000));
}