import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";

export const Route = createFileRoute("/insurance")({
  head: () => ({ meta: [
    { title: "Insurance — PayFlow" },
    { name: "description", content: "Review insurance availability in the PayFlow simulated demo." },
    { property: "og:title", content: "Insurance — PayFlow" },
    { property: "og:description", content: "Review insurance availability in the PayFlow simulated demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Insurance,
});

function Insurance() {
  return (
    <MobileShell>
      <TopBar title="Insurance" />
      <main className="naaavii-page px-5 pb-28 pt-2">
        <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="h-6 w-6" /></span>
          <h1 className="mt-4 text-lg font-bold">Insurance</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Insurance services are not active in this simulated demo.</p>
          <Link to="/explore" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Explore other services <ArrowRight className="h-4 w-4" /></Link>
        </section>
      </main>
    </MobileShell>
  );
}