import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/to-bank")({
  head: () => ({ meta: [
    { title: "Bank Payment Services — FreedomPay" },
    { name: "description", content: "Access bank-account and self-transfer screens in the simulated payment app." },
    { property: "og:title", content: "Bank Payment Services — FreedomPay" },
    { property: "og:description", content: "Access bank-account and self-transfer screens in the simulated payment app." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Outlet />,
});
