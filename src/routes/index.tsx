import { createFileRoute } from "@tanstack/react-router";
import { useAppSettings } from "@/lib/app-settings";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PayFlow — UPI Payments" },
      { name: "description", content: "Send money, pay bills and manage beneficiaries." },
    ],
  }),
  component: Home,
});

function Home() {
  const s = useAppSettings();
  return <HomeScreenRenderer settings={s} />;
}
