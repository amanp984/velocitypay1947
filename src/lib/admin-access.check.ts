import { isAdminAuthorized } from "./admin-access";

if (!isAdminAuthorized(true)) throw new Error("A verified administrator role must be accepted");
if (isAdminAuthorized(false)) throw new Error("A missing administrator role must be rejected");
if (isAdminAuthorized(null)) throw new Error("A null role result must be rejected");

console.log("Admin authorization checks passed");