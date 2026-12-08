export const PHONE_PE_EDITOR_SCREENS = ["home", "history", "details", "success", "receipt", "navigation"] as const;
export type PhonePeEditorScreen = (typeof PHONE_PE_EDITOR_SCREENS)[number];

export const PHONE_PE_EDITOR_VIEWPORTS = ["smallMobile", "standardMobile", "largeMobile", "tablet", "desktop"] as const;
export type PhonePeEditorViewport = (typeof PHONE_PE_EDITOR_VIEWPORTS)[number];

export type PhonePeEditorElement = {
  label?: string;
  content?: string;
  x?: number;
  y?: number;
  xUnit?: "px" | "%";
  yUnit?: "px" | "%";
  width?: number;
  widthUnit?: "auto" | "px" | "%";
  height?: number;
  margin?: number;
  padding?: number;
  align?: "start" | "center" | "end" | "stretch";
  rotation?: number;
  zIndex?: number;
  visible?: boolean;
  locked?: boolean;
  duplicateCount?: number;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  shadow?: "none" | "sm" | "md" | "lg";
};

export type PhonePeEditorConfig = {
  version: 1;
  elements: Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>;
  overrides: Partial<Record<PhonePeEditorViewport, Partial<Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>>>>;
};

export type PhonePeEditorLayer = { id: string; label: string; kind: "section" | "text" | "content" };

export const PHONE_PE_EDITOR_LAYERS: Record<PhonePeEditorScreen, PhonePeEditorLayer[]> = {
  home: [
    { id: "home.hero", label: "Promotional header", kind: "section" },
    { id: "home.brand", label: "App name", kind: "text" },
    { id: "home.help", label: "Help shortcut", kind: "content" },
    { id: "home.eyebrow", label: "Header eyebrow", kind: "text" },
    { id: "home.title", label: "Header title", kind: "text" },
    { id: "home.subtitle", label: "Header subtitle", kind: "text" },
    { id: "home.heroButton", label: "Header button", kind: "text" },
    { id: "home.balanceLabel", label: "Demo balance notice", kind: "text" },
    { id: "home.search", label: "Search shortcut", kind: "content" },
    { id: "home.notifications", label: "Notifications shortcut", kind: "content" },
    { id: "home.transfers", label: "Money transfers", kind: "section" },
    { id: "home.transferActions", label: "Transfer shortcuts", kind: "content" },
    { id: "home.offers", label: "Featured offers", kind: "section" },
    { id: "home.promo", label: "Promotion card", kind: "content" },
    { id: "home.bills", label: "Recharge and bills", kind: "section" },
    { id: "home.loans", label: "Loans", kind: "section" },
    { id: "home.metals", label: "Metals", kind: "section" },
    { id: "home.disclosure", label: "Demo disclosure", kind: "text" },
  ],
  history: [
    { id: "history.heading", label: "History heading", kind: "text" },
    { id: "history.help", label: "Help shortcut", kind: "content" },
    { id: "history.statement", label: "Statement download", kind: "content" },
    { id: "history.search", label: "Search and filters", kind: "content" },
    { id: "history.notice", label: "Simulation notice", kind: "text" },
    { id: "history.transactions", label: "Transaction list", kind: "section" },
  ],
  details: [
    { id: "details.header", label: "Details header", kind: "section" },
    { id: "details.recipient", label: "Recipient and amount", kind: "content" },
    { id: "details.account", label: "Recipient account", kind: "content" },
    { id: "details.transfer", label: "Transfer details", kind: "content" },
    { id: "details.actions", label: "Transaction actions", kind: "content" },
    { id: "details.support", label: "Support information", kind: "content" },
    { id: "details.security", label: "Security information", kind: "content" },
    { id: "details.disclosure", label: "Simulation disclosure", kind: "text" },
  ],
  success: [
    { id: "success.banner", label: "Payment result header", kind: "section" },
    { id: "success.recipient", label: "Recipient and amount", kind: "content" },
    { id: "success.account", label: "Recipient account", kind: "content" },
    { id: "success.transfer", label: "Transfer details", kind: "content" },
    { id: "success.actions", label: "Transaction actions", kind: "content" },
    { id: "success.support", label: "Support information", kind: "content" },
    { id: "success.security", label: "Security information", kind: "content" },
    { id: "success.disclosure", label: "Simulation disclosure", kind: "text" },
  ],
  receipt: [
    { id: "receipt.card", label: "Receipt card", kind: "section" },
    { id: "receipt.header", label: "Receipt result and amount", kind: "content" },
    { id: "receipt.recipient", label: "Recipient bank details", kind: "content" },
    { id: "receipt.source", label: "Source bank details", kind: "content" },
    { id: "receipt.transaction", label: "Reference details", kind: "content" },
    { id: "receipt.disclosure", label: "Receipt simulation notice", kind: "text" },
  ],
  navigation: [
    { id: "navigation.bar", label: "Bottom navigation bar", kind: "section" },
    { id: "navigation.home", label: "Home tab", kind: "content" },
    { id: "navigation.search", label: "Search tab", kind: "content" },
    { id: "navigation.scan", label: "Scan tab", kind: "content" },
    { id: "navigation.alerts", label: "Alerts tab", kind: "content" },
    { id: "navigation.history", label: "History tab", kind: "content" },
  ],
};

export const DEFAULT_PHONE_PE_EDITOR: PhonePeEditorConfig = {
  version: 1,
  elements: { home: {}, history: {}, details: {}, success: {}, receipt: {}, navigation: {} },
  overrides: {},
};

const clamp = (value: unknown, min: number, max: number): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
const cleanColor = (value: unknown): string | undefined =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : undefined;
const PHONE_PE_EDITOR_FONT_KEYS = ["roboto", "manrope", "jakarta", "system"] as const;

function normalizeElement(value: unknown): PhonePeEditorElement {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const output: PhonePeEditorElement = {};
  if (typeof input.label === "string") output.label = input.label.slice(0, 72);
  if (typeof input.content === "string") output.content = input.content.slice(0, 220);
  for (const key of ["x", "y"] as const) {
    const number = clamp(input[key], -2000, 2000);
    if (number !== undefined) output[key] = number;
  }
  if (input.xUnit === "px" || input.xUnit === "%") output.xUnit = input.xUnit;
  if (input.yUnit === "px" || input.yUnit === "%") output.yUnit = input.yUnit;
  const width = clamp(input.width, 1, 2000);
  if (width !== undefined) output.width = width;
  if (input.widthUnit === "auto" || input.widthUnit === "px" || input.widthUnit === "%") output.widthUnit = input.widthUnit;
  for (const key of ["height", "margin", "padding", "borderRadius"] as const) {
    const number = clamp(input[key], 0, key === "height" ? 2400 : 160);
    if (number !== undefined) output[key] = number;
  }
  if (input.align === "start" || input.align === "center" || input.align === "end" || input.align === "stretch") output.align = input.align;
  const rotation = clamp(input.rotation, -180, 180);
  if (rotation !== undefined) output.rotation = rotation;
  const zIndex = clamp(input.zIndex, -50, 50);
  if (zIndex !== undefined) output.zIndex = zIndex;
  if (typeof input.visible === "boolean") output.visible = input.visible;
  if (typeof input.locked === "boolean") output.locked = input.locked;
  const duplicateCount = clamp(input.duplicateCount, 0, 5);
  if (duplicateCount !== undefined) output.duplicateCount = Math.floor(duplicateCount);
  const fontSize = clamp(input.fontSize, 10, 64);
  if (fontSize !== undefined) output.fontSize = fontSize;
  const fontWeight = clamp(input.fontWeight, 300, 900);
  if (fontWeight !== undefined) output.fontWeight = Math.round(fontWeight / 100) * 100;
  if (typeof input.fontFamily === "string" && PHONE_PE_EDITOR_FONT_KEYS.some((key) => key === input.fontFamily)) {
    output.fontFamily = input.fontFamily;
  }
  output.color = cleanColor(input.color);
  output.backgroundColor = cleanColor(input.backgroundColor);
  output.borderColor = cleanColor(input.borderColor);
  if (input.shadow === "none" || input.shadow === "sm" || input.shadow === "md" || input.shadow === "lg") output.shadow = input.shadow;
  return output;
}

function normalizeScreenMap(value: unknown): Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>> {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const screens = {} as Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>;
  for (const screen of PHONE_PE_EDITOR_SCREENS) {
    const raw = input[screen] && typeof input[screen] === "object" ? input[screen] as Record<string, unknown> : {};
    screens[screen] = Object.fromEntries(Object.entries(raw)
      .filter(([id]) => /^[a-z0-9.-]{1,64}$/i.test(id))
      .slice(0, 100)
      .map(([id, element]) => [id, normalizeElement(element)]));
  }
  return screens;
}

export function normalizePhonePeEditor(value?: unknown): PhonePeEditorConfig {
  const input = value && typeof value === "object" ? value as Partial<PhonePeEditorConfig> : {};
  const overrides: PhonePeEditorConfig["overrides"] = {};
  for (const viewport of PHONE_PE_EDITOR_VIEWPORTS) {
    const screenData = input.overrides?.[viewport];
    if (screenData) overrides[viewport] = normalizeScreenMap(screenData);
  }
  return { version: 1, elements: normalizeScreenMap(input.elements), overrides };
}

export function resolvePhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorElement {
  const base = config.elements[screen]?.[id] ?? {};
  const override = viewport ? config.overrides[viewport]?.[screen]?.[id] : undefined;
  return { ...base, ...override };
}

export function setPhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  patch: Partial<PhonePeEditorElement>,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorConfig {
  if (!PHONE_PE_EDITOR_LAYERS[screen].some((layer) => layer.id === id) && !/^(home|history|details|success|receipt|navigation)\.[a-z0-9.-]+--copy-[1-5]$/i.test(id)) return config;
  const normalizedPatch = normalizeElement({ ...resolvePhonePeEditorElement(config, screen, id, viewport), ...patch });
  if (viewport) {
    const current = config.overrides[viewport] ?? {};
    const screenMap = current[screen] ?? {};
    return { ...config, overrides: { ...config.overrides, [viewport]: { ...current, [screen]: { ...screenMap, [id]: normalizedPatch } } } };
  }
  return { ...config, elements: { ...config.elements, [screen]: { ...config.elements[screen], [id]: normalizedPatch } } };
}

export function removePhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorConfig {
  const target = viewport ? config.overrides[viewport]?.[screen] : config.elements[screen];
  if (!target || !(id in target)) return config;
  const nextMap = { ...target };
  delete nextMap[id];
  if (viewport) {
    const viewportMap = config.overrides[viewport] ?? {};
    return { ...config, overrides: { ...config.overrides, [viewport]: { ...viewportMap, [screen]: nextMap } } };
  }
  return { ...config, elements: { ...config.elements, [screen]: nextMap } };
}