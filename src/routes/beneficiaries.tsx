import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/beneficiaries")({
  head: () => ({ meta: [
    { title: "Beneficiary Services — FreedomPay" },
    { name: "description", content: "Manage saved payment recipients for the FreedomPay simulated payment app." },
    { property: "og:title", content: "Beneficiary Services — FreedomPay" },
    { property: "og:description", content: "Manage saved payment recipients for the FreedomPay simulated payment app." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Outlet />,
});
