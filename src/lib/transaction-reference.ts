export function resolveTransactionReference(
  appReference: string | null | undefined,
  legacyReference: string,
): string {
  const savedReference = appReference?.trim();
  return savedReference || legacyReference;
}