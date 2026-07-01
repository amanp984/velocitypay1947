import { useState } from "react";
import { Search, Upload, Loader2, Check, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useBanks, type BankRow } from "@/lib/upi-store";
import { adminUpdateBank } from "@/lib/admin.functions";
import { fileToCompressedDataUrl } from "@/lib/image-compress";
import { BankLogo } from "@/components/upi/BankLogo";
import { Card, SectionTitle, TextInput, PrimaryButton } from "./ui";

export function BankManager() {
  const banks = useBanks();
  const update = useServerFn(adminUpdateBank);
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [preview, setPreview] = useState<Record<string, string>>({});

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
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(null);
    }
  };

  const toggleActive = async (bank: BankRow) => {
    try {
      await update({ data: { id: bank.id, patch: { is_active: !bank.isActive } } });
      toast.success(bank.isActive ? "Deactivated" : "Activated");
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div>
      <SectionTitle title="Bank Database & Logo Manager" subtitle={`${banks.length} banks · search, edit, upload logos, activate`} />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <TextInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search banks…"
          className="pl-9"
        />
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
                  <div className="text-xs text-muted-foreground">{bank.short} · {bank.category}</div>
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
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
