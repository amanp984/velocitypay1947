import { useState } from "react";
import { Search, Upload, Loader2, Check, X, Plus, Pencil, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useBanks, type BankRow } from "@/lib/upi-store";
import { adminUpdateBank, adminCreateBank, adminDeleteBank } from "@/lib/admin.functions";
import { fileToCompressedDataUrl } from "@/lib/image-compress";
import { BankLogo } from "@/components/upi/BankLogo";
import { Card, SectionTitle, TextInput, PrimaryButton, Field } from "./ui";

const BANK_TYPES = [
  "Public Sector",
  "Private Sector",
  "Small Finance",
  "Payments Bank",
  "Foreign Bank",
  "Co-operative Bank",
  "Rural Bank",
];

type Draft = {
  id: string;
  bank_name: string;
  short: string;
  category: string;
  logo_url: string;
  is_active: boolean;
};

const EMPTY: Draft = { id: "", bank_name: "", short: "", category: "Private Sector", logo_url: "", is_active: true };

export function BankManager() {
  const banks = useBanks();
  const update = useServerFn(adminUpdateBank);
  const create = useServerFn(adminCreateBank);
  const del = useServerFn(adminDeleteBank);
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [preview, setPreview] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<{ mode: "add" | "edit"; draft: Draft } | null>(null);

  const filtered = banks.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q.toLowerCase()) ||
      b.short.toLowerCase().includes(q.toLowerCase()) ||
      b.category.toLowerCase().includes(q.toLowerCase()),
  );

  const onPick = async (bank: BankRow, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setPreview((p) => ({ ...p, [bank.id]: dataUrl }));
    } catch {
      toast.error("Could not read image");
    }
  };

  const saveLogo = async (bank: BankRow) => {
    const logo = preview[bank.id];
    if (!logo) return;
    setSaving(bank.id);
    try {
      await update({ data: { id: bank.id, patch: { logo_url: logo } } });
      setPreview((p) => {
        const n = { ...p };
        delete n[bank.id];
        return n;
      });
      toast.success(`${bank.name} logo updated`);
    } catch (e) {
      toast.error(`Update failed: ${(e as Error).message}`);
    } finally {
      setSaving(null);
    }
  };

  const toggleActive = async (bank: BankRow) => {
    try {
      await update({ data: { id: bank.id, patch: { is_active: !bank.isActive } } });
      toast.success(bank.isActive ? "Deactivated" : "Activated");
    } catch (e) {
      toast.error(`Update failed: ${(e as Error).message}`);
    }
  };

  const openAdd = () => setModal({ mode: "add", draft: { ...EMPTY } });
  const openEdit = (b: BankRow) =>
    setModal({
      mode: "edit",
      draft: {
        id: b.id,
        bank_name: b.name,
        short: b.short,
        category: b.category,
        logo_url: b.logoUrl ?? "",
        is_active: b.isActive,
      },
    });

  const removeBank = async (b: BankRow) => {
    if (!confirm(`Delete ${b.name}? This cannot be undone.`)) return;
    try {
      await del({ data: { id: b.id } });
      toast.success(`${b.name} deleted`);
    } catch (e) {
      toast.error(`Delete failed: ${(e as Error).message}`);
    }
  };

  const submitModal = async () => {
    if (!modal) return;
    const d = modal.draft;
    if (!d.bank_name.trim() || !d.short.trim()) {
      toast.error("Bank name and short name are required");
      return;
    }
    setSaving("modal");
    try {
      if (modal.mode === "add") {
        const id = (d.id.trim() || d.short.trim().toLowerCase().replace(/[^a-z0-9]/g, "-")).slice(0, 40);
        await create({
          data: {
            id,
            bank_name: d.bank_name.trim(),
            short: d.short.trim().toUpperCase(),
            category: d.category,
            logo_url: d.logo_url || undefined,
            is_active: d.is_active,
          },
        });
        toast.success(`${d.bank_name} added`);
      } else {
        await update({
          data: {
            id: d.id,
            patch: {
              bank_name: d.bank_name.trim(),
              short: d.short.trim().toUpperCase(),
              category: d.category,
              logo_url: d.logo_url || null,
              is_active: d.is_active,
            },
          },
        });
        toast.success(`${d.bank_name} updated`);
      }
      setModal(null);
    } catch (e) {
      toast.error(`Save failed: ${(e as Error).message}`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <SectionTitle title="Bank Database & Logo Manager" subtitle={`${banks.length} banks · search, edit, upload logos, activate`} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, short, or type…"
            className="pl-9"
          />
        </div>
        <PrimaryButton onClick={openAdd} className="shrink-0">
          <Plus className="h-4 w-4" /> Add Bank
        </PrimaryButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((bank) => {
          const shown = preview[bank.id];
          return (
            <Card key={bank.id} className={bank.isActive ? "" : "opacity-60"}>
              <div className="flex items-center gap-3">
                {shown ? (
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-border bg-white grid place-items-center">
                    <img src={shown} alt="preview" className="h-full w-full object-contain" />
                  </span>
                ) : (
                  <BankLogo bank={{ name: bank.name, short: bank.short, color: bank.color, logoUrl: bank.logoUrl ?? "" }} size="lg" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{bank.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{bank.short} · {bank.category}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                  <Upload className="h-3.5 w-3.5" /> {bank.logoUrl || shown ? "Replace" : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onPick(bank, e.target.files?.[0])}
                  />
                </label>
                {shown && (
                  <PrimaryButton onClick={() => saveLogo(bank)} disabled={saving === bank.id} className="px-3 py-1.5 text-xs">
                    {saving === bank.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save
                  </PrimaryButton>
                )}
                <button
                  onClick={() => toggleActive(bank)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                    bank.isActive
                      ? "bg-success/15 text-success"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {bank.isActive ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  {bank.isActive ? "Active" : "Inactive"}
                </button>
                <button
                  onClick={() => openEdit(bank)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => removeBank(bank)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {modal && (
        <BankModal
          mode={modal.mode}
          draft={modal.draft}
          saving={saving === "modal"}
          onChange={(d) => setModal({ ...modal, draft: d })}
          onCancel={() => setModal(null)}
          onSave={submitModal}
        />
      )}
    </div>
  );
}

function BankModal({
  mode,
  draft,
  saving,
  onChange,
  onCancel,
  onSave,
}: {
  mode: "add" | "edit";
  draft: Draft;
  saving: boolean;
  onChange: (d: Draft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const pickLogo = async (file?: File) => {
    if (!file) return;
    try {
      const url = await fileToCompressedDataUrl(file);
      onChange({ ...draft, logo_url: url });
    } catch {
      toast.error("Could not read image");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onCancel}>
      <div
        className="w-full max-w-md rounded-2xl bg-card p-5 shadow-lg max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold">{mode === "add" ? "Add New Bank" : "Edit Bank"}</h3>
          <button onClick={onCancel} className="rounded-full p-1 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <Field label="Bank Name">
            <TextInput
              value={draft.bank_name}
              onChange={(e) => onChange({ ...draft, bank_name: e.target.value })}
              placeholder="Axis Bank"
            />
          </Field>
          <Field label="Short Name">
            <TextInput
              value={draft.short}
              onChange={(e) => onChange({ ...draft, short: e.target.value.toUpperCase() })}
              placeholder="AXIS"
              maxLength={12}
            />
          </Field>
          {mode === "add" && (
            <Field label="Bank ID (optional — auto-generated from short name)">
              <TextInput
                value={draft.id}
                onChange={(e) => onChange({ ...draft, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
                placeholder="axis"
              />
            </Field>
          )}
          <Field label="Bank Type">
            <select
              value={draft.category}
              onChange={(e) => onChange({ ...draft, category: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {BANK_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Bank Logo">
            <div className="flex items-center gap-3">
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border bg-white grid place-items-center">
                {draft.logo_url ? (
                  <img src={draft.logo_url} alt="logo preview" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs text-muted-foreground">Preview</span>
                )}
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5" /> Choose Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => pickLogo(e.target.files?.[0])} />
              </label>
              {draft.logo_url && (
                <button
                  onClick={() => onChange({ ...draft, logo_url: "" })}
                  className="text-xs text-muted-foreground underline"
                >
                  Remove
                </button>
              )}
            </div>
          </Field>
          <Field label="Status">
            <div className="flex gap-2">
              {[
                { on: true, label: "Active" },
                { on: false, label: "Inactive" },
              ].map((s) => (
                <button
                  key={s.label}
                  onClick={() => onChange({ ...draft, is_active: s.on })}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium ${
                    draft.is_active === s.on
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <PrimaryButton onClick={onSave} disabled={saving} className="flex-1">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
