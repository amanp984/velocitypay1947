import { createFileRoute } from "@tanstack/react-router";
import { useAppSettings } from "@/lib/app-settings";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";
import { useTransactions, type Transaction } from "@/lib/upi-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PayFlow — UPI Payments" },
      { name: "description", content: "Send money, pay bills and manage beneficiaries." },
      { property: "og:title", content: "PayFlow — UPI Payments" },
      { property: "og:description", content: "Send money, pay bills and manage beneficiaries." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Home,
});

function Home() {
  const s = useAppSettings();
  const recentTransaction = useTransactions().reduce<Transaction | undefined>(
    (latest, txn) => (!latest || txn.createdAt > latest.createdAt ? txn : latest),
    undefined,
  );
  return <HomeScreenRenderer settings={s} {...(recentTransaction ? { recentTransaction } : {})} />;
}
