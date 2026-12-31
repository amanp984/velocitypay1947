import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2, RefreshCw, Sparkles, Eraser } from "lucide-react";
import { toast } from "sonner";
import {
  useTransactions,
  generateUniqueUtr,
  formatINR,
  type Transaction,
} from "@/lib/upi-store";
import { generateDemoTransactions, clearDemoTransactions } from "@/lib/demo-transactions";
import { adminCreateDemoTransactions, adminDeleteTransaction, adminUpdateTransaction } from "@/lib/admin.functions";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

function toDateInput(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function toTimeInput(ts: number) {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function TxnRow({ txn }: { txn: Transaction }) {
  const updateTxn = useServerFn(adminUpdateTransaction);
  const deleteTxn = useServerFn(adminDeleteTransaction);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    amount: String(txn.amount),
    type: txn.type,
    status: txn.status,
    utr: txn.utr,
    date: toDateInput(txn.createdAt),
    time: toTimeInput(txn.createdAt),
    fromBankName: txn.fromBankName ?? "",
    bankName: txn.bankName ?? "",
    fromAccountMasked: txn.fromAccountMasked ?? "",
    accountNumber: txn.accountNumber ?? "",
    beneficiaryName: txn.beneficiaryName,
    note: txn.note ?? "",
  });

  const save = async () => {
    setSaving(true);
    try {
      const createdAt = new Date(`${f.date}T${f.time || "00:00"}`).getTime();
      await updateTxn({
        data: {
          id: txn.id,
          patch: {
            amount: Number(f.amount) || 0,
            type: f.type,
            status: f.status,
            utr: f.utr,
            created_at: new Date(createdAt).toISOString(),
            sender_bank_name: f.fromBankName,
            receiver_bank: f.bankName,
            sender_account_masked: f.fromAccountMasked,
            receiver_account: f.accountNumber || null,
            receiver_name: f.beneficiaryName,
            note: f.note,
          },
        },
      });
      toast.success("Transaction updated");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const newUtr = async () => setF({ ...f, utr: await generateUniqueUtr() });

  return (
    <Card>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 text-left">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${
          f.type === "received" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"
        }`}>
          {f.type === "received" ? "CR" : "DR"}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{f.beneficiaryName}</div>
          <div className="text-xs text-muted-foreground">UTR {f.utr} · {f.status}</div>
          {txn.demoReviewRequired && <div className="mt-1 text-[11px] font-semibold text-warning">Needs Admin review · no saved outcome or deadline</div>}
          {!txn.demoReviewRequired && txn.demoFinalizeAt && txn.demoFinalOutcome && <div className="mt-1 text-[11px] text-muted-foreground">{txn.demoFinalizedAt ? "Finalized" : "Auto-finalizes"} as {txn.demoFinalOutcome} · {new Date(txn.demoFinalizedAt ?? txn.demoFinalizeAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div>}
        </div>
        <div className="text-sm font-semibold">{formatINR(Number(f.amount) || 0)}</div>
      </button>

      {open && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)">
              <TextInput type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
            </Field>
            <Field label="Type">
              <select
                value={f.type}
                onChange={(e) => setF({ ...f, type: e.target.value as Transaction["type"] })}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="sent">Debit (sent)</option>
                <option value="received">Credit (received)</option>
              </select>
            </Field>
            <Field label="Date">
              <TextInput type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </Field>
            <Field label="Time">
              <TextInput type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
            </Field>
            <div className="col-span-2">
              <Field label="UTR">
                <div className="flex gap-2">
                  <TextInput value={f.utr} onChange={(e) => setF({ ...f, utr: e.target.value })} />
                  <button onClick={newUtr} className="shrink-0 rounded-xl border border-border px-3 text-xs hover:bg-muted">
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </Field>
            </div>
            <Field label="Sender Bank">
              <TextInput value={f.fromBankName} onChange={(e) => setF({ ...f, fromBankName: e.target.value })} />
            </Field>
            <Field label="Receiver Bank">
              <TextInput value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })} />
            </Field>
            <Field label="Sender Account">
              <TextInput value={f.fromAccountMasked} onChange={(e) => setF({ ...f, fromAccountMasked: e.target.value })} />
            </Field>
            <Field label="Receiver Account">
              <TextInput value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value })} />
            </Field>
            <div className="col-span-2">
              <Field label="Receiver Name">
                <TextInput value={f.beneficiaryName} onChange={(e) => setF({ ...f, beneficiaryName: e.target.value })} />
              </Field>
            </div>
            <Field label="Status">
              <select
                value={f.status}
                onChange={(e) => setF({ ...f, status: e.target.value as Transaction["status"] })}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="success">Success</option>
                <option value="processing">Processing</option>
                <option value="failed">Failed</option>
              </select>
            </Field>
            <div className="col-span-2">
              <Field label="Remarks / Note">
                <TextInput value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
              </Field>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <PrimaryButton onClick={save} disabled={saving} className="flex-1">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </PrimaryButton>
            <button
              onClick={() => {
                if (confirm("Delete this transaction?")) deleteTxn({ data: { id: txn.id } }).then(() => toast.success("Deleted"));
              }}
              className="rounded-xl border border-border px-4 py-2 text-sm text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

export function TransactionManager() {
  const txns = useTransactions();
  const createDemoTransactions = useServerFn(adminCreateDemoTransactions);
  const [gen, setGen] = useState(false);
  const [gen100, setGen100] = useState(false);
  const [clr, setClr] = useState(false);

  const runGenerate = async (count?: number) => {
    const setter = count === 100 ? setGen100 : setGen;
    setter(true);
    try {
      const n = await generateDemoTransactions(count, (ownerId, rows) => createDemoTransactions({ data: { ownerId, rows } }));
      toast.success(`Generated ${n} demo transactions`);
    } catch (e) {
      toast.error(`Failed: ${(e as Error).message}`);
    } finally {
      setter(false);
    }
  };

  const runClear = async () => {
    if (!confirm("Remove all demo transactions? Real transactions will be kept.")) return;
    setClr(true);
    try {
      const n = await clearDemoTransactions();
      toast.success(`Removed ${n} demo transactions`);
    } catch (e) {
      toast.error(`Failed: ${(e as Error).message}`);
    } finally {
      setClr(false);
    }
  };

  return (
    <div>
      <SectionTitle title="Transaction Manager" subtitle="Edit records — reflects in History & Receipt" />

      <Card className="mb-3">
        <p className="mb-1 text-sm font-medium">Demo Data</p>
        <p className="mb-3 text-xs text-muted-foreground">
          Each click appends a fresh batch — previous demo rows are preserved.
          Only entries tagged as demo are removed by Clear.
        </p>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={() => runGenerate()} disabled={gen} className="px-4 py-2">
            {gen ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Demo Transactions
          </PrimaryButton>
          <PrimaryButton onClick={() => runGenerate(100)} disabled={gen100} className="px-4 py-2">
            {gen100 ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate 100 Demo Transactions
          </PrimaryButton>
          <button
            onClick={runClear}
            disabled={clr}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-40"
          >
            {clr ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eraser className="h-4 w-4" />}
            Clear Demo Transactions
          </button>
        </div>
      </Card>


      {txns.length === 0 ? (
        <p className="text-sm text-muted-foreground">No transactions yet.</p>
      ) : (
        <div className="grid gap-2">
          {txns.map((t) => (
            <TxnRow key={t.id} txn={t} />
          ))}
        </div>
      )}
    </div>
  );
}

