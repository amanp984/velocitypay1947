import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Transactions — FreedomPay" }] }),
  component: () => <Outlet />,
});
