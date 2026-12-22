export type EqualSplitResult = {
  people: number;
  baseShare: number;
  adjustedShare: number;
  adjustedPeople: number;
};

export function calculateEqualSplit(amount: number, people: number): EqualSplitResult | null {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(people) || people < 2 || people > 100) {
    return null;
  }

  const totalPaise = Math.round(amount * 100);
  if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) return null;

  const basePaise = Math.floor(totalPaise / people);
  const adjustedPeople = totalPaise % people;
  return {
    people,
    baseShare: basePaise / 100,
    adjustedShare: (basePaise + (adjustedPeople > 0 ? 1 : 0)) / 100,
    adjustedPeople,
  };
}