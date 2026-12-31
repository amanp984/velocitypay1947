import type { Transaction } from "./upi-store";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type PhonePeHistoryPresentation = {
  amountTone: "text-success" | "text-foreground";
};

export type PhonePeHistoryTimeDisplay =
  | { kind: "relative"; text: string }
  | { kind: "absolute"; date: string };

export function getPhonePeHistoryPresentation(
  type: Transaction["type"],
): PhonePeHistoryPresentation {
  return {
    amountTone: type === "received" ? "text-success" : "text-foreground",
  };
}

function absoluteTimeDisplay(createdAt: number): PhonePeHistoryTimeDisplay | null {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return null;
  return {
    kind: "absolute",
    date: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
  };
}

export function getPhonePeHistoryTimeDisplay(
  createdAt: number,
  now: number | null,
): PhonePeHistoryTimeDisplay | null {
  if (!Number.isFinite(createdAt)) return null;
  if (now === null || !Number.isFinite(now)) return absoluteTimeDisplay(createdAt);

  const elapsed = now - createdAt;
  if (elapsed < 0 || elapsed >= DAY_MS) return absoluteTimeDisplay(createdAt);
  if (elapsed < MINUTE_MS) return { kind: "relative", text: "Just now" };
  if (elapsed < HOUR_MS) {
    const minutes = Math.floor(elapsed / MINUTE_MS);
    return { kind: "relative", text: `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago` };
  }

  const hours = Math.floor(elapsed / HOUR_MS);
  return { kind: "relative", text: `${hours} ${hours === 1 ? "hour" : "hours"} ago` };
}

export function getNextPhonePeHistoryTimeUpdateAt(now: number, timestamps: readonly number[]): number | null {
  if (!Number.isFinite(now)) return null;
  let nextUpdateAt: number | null = null;

  for (const createdAt of timestamps) {
    if (!Number.isFinite(createdAt)) continue;
    const elapsed = now - createdAt;
    let boundary: number;
    if (elapsed < 0) boundary = createdAt;
    else if (elapsed < MINUTE_MS) boundary = createdAt + MINUTE_MS;
    else if (elapsed < HOUR_MS) boundary = createdAt + (Math.floor(elapsed / MINUTE_MS) + 1) * MINUTE_MS;
    else if (elapsed < DAY_MS) boundary = createdAt + (Math.floor(elapsed / HOUR_MS) + 1) * HOUR_MS;
    else continue;

    if (boundary > now && (nextUpdateAt === null || boundary < nextUpdateAt)) nextUpdateAt = boundary;
  }

  return nextUpdateAt;
}