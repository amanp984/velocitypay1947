import { useState } from "react";
import { Loader2, Plus, Minus, Equal } from "lucide-react";
import { toast } from "sonner";
import { useAccounts, adjustBalance, setBalance, formatINR } from "@/lib/upi-store";
import { Card, SectionTitle, TextInput } from "./ui";

function BalanceRow({
  id,
  label,
  balance,
}: {
  id: string;
  label: string;
  balance: number;
}) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      toast.success("Balance updated");
      setAmount("");
    } catch {
      toast.error("Failed");
    } finally {
      setBusy(false);
    }
  };

  const val = Number(amount) || 0;

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{label}</div>
          <div className="text-xs text-muted-foreground">Current: {formatINR(balance)}</div>
        </div>
      </div>
      <TextInput
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Enter amount"
      />
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          disabled={busy || !val}
          onClick={() => run(() => adjustBalance(id, val))}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-success/15 py-2 text-sm font-medium text-success disabled:opacity-40"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
        <button
          disabled={busy || !val}
          onClick={() => run(() => adjustBalance(id, -val))}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-destructive/10 py-2 text-sm font-medium text-destructive disabled:opacity-40"
        >
          <Minus className="h-4 w-4" /> Deduct
        </button>
        <button
          disabled={busy || !amount}
          onClick={() => run(() => setBalance(id, val))}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-primary/10 py-2 text-sm font-medium text-primary disabled:opacity-40"
        >
          <Equal className="h-4 w-4" /> Set
        </button>
      </div>
    </Card>
  );
}

export function BalanceManager() {
  const accounts = useAccounts();
  return (
    <div>
      <SectionTitle title="Balance Manager" subtitle="Increase, decrease or set exact balance" />
      <div className="grid gap-3 sm:grid-cols-2">
        {accounts.map((a) => (
          <BalanceRow key={a.id} id={a.id} label={`${a.bankName} · ${a.holderName}`} balance={a.balance} />
        ))}
      </div>
    </div>
  );
}
