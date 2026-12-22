import { Button } from "@/components/ui/button";

export function DesignerSaveBar({
  dirty,
  saving,
  canUndo,
  canRedo,
  onSave,
  onDiscard,
  onUndo,
  onRedo,
}: {
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const status = saving ? "Saving changes…" : dirty ? "Unsaved changes" : "All changes saved";
  return <div className="sticky bottom-0 z-40 -mx-4 mt-4 border-t border-border bg-background/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.12)] backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:mx-0 sm:rounded-t-xl sm:border-x">
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
      <p className={`mr-auto min-w-[130px] text-xs font-semibold ${dirty ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"}`} role="status" aria-live="polite" data-testid="designer-save-status">{status}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" aria-label="Undo" disabled={!canUndo || saving} onClick={onUndo}>Undo</Button>
        <Button type="button" variant="outline" size="sm" aria-label="Redo" disabled={!canRedo || saving} onClick={onRedo}>Redo</Button>
        <Button type="button" variant="outline" size="sm" disabled={!dirty || saving} onClick={onDiscard}>Discard Changes</Button>
        <Button type="button" size="sm" disabled={!dirty || saving} onClick={onSave}>{saving ? "Saving…" : "Save Changes"}</Button>
      </div>
    </div>
  </div>;
}