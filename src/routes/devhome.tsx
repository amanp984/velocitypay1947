import { createFileRoute } from "@tanstack/react-router";
import { useAppSettings } from "@/lib/app-settings";
import { HomeScreenRenderer } from "@/components/upi/HomeScreen";
import type { HomeIntKey } from "@/lib/home-int";

export const Route = createFileRoute("/devhome")({ component: Dev });

function Dev() {
  const s = useAppSettings();
  const k = (new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("k") ||
    "int2") as HomeIntKey;
  return <HomeScreenRenderer settings={s} intOverride={k} />;
}
