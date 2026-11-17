/** Trust only the server-verified administrator-role result. */
export function isAdminAuthorized(value: boolean | null | undefined): boolean {
  return value === true;
}