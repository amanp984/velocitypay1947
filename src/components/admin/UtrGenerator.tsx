import { useState } from "react";
import { RefreshCw, Copy, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { generateUniqueUtr } from "@/lib/upi-store";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

export function UtrGenerator() {
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      setUtr(await generateUniqueUtr());
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!utr) return;
    await navigator.clipboard.writeText(utr);
    setCopied(true);
    toast.success("Copied");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <SectionTitle title="UTR Generator" subtitle="Create a unique 12-digit UTR or edit manually" />
      <Card className="max-w-md">
        <Field label="UTR (12 digits)">
          <div className="flex gap-2">
            <TextInput
              value={utr}
              maxLength={12}
              onChange={(e) => setUtr(e.target.value.replace(/\D/g, "").slice(0, 12))}
              placeholder="Generate or type"
              className="font-mono tracking-wider"
            />
            <button onClick={copy} className="shrink-0 rounded-xl border border-border px-3 hover:bg-muted">
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <PrimaryButton onClick={generate} disabled={loading} className="mt-3 w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Auto Generate
        </PrimaryButton>
        <p className="mt-2 text-xs text-muted-foreground">
          Generated UTRs are checked against existing transactions to stay unique.
        </p>
      </Card>
    </div>
  );
}
