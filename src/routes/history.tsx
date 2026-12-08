import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [
    { title: "Transaction Center — FreedomPay" },
    { name: "description", content: "Open saved UPI transaction history and review recorded demo outcomes." },
    { property: "og:title", content: "Transaction Center — FreedomPay" },
    { property: "og:description", content: "Open saved UPI transaction history and review recorded demo outcomes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Outlet />,
});
