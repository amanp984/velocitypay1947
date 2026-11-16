import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin — PayFlow" },
      { name: "description", content: "Administrator controls for the PayFlow demo." },
      { property: "og:title", content: "Admin — PayFlow" },
      { property: "og:description", content: "Administrator controls for the PayFlow demo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Admin — PayFlow" },
      { name: "twitter:description", content: "Administrator controls for the PayFlow demo." },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/admin/dashboard" });
  },
});
