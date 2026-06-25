import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/to-bank")({
  head: () => ({ meta: [{ title: "To Bank & Self A/c — FreedomPay" }] }),
  component: () => <Outlet />,
});
