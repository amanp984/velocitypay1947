import { useMemo, useState } from "react";
import { GripVertical, Plus, Trash2, Eye, EyeOff } from "lucide-react";
import { Card, SectionTitle, Field, TextInput, PrimaryButton } from "./ui";
import {
  BALANCE_TEMPLATES,
  HISTORY_TEMPLATES,
  POPUP_TEMPLATES,
  type BannerConfig,
  type ScheduledConfig,
  type ScheduledRule,
  type ScreensConfig,
  type SectionItem,
  type TxnOutcome,
} from "@/lib/screen-config";
import type { AppSettings } from "@/lib/app-settings";
import type { MyAccount, Transaction } from "@/lib/upi-store";
import { BalanceScreenRenderer } from "@/routes/balance";
import { HistoryScreenRenderer } from "@/routes/history.index";
import { TransferAnimation } from "@/components/upi/TransferAnimation";

type Tab = "balance" | "history" | "popup" | "banner" | "scheduled";

const TABS: { key: Tab; label: string }[] = [
  { key: "balance", label: "Balance" },
  { key: "history", label: "History" },
  { key: "popup", label: "Payment Popup" },
  { key: "banner", label: "Promo Banner" },
  { key: "scheduled", label: "Scheduled" },
];

const OUTCOMES: TxnOutcome[] = ["success", "pending", "processing", "failed"];

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 rounded-lg border border-border bg-background"
        />
        <TextInput value={value} placeholder="auto" onChange={(e) => onChange(e.target.value)} />
      </div>
    </Field>
  );
}

/** Drag-to-reorder list of toggleable sections. */
function SectionList({ items, onChange }: { items: SectionItem[]; onChange: (next: SectionItem[]) => void }) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row);
    onChange(next);
  };

  return (
    <ul className="space-y-2">
      {items.map((s, i) => (
        <li
          key={s.id}
          draggable
          onDragStart={() => setDragIndex(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragIndex !== null) move(dragIndex, i);
            setDragIndex(null);
          }}
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
            dragIndex === i ? "border-primary bg-primary/5" : "border-border"
          }`}
        >
          <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
          <span className="flex-1 text-sm font-medium">{s.label}</span>
          <button
            onClick={() => onChange(items.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)))}
            className="text-muted-foreground"
            aria-label={s.enabled ? `Hide ${s.label}` : `Show ${s.label}`}
          >
            {s.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 opacity-50" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-[320px] overflow-hidden rounded-[2rem] border-4 border-foreground/80 bg-background shadow-card">
      <div className="max-h-[560px] overflow-y-auto">{children}</div>
    </div>
  );
}

/**
 * Interface Designer: templates, labels, colors, section ordering and the
 * promotional banner / scheduled-outcome rules — with a live phone preview.
 */
export function InterfaceDesigner({
  settings,
  onChange,
}: {
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
}) {
  const [tab, setTab] = useState<Tab>("balance");
  const screens = settings.screens;
  const banner = settings.banner;
  const scheduled = settings.scheduled;

  const setScreens = (patch: Partial<ScreensConfig>) => onChange({ screens: { ...screens, ...patch } });
  const setLabel = (k: keyof ScreensConfig["labels"], v: string) =>
    setScreens({ labels: { ...screens.labels, [k]: v } });
  const setColor = (k: keyof ScreensConfig["colors"], v: string) =>
    setScreens({ colors: { ...screens.colors, [k]: v } });
  const setBanner = (patch: Partial<BannerConfig>) => onChange({ banner: { ...banner, ...patch } });
  const setScheduled = (patch: Partial<ScheduledConfig>) => onChange({ scheduled: { ...scheduled, ...patch } });

  const sampleAccount: MyAccount = useMemo(
    () => ({
      id: "preview",
      bankId: "federal-bank",
      bankName: "Federal Bank",
      accountNumber: "1234567890",
      holderName: "Aarav Sharma",
      upiId: "aarav@upi",
      balance: 128499,
      isPrimary: true,
      createdAt: Date.now(),
    }) as MyAccount,
    [],
  );

  const sampleTxns: Transaction[] = useMemo(() => {
    const base = {
      bankId: "hdfc-bank",
      bankName: "HDFC Bank",
      accountNumber: "1234567890",
      type: "sent" as const,
      note: "",
      fromBankId: "federal-bank",
      fromBankName: "Federal Bank",
      fromAccountMasked: "xx4321",
    };
    return [
      { ...base, id: "p1", beneficiaryName: "Anjali Sarees", upiId: "anjali@upi", amount: 12499, utr: "412345678901", txnId: "412345678901", status: "success", createdAt: Date.now() - 3600_000 },
      { ...base, id: "p2", beneficiaryName: "Rahul Sharma", upiId: "rahul@upi", amount: 2500, utr: "412345678902", txnId: "412345678902", status: "pending", createdAt: Date.now() - 86_400_000 },
      { ...base, id: "p3", beneficiaryName: "Zomato", upiId: "zomato@upi", amount: 480, utr: "412345678903", txnId: "412345678903", status: "failed", createdAt: Date.now() - 172_800_000 },
    ] as Transaction[];
  }, []);

  const preview =
    tab === "history" ? (
      <HistoryScreenRenderer settings={settings} txns={sampleTxns} previewMode />
    ) : tab === "popup" ? (
      <div className="relative h-[520px]">
        <TransferAnimation senderName="Aarav Sharma" receiverName="Anjali Sarees" phase="transfer" screens={screens} />
      </div>
    ) : (
      <BalanceScreenRenderer settings={settings} account={sampleAccount} txns={sampleTxns} previewMode />
    );

  const addSlide = () =>
    setBanner({
      slides: [
        ...banner.slides,
        { id: `s${Date.now()}`, imageUrl: "", title: "New banner", subtitle: "", bg: "#1f6e57" },
      ],
    });

  const addRule = () =>
    setScheduled({
      enabled: true,
      rules: [
        ...scheduled.rules,
        {
          id: `r${Date.now()}`,
          enabled: true,
          label: "New rule",
          matchName: "",
          matchUpi: "",
          matchAccount: "",
          minAmount: null,
          maxAmount: null,
          outcome: "pending",
          note: "",
          once: true,
        } as ScheduledRule,
      ],
    });

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Interface Designer"
        subtitle="Templates, labels, colors, section order, banners and scheduled outcomes — with live preview."
      />

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl border px-3 py-2 text-sm font-medium ${
              tab === t.key ? "border-primary bg-primary/5 text-primary" : "border-border"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {tab === "balance" && (
            <>
              <Card>
                <p className="mb-2 text-sm font-medium">Balance template</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {BALANCE_TEMPLATES.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setScreens({ balanceTemplate: t.key })}
                      className={`rounded-xl border px-3 py-3 text-left ${
                        screens.balanceTemplate === t.key ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                      }`}
                    >
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-[11px] text-muted-foreground">{t.hint}</div>
                    </button>
                  ))}
                </div>
              </Card>
              <Card>
                <p className="mb-2 text-sm font-medium">Page name &amp; labels</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Page title"><TextInput value={screens.labels.balanceTitle} onChange={(e) => setLabel("balanceTitle", e.target.value)} /></Field>
                  <Field label="Balance caption"><TextInput value={screens.labels.balanceCardLabel} onChange={(e) => setLabel("balanceCardLabel", e.target.value)} /></Field>
                  <Field label="Recent section title"><TextInput value={screens.labels.recentTitle} onChange={(e) => setLabel("recentTitle", e.target.value)} /></Field>
                  <Field label="View all link"><TextInput value={screens.labels.viewAll} onChange={(e) => setLabel("viewAll", e.target.value)} /></Field>
                  <Field label="Manage accounts link"><TextInput value={screens.labels.manageAccounts} onChange={(e) => setLabel("manageAccounts", e.target.value)} /></Field>
                </div>
              </Card>
              <Card>
                <p className="mb-2 text-sm font-medium">Balance card colors</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <ColorField label="Gradient from" value={screens.colors.balanceFrom} onChange={(v) => setColor("balanceFrom", v)} />
                  <ColorField label="Gradient to" value={screens.colors.balanceTo} onChange={(v) => setColor("balanceTo", v)} />
                  <ColorField label="Text" value={screens.colors.balanceText} onChange={(v) => setColor("balanceText", v)} />
                </div>
              </Card>
              <Card>
                <p className="mb-2 text-sm font-medium">Sections (drag to reorder)</p>
                <SectionList items={screens.balanceSections} onChange={(v) => setScreens({ balanceSections: v })} />
              </Card>
            </>
          )}

          {tab === "history" && (
            <>
              <Card>
                <p className="mb-2 text-sm font-medium">History template</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {HISTORY_TEMPLATES.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setScreens({ historyTemplate: t.key })}
                      className={`rounded-xl border px-3 py-3 text-left ${
                        screens.historyTemplate === t.key ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                      }`}
                    >
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-[11px] text-muted-foreground">{t.hint}</div>
                    </button>
                  ))}
                </div>
              </Card>
              <Card>
                <p className="mb-2 text-sm font-medium">Labels</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Page title"><TextInput value={screens.labels.historyTitle} onChange={(e) => setLabel("historyTitle", e.target.value)} /></Field>
                  <Field label="Search placeholder"><TextInput value={screens.labels.searchPlaceholder} onChange={(e) => setLabel("searchPlaceholder", e.target.value)} /></Field>
                  <Field label="More details label"><TextInput value={screens.labels.moreDetails} onChange={(e) => setLabel("moreDetails", e.target.value)} /></Field>
                  <Field label="Hide details label"><TextInput value={screens.labels.lessDetails} onChange={(e) => setLabel("lessDetails", e.target.value)} /></Field>
                </div>
              </Card>
              <Card>
                <p className="mb-2 text-sm font-medium">Sections (drag to reorder)</p>
                <SectionList items={screens.historySections} onChange={(v) => setScreens({ historySections: v })} />
              </Card>
            </>
          )}

          {tab === "popup" && (
            <>
              <Card>
                <p className="mb-2 text-sm font-medium">PIN payment popup template</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {POPUP_TEMPLATES.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setScreens({ popupTemplate: t.key })}
                      className={`rounded-xl border px-3 py-3 text-left ${
                        screens.popupTemplate === t.key ? "border-primary bg-primary/5" : "border-border hover:bg-muted"
                      }`}
                    >
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-[11px] text-muted-foreground">{t.hint}</div>
                    </button>
                  ))}
                </div>
              </Card>
              <Card>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Waiting title"><TextInput value={screens.labels.popupWaitTitle} onChange={(e) => setLabel("popupWaitTitle", e.target.value)} /></Field>
                  <Field label="Waiting subtitle"><TextInput value={screens.labels.popupWaitSubtitle} onChange={(e) => setLabel("popupWaitSubtitle", e.target.value)} /></Field>
                  <Field label="Success title"><TextInput value={screens.labels.popupSuccessTitle} onChange={(e) => setLabel("popupSuccessTitle", e.target.value)} /></Field>
                  <ColorField label="Popup background" value={screens.colors.popupBg} onChange={(v) => setColor("popupBg", v)} />
                  <ColorField label="Popup accent" value={screens.colors.popupAccent} onChange={(v) => setColor("popupAccent", v)} />
                </div>
              </Card>
            </>
          )}

          {tab === "banner" && (
            <>
              <Card>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={banner.enabled} onChange={(e) => setBanner({ enabled: e.target.checked })} />
                    Banner enabled
                  </label>
                  <Field label="Rotation interval (ms)">
                    <TextInput type="number" value={banner.intervalMs} onChange={(e) => setBanner({ intervalMs: Number(e.target.value) || 3000 })} />
                  </Field>
                  <Field label="Height (px)">
                    <TextInput type="number" value={banner.height} onChange={(e) => setBanner({ height: Number(e.target.value) || 132 })} />
                  </Field>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={banner.showOnBalance} onChange={(e) => setBanner({ showOnBalance: e.target.checked })} /> Balance</label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={banner.showOnHistory} onChange={(e) => setBanner({ showOnHistory: e.target.checked })} /> History</label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={banner.showOnDetails} onChange={(e) => setBanner({ showOnDetails: e.target.checked })} /> Details</label>
                  </div>
                </div>
              </Card>
              <Card>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-medium">Slides</p>
                  <PrimaryButton onClick={addSlide}><Plus className="h-4 w-4" /> Add slide</PrimaryButton>
                </div>
                <div className="space-y-3">
                  {banner.slides.map((s, i) => (
                    <div key={s.id} className="rounded-xl border border-border p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">Slide {i + 1}</span>
                        <button onClick={() => setBanner({ slides: banner.slides.filter((x) => x.id !== s.id) })} className="text-destructive" aria-label="Remove slide">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Title"><TextInput value={s.title} onChange={(e) => setBanner({ slides: banner.slides.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })} /></Field>
                        <Field label="Subtitle"><TextInput value={s.subtitle} onChange={(e) => setBanner({ slides: banner.slides.map((x) => (x.id === s.id ? { ...x, subtitle: e.target.value } : x)) })} /></Field>
                        <Field label="Image URL"><TextInput value={s.imageUrl} placeholder="https://…" onChange={(e) => setBanner({ slides: banner.slides.map((x) => (x.id === s.id ? { ...x, imageUrl: e.target.value } : x)) })} /></Field>
                        <ColorField label="Background" value={s.bg} onChange={(v) => setBanner({ slides: banner.slides.map((x) => (x.id === s.id ? { ...x, bg: v } : x)) })} />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {tab === "scheduled" && (
            <>
              <Card>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={scheduled.enabled} onChange={(e) => setScheduled({ enabled: e.target.checked })} />
                  Enable scheduled outcomes
                </label>
                <p className="mt-1 text-xs text-muted-foreground">
                  The next payment matching a rule is recorded with the chosen status. Payment logic is unchanged.
                </p>
              </Card>
              <Card>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-medium">Rules</p>
                  <PrimaryButton onClick={addRule}><Plus className="h-4 w-4" /> Add rule</PrimaryButton>
                </div>
                <div className="space-y-3">
                  {scheduled.rules.length === 0 && <p className="text-sm text-muted-foreground">No rules yet.</p>}
                  {scheduled.rules.map((r) => {
                    const patch = (p: Partial<ScheduledRule>) =>
                      setScheduled({ rules: scheduled.rules.map((x) => (x.id === r.id ? { ...x, ...p } : x)) });
                    return (
                      <div key={r.id} className="rounded-xl border border-border p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-sm font-medium">
                            <input type="checkbox" checked={r.enabled} onChange={(e) => patch({ enabled: e.target.checked })} />
                            Active
                          </label>
                          <button onClick={() => setScheduled({ rules: scheduled.rules.filter((x) => x.id !== r.id) })} className="text-destructive" aria-label="Remove rule">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="Rule name"><TextInput value={r.label} onChange={(e) => patch({ label: e.target.value })} /></Field>
                          <Field label="Outcome">
                            <select
                              value={r.outcome}
                              onChange={(e) => patch({ outcome: e.target.value as TxnOutcome })}
                              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                            >
                              {OUTCOMES.map((o) => (
                                <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>
                              ))}
                            </select>
                          </Field>
                          <Field label="Match receiver name contains"><TextInput value={r.matchName} onChange={(e) => patch({ matchName: e.target.value })} /></Field>
                          <Field label="Match UPI ID"><TextInput value={r.matchUpi} onChange={(e) => patch({ matchUpi: e.target.value })} /></Field>
                          <Field label="Match account ends with"><TextInput value={r.matchAccount} onChange={(e) => patch({ matchAccount: e.target.value })} /></Field>
                          <Field label="Note / reason"><TextInput value={r.note} onChange={(e) => patch({ note: e.target.value })} /></Field>
                          <Field label="Min amount"><TextInput type="number" value={r.minAmount ?? ""} onChange={(e) => patch({ minAmount: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
                          <Field label="Max amount"><TextInput type="number" value={r.maxAmount ?? ""} onChange={(e) => patch({ maxAmount: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
                        </div>
                        <label className="mt-3 flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={r.once} onChange={(e) => patch({ once: e.target.checked })} />
                          Apply only once, then disable
                        </label>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <p className="mb-2 text-sm font-medium">Live preview</p>
          <Phone>{preview}</Phone>
        </div>
      </div>
    </div>
  );
}
