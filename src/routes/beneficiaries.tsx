import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/beneficiaries")({
  head: () => ({ meta: [{ title: "Manage Beneficiaries — FreedomPay" }] }),
  component: () => <Outlet />,
});
