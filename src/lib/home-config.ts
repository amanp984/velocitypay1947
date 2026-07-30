/**
 * Home Screen configuration model. Everything on the Home page is driven
 * from this config — layout preset, section groups, item order, labels,
 * icons and visibility. Admins edit it in the Appearance panel; nothing
 * else in the app depends on it.
 */
import {
  QrCode,
  UserPlus,
  Landmark,
  Wallet,
  Smartphone,
  CreditCard,
  Lightbulb,
  Calendar,
  Plane,
  Train,
  Bus,
  Hotel,
  Receipt,
  Gift,
  Coins,
  Bell,
  Search,
  Send,
  ArrowLeftRight,
  PiggyBank,
  ShieldCheck,
  Zap,
  Sparkles,
  Star,
  Ticket,
  type LucideIcon,
} from "lucide-react";

export type HomeLayout = "interface1" | "interface2" | "interface3" | "interface4";

export type HomeItem = {
  id: string;        // stable id — never rename
  label: string;     // editable
  icon: string;      // key into ICON_CATALOG
  to: string;        // route
  enabled: boolean;
};

export type HomeGroup = {
  id: string;         // stable
  label: string;      // editable
  enabled: boolean;
  actionLabel?: string;
  actionTo?: string;
  items: HomeItem[];
};

export type HomeConfig = {
  layout: HomeLayout;
  showHeaderSearch: boolean;
  showHeaderBell: boolean;
  showPromoChips: boolean;
  promoChips: string[];
  greeting: string;
  userName: string;
  groups: HomeGroup[];
};

export const ICON_CATALOG: Record<string, LucideIcon> = {
  QrCode, UserPlus, Landmark, Wallet, Smartphone, CreditCard, Lightbulb,
  Calendar, Plane, Train, Bus, Hotel, Receipt, Gift, Coins, Bell, Search,
  Send, ArrowLeftRight, PiggyBank, ShieldCheck, Zap, Sparkles, Star, Ticket,
};

export const ICON_KEYS = Object.keys(ICON_CATALOG);

export function iconFor(name: string): LucideIcon {
  return ICON_CATALOG[name] ?? Wallet;
}

export const DEFAULT_HOME_CONFIG: HomeConfig = {
  layout: "interface1",
  showHeaderSearch: true,
  showHeaderBell: true,
  showPromoChips: true,
  promoChips: ["Pocket Money", "Cashback & Offers", "UPI Lite", "Rewards"],
  greeting: "Welcome back",
  userName: "Rahul",
  groups: [
    {
      id: "transfer",
      label: "UPI Money Transfer",
      enabled: true,
      items: [
        { id: "scan",     label: "Scan any QR",       icon: "QrCode",    to: "/scan",             enabled: true },
        { id: "payany",   label: "Pay Anyone",        icon: "UserPlus",  to: "/pay-anyone",       enabled: true },
        { id: "tobank",   label: "To Bank & Self A/c", icon: "Landmark", to: "/to-bank",          enabled: true },
        { id: "manage",   label: "Manage Accounts",   icon: "Wallet",    to: "/manage-accounts",  enabled: true },
        { id: "balance",  label: "Balance & History", icon: "Coins",     to: "/balance",          enabled: true },
      ],
    },
    {
      id: "bills",
      label: "Recharge & Bills",
      enabled: true,
      actionLabel: "View More",
      actionTo: "/recharge",
      items: [
        { id: "mobile",  label: "Mobile Recharge",   icon: "Smartphone", to: "/recharge", enabled: true },
        { id: "cc",      label: "Credit Card Bill",  icon: "CreditCard", to: "/recharge", enabled: true },
        { id: "elec",    label: "Electricity Bill",  icon: "Lightbulb",  to: "/recharge", enabled: true },
        { id: "emi",     label: "Loan EMI Payment",  icon: "Calendar",   to: "/recharge", enabled: true },
      ],
    },
    {
      id: "travel",
      label: "Travel & Tickets",
      enabled: true,
      items: [
        { id: "flight",  label: "Flight", icon: "Plane", to: "/travel", enabled: true },
        { id: "train",   label: "Train",  icon: "Train", to: "/travel", enabled: true },
        { id: "bus",     label: "Bus",    icon: "Bus",   to: "/travel", enabled: true },
        { id: "hotel",   label: "Hotels", icon: "Hotel", to: "/travel", enabled: true },
        { id: "metro",   label: "Mumbai Metro", icon: "Train", to: "/travel", enabled: true },
        { id: "pass",    label: "Travel Pass",  icon: "Ticket", to: "/travel", enabled: true },
      ],
    },
  ],
};

/** Merge a stored HomeConfig with defaults so old rows still get new fields. */
export function normalizeHomeConfig(input: Partial<HomeConfig> | null | undefined): HomeConfig {
  if (!input) return DEFAULT_HOME_CONFIG;
  return {
    layout: (input.layout as HomeLayout) || DEFAULT_HOME_CONFIG.layout,
    showHeaderSearch: input.showHeaderSearch ?? DEFAULT_HOME_CONFIG.showHeaderSearch,
    showHeaderBell: input.showHeaderBell ?? DEFAULT_HOME_CONFIG.showHeaderBell,
    showPromoChips: input.showPromoChips ?? DEFAULT_HOME_CONFIG.showPromoChips,
    promoChips: Array.isArray(input.promoChips) ? input.promoChips : DEFAULT_HOME_CONFIG.promoChips,
    greeting: input.greeting || DEFAULT_HOME_CONFIG.greeting,
    userName: input.userName || DEFAULT_HOME_CONFIG.userName,
    groups: Array.isArray(input.groups) && input.groups.length
      ? input.groups.map((g) => ({
          id: g.id,
          label: g.label ?? "",
          enabled: g.enabled ?? true,
          actionLabel: g.actionLabel,
          actionTo: g.actionTo,
          items: Array.isArray(g.items)
            ? g.items.map((i) => ({
                id: i.id,
                label: i.label ?? "",
                icon: i.icon || "Wallet",
                to: i.to || "/",
                enabled: i.enabled ?? true,
              }))
            : [],
        }))
      : DEFAULT_HOME_CONFIG.groups,
  };
}
