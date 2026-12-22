export type DesignerHistory<T> = {
  past: T[];
  future: T[];
};

export type DesignerHistoryResult<T> = {
  history: DesignerHistory<T>;
  value: T;
};

export function recordDesignerSnapshot<T>(history: DesignerHistory<T>, current: T, limit = 40): DesignerHistory<T> {
  const maximum = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 40;
  return {
    past: [...history.past.slice(Math.max(0, history.past.length - (maximum - 1))), current],
    future: [],
  };
}

export function undoDesignerSnapshot<T>(history: DesignerHistory<T>, current: T): DesignerHistoryResult<T> | null {
  const value = history.past.at(-1);
  if (value === undefined) return null;
  return {
    history: { past: history.past.slice(0, -1), future: [...history.future, current] },
    value,
  };
}

export function redoDesignerSnapshot<T>(history: DesignerHistory<T>, current: T): DesignerHistoryResult<T> | null {
  const value = history.future.at(-1);
  if (value === undefined) return null;
  return {
    history: { past: [...history.past, current], future: history.future.slice(0, -1) },
    value,
  };
}