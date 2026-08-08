import { useMemo, useState } from "react";
import {
  Plus, Loader2, Trash2, Copy, Pencil, Power, CalendarClock, FlaskConical, Target, RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBeneficiaries, saveBeneficiary, formatINR, formatDateDMY, formatTimeHM,
  maskAccount, type Beneficiary,
} from "@/lib/upi-store";
import { getBank, BANKS } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { useAppSettings } from "@/lib/app-settings";
import {
  createScheduledTxn, updateScheduledTxn, duplicateScheduledTxn,
  deleteScheduledTxn, setScheduledActive, normalizeDemoSchedule, resetScheduledUsed,
  ruleMatches, STATUS_LABEL, SCHEDULE_TYPE_LABEL,
  type DemoTxnStatus, type ScheduleType, type ScheduledTxn,
} from "@/lib/demo-schedule";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";

const STATUSES: DemoTxnStatus[] = ["success", "pending", "processing", "failed"];

const STATUS_CLASS: Record<DemoTxnStatus, string> = {
  success: "bg-success/15 text-success",
  pending: "bg-amber-500/15 text-amber-600",
  processing: "bg-primary/10 text-primary",
  failed: "bg-destructive/10 text-destructive",
};

function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
      <FlaskConical className="h-3 w-3" /> Demo / Test Transaction
    </span>
  );
}

function pad(n: number) { return String(n).padStart(2, "0"); }
function dateInput(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function timeInput(ts: number) {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Draft = {
  id?: string;
  beneficiaryId: string;
  holderName: string;
  bankId: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  amount: string;
  date: string;
  time: string;
  ref: string;
  status: DemoTxnStatus;
  remark: string;
  matchAmount: boolean;
  scheduleType: ScheduleType;
};

function emptyDraft(b?: Beneficiary): Draft {
  const now = Date.now();
  const isUpi = b?.bankId === "upi";
  return {
    beneficiaryId: b?.id ?? "",
    holderName: b?.name ?? "",
    bankId: b?.bankId ?? "hdfc-bank",
    accountNumber: isUpi ? "" : b?.accountNumber ?? "",
    ifsc: b?.ifsc ?? "",
    upiId: isUpi ? b?.accountNumber ?? "" : "",
    amount: "",
    date: dateInput(now),
    time: timeInput(now),
    ref: "",
    status: "success",
    remark: "",
    matchAmount: true,
    scheduleType: "once",
  };
}

function BeneficiaryRow({ b }: { b: Beneficiary }) {
  const isUpi = b.bankId === "upi";
  const bank = getBank(isUpi ? "upi" : b.bankId);
  return (
    <div className="flex items-center gap-3">
      <BankLogo bank={bank} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{b.name}</div>
        <div className="truncate text-xs text-muted-foreground">
          {isUpi ? `UPI • ${b.accountNumber}` : `${b.bankName} • ${maskAccount(b.accountNumber)}`}
        </div>
      </div>
    </div>
  );
}

function AddBeneficiary({ onDone }: { onDone: () => void }) {
  const [type, setType] = useState<"bank" | "upi">("bank");
  const [name, setName] = useState("");
  const [bankId, setBankId] = useState("hdfc-bank");
  const [account, setAccount] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [upi, setUpi] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await saveBeneficiary({
        name,
        bankId: type === "upi" ? "upi" : bankId,
        bankName: type === "upi" ? "UPI" : getBank(bankId)?.name ?? bankId,
        accountNumber: type === "upi" ? upi.trim() : account.trim(),
        ifsc: type === "upi" ? undefined : ifsc,
      });
      toast.success("Beneficiary added");
      onDone();
    } catch (e) {
      toast.error((e as Error).message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mb-3">
      <div className="mb-3 flex gap-2">
        {(["bank", "upi"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium ${type === t ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            {t === "bank" ? "Bank" : "UPI"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Holder Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </div>
        {type === "bank" ? (
          <>
            <div className="col-span-2">
              <Field label="Bank">
                <select
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {BANKS.filter((b) => b.id !== "upi").map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Account Number">
              <TextInput value={account} onChange={(e) => setAccount(e.target.value)} />
            </Field>
            <Field label="IFSC">
              <TextInput value={ifsc} onChange={(e) => setIfsc(e.target.value)} />
            </Field>
          </>
        ) : (
          <div className="col-span-2">
            <Field label="UPI ID">
              <TextInput value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@bank" />
            </Field>
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <PrimaryButton onClick={save} disabled={saving || !name} className="flex-1">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Beneficiary
        </PrimaryButton>
        <button onClick={onDone} className="rounded-xl border border-border px-4 py-2 text-sm">Cancel</button>
      </div>
    </Card>
  );
}

function TestMatch({ rule, onClose }: { rule: ScheduledTxn; onClose: () => void }) {
  const [acc, setAcc] = useState(rule.accountNumber);
  const [ifsc, setIfsc] = useState(rule.ifsc);
  const [upi, setUpi] = useState(rule.upiId);
  const [amount, setAmount] = useState(String(rule.amount));

  const ok = ruleMatches(rule, {
    accountNumber: acc,
    ifsc,
    upiId: upi,
    amount: Number(amount) || 0,
  });

  return (
    <div className="mt-3 rounded-xl border border-border p-3">
      <p className="mb-2 text-xs font-medium">Test Match — simulate what the user would enter</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Account Number">
          <TextInput value={acc} onChange={(e) => setAcc(e.target.value)} />
        </Field>
        <Field label="IFSC">
          <TextInput value={ifsc} onChange={(e) => setIfsc(e.target.value)} />
        </Field>
        <Field label="UPI ID">
          <TextInput value={upi} onChange={(e) => setUpi(e.target.value)} />
        </Field>
        <Field label="Amount (₹)">
          <TextInput type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${ok ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>
          {ok ? "MATCH FOUND — schedule would be applied" : "NO MATCH — normal payment flow"}
        </span>
        <button onClick={onClose} className="rounded-xl border border-border px-3 py-1.5 text-xs">Close</button>
      </div>
    </div>
  );
}

export function ScheduledTransactions() {
  const benfs = useBeneficiaries();
  const settings = useAppSettings();
  const items = useMemo(
    () => normalizeDemoSchedule(settings.demoSchedule).items,
    [settings.demoSchedule],
  );

  const [addBenf, setAddBenf] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  const openNew = () => setDraft(emptyDraft(benfs[0]));

  const pickBeneficiary = (id: string) => {
    if (!draft) return;
    const b = benfs.find((x) => x.id === id);
    if (!b) { setDraft({ ...draft, beneficiaryId: "" }); return; }
    const isUpi = b.bankId === "upi";
    setDraft({
      ...draft,
      beneficiaryId: b.id,
      holderName: b.name,
      bankId: b.bankId,
      accountNumber: isUpi ? "" : b.accountNumber,
      ifsc: b.ifsc ?? "",
      upiId: isUpi ? b.accountNumber : "",
    });
  };

  const openEdit = (rec: ScheduledTxn) =>
    setDraft({
      id: rec.id,
      beneficiaryId: rec.beneficiaryId,
      holderName: rec.holderName,
      bankId: rec.bankId,
      accountNumber: rec.accountNumber,
      ifsc: rec.ifsc,
      upiId: rec.upiId,
      amount: String(rec.amount),
      date: dateInput(rec.at),
      time: timeInput(rec.at),
      ref: rec.ref,
      status: rec.status,
      remark: rec.remark ?? "",
      matchAmount: rec.matchAmount,
      scheduleType: rec.scheduleType,
    });

  const submit = async () => {
    if (!draft) return;
    if (!draft.holderName.trim()) { toast.error("Enter the beneficiary name"); return; }
    if (!draft.accountNumber.trim() && !draft.upiId.trim()) {
      toast.error("Enter an account number or UPI ID — rules never match by name alone");
      return;
    }
    const amount = Number(draft.amount);
    if (draft.matchAmount && (!amount || amount <= 0)) {
      toast.error("Enter a valid amount, or turn Match Amount off");
      return;
    }
    const at = new Date(`${draft.date}T${draft.time || "00:00"}`).getTime();
    setSaving(true);
    try {
      const payload = {
        beneficiaryId: draft.beneficiaryId,
        holderName: draft.holderName.trim(),
        bankId: draft.bankId,
        bankName: getBank(draft.bankId)?.name ?? draft.bankId,
        accountNumber: draft.accountNumber.trim(),
        ifsc: draft.ifsc.trim().toUpperCase(),
        upiId: draft.upiId.trim(),
        amount: amount || 0,
        at,
        ref: draft.ref.trim(),
        status: draft.status,
        remark: draft.remark.trim(),
        matchAmount: draft.matchAmount,
        scheduleType: draft.scheduleType,
      };
      if (draft.id) {
        await updateScheduledTxn(draft.id, payload);
        toast.success("Schedule updated");
      } else {
        await createScheduledTxn(payload);
        toast.success("Schedule saved — it will apply on the matching payment");
      }
      setDraft(null);
    } catch (e) {
      toast.error((e as Error).message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const act = async (id: string, fn: () => Promise<void>, msg: string) => {
    setBusy(id);
    try {
      await fn();
      toast.success(msg);
    } catch (e) {
      toast.error((e as Error).message || "Action failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <SectionTitle
        title="Scheduled Transactions"
        subtitle="Pre-configured payment rules for the demo/simulation system. Creating a rule does not create a transaction — it applies when a matching payment is made."
      />

      {/* Beneficiaries */}
      <Card className="mb-3">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium">Beneficiaries</p>
          {!addBenf && (
            <button
              onClick={() => setAddBenf(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              <Plus className="h-3.5 w-3.5" /> Add Beneficiary
            </button>
          )}
        </div>
        {addBenf && <AddBeneficiary onDone={() => setAddBenf(false)} />}
        {benfs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No beneficiaries yet — you can also type the destination details directly in the schedule form.</p>
        ) : (
          <div className="grid gap-3">
            {benfs.map((b) => (
              <BeneficiaryRow key={b.id} b={b} />
            ))}
          </div>
        )}
      </Card>

      {/* Schedule form */}
      {draft ? (
        <Card className="mb-3">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">{draft.id ? "Edit Scheduled Transaction" : "Add Scheduled Transaction"}</p>
            <DemoBadge />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Field label="Select Beneficiary (optional — fills the fields below)">
                <select
                  value={draft.beneficiaryId}
                  onChange={(e) => pickBeneficiary(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="">— Enter details manually —</option>
                  {benfs.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} — {b.bankId === "upi" ? b.accountNumber : `${b.bankName} ${maskAccount(b.accountNumber)}`}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Beneficiary Name">
                <TextInput value={draft.holderName} onChange={(e) => setDraft({ ...draft, holderName: e.target.value })} />
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Bank">
                <select
                  value={draft.bankId}
                  onChange={(e) => setDraft({ ...draft, bankId: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {BANKS.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Account Number">
              <TextInput value={draft.accountNumber} onChange={(e) => setDraft({ ...draft, accountNumber: e.target.value })} />
            </Field>
            <Field label="IFSC">
              <TextInput value={draft.ifsc} onChange={(e) => setDraft({ ...draft, ifsc: e.target.value })} />
            </Field>
            <div className="col-span-2">
              <Field label="UPI ID (for UPI payments instead of account + IFSC)">
                <TextInput value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} placeholder="name@bank" />
              </Field>
            </div>
            <Field label="Amount (₹)">
              <TextInput type="number" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
            </Field>
            <Field label="Status">
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as DemoTxnStatus })}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </Field>
            <Field label="Scheduled Date">
              <TextInput type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            </Field>
            <Field label="Scheduled Time">
              <TextInput type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
            </Field>
            <div className="col-span-2">
              <Field label="UTR (optional — auto-generated when blank)">
                <TextInput
                  value={draft.ref}
                  onChange={(e) => setDraft({ ...draft, ref: e.target.value })}
                  placeholder="e.g. 819592614905"
                />
              </Field>
            </div>
            <Field label="Match Amount">
              <select
                value={draft.matchAmount ? "on" : "off"}
                onChange={(e) => setDraft({ ...draft, matchAmount: e.target.value === "on" })}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="on">Require amount to match</option>
                <option value="off">Ignore amount</option>
              </select>
            </Field>
            <Field label="Schedule Type">
              <select
                value={draft.scheduleType}
                onChange={(e) => setDraft({ ...draft, scheduleType: e.target.value as ScheduleType })}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="once">One-time</option>
                <option value="reusable">Reusable</option>
              </select>
            </Field>
            <div className="col-span-2">
              <Field label="Remarks (optional — left blank by default)">
                <TextInput value={draft.remark} onChange={(e) => setDraft({ ...draft, remark: e.target.value })} />
              </Field>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <PrimaryButton onClick={submit} disabled={saving} className="flex-1">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} {draft.id ? "Save Changes" : "Save Schedule"}
            </PrimaryButton>
            <button onClick={() => setDraft(null)} className="rounded-xl border border-border px-4 py-2 text-sm">Cancel</button>
          </div>
        </Card>
      ) : (
        <PrimaryButton onClick={openNew} className="mb-3">
          <Plus className="h-4 w-4" /> Add Scheduled Transaction
        </PrimaryButton>
      )}

      {/* List */}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No scheduled rules yet.</p>
      ) : (
        <div className="grid gap-2">
          {items.map((rec) => {
            const bank = getBank(rec.bankId);
            const working = busy === rec.id;
            return (
              <Card key={rec.id}>
                <div className="flex items-center gap-3">
                  <BankLogo bank={bank} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">{rec.holderName}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_CLASS[rec.status]}`}>
                        {STATUS_LABEL[rec.status]}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {SCHEDULE_TYPE_LABEL[rec.scheduleType]}
                      </span>
                      {rec.used && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600">USED</span>
                      )}
                      {!rec.active && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          Disabled
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {rec.upiId || `${rec.bankName} • ${maskAccount(rec.accountNumber)}${rec.ifsc ? ` • ${rec.ifsc}` : ""}`}
                      {rec.ref ? ` · UTR ${rec.ref}` : " · UTR auto"}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <CalendarClock className="h-3 w-3" />
                      {formatDateDMY(rec.at)} · {formatTimeHM(rec.at)}
                      {!rec.matchAmount && " · any amount"}
                    </div>
                  </div>
                  <div className="text-sm font-semibold">{formatINR(rec.amount)}</div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <DemoBadge />
                  <div className="ml-auto flex gap-1">
                    <button
                      onClick={() => setTesting(testing === rec.id ? null : rec.id)}
                      className="rounded-lg p-2 hover:bg-muted"
                      title="Test Match"
                    >
                      <Target className="h-4 w-4 text-muted-foreground" />
                    </button>
                    {rec.used && (
                      <button
                        onClick={() => act(rec.id, () => resetScheduledUsed(rec.id), "Rule reset")}
                        disabled={working}
                        className="rounded-lg p-2 hover:bg-muted"
                        title="Reset used"
                      >
                        <RotateCcw className="h-4 w-4 text-muted-foreground" />
                      </button>
                    )}
                    <button
                      onClick={() => openEdit(rec)}
                      className="rounded-lg p-2 hover:bg-muted"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </button>
                    <button
                      onClick={() => act(rec.id, () => duplicateScheduledTxn(rec.id), "Duplicated")}
                      disabled={working}
                      className="rounded-lg p-2 hover:bg-muted"
                      title="Duplicate"
                    >
                      <Copy className="h-4 w-4 text-muted-foreground" />
                    </button>
                    <button
                      onClick={() => act(rec.id, () => setScheduledActive(rec.id, !rec.active), rec.active ? "Disabled" : "Enabled")}
                      disabled={working}
                      className="rounded-lg p-2 hover:bg-muted"
                      title={rec.active ? "Disable" : "Enable"}
                    >
                      {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className={`h-4 w-4 ${rec.active ? "text-success" : "text-muted-foreground"}`} />}
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("Delete this scheduled rule?")) {
                          void act(rec.id, () => deleteScheduledTxn(rec.id), "Deleted");
                        }
                      }}
                      disabled={working}
                      className="rounded-lg p-2 text-destructive hover:bg-destructive/10"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {testing === rec.id && <TestMatch rule={rec} onClose={() => setTesting(null)} />}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
