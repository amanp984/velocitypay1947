import { createFileRoute } from "@tanstack/react-router";
import { BnhDesigner } from "@/components/admin/BnhDesigner";
import { ReceiptDesigner } from "@/components/admin/ReceiptDesigner";
import { HomeDesigner } from "@/components/admin/HomeDesigner";

export const Route = createFileRoute("/__devint")({ component: () => (
  <div className="p-4 space-y-8"><HomeDesigner /><BnhDesigner /><ReceiptDesigner /></div>
) });
