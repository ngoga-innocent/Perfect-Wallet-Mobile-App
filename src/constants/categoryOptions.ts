import {
  Baby,
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  PawPrint,
  Plane,
  ReceiptText,
  Shirt,
  ShoppingBag,
  Smartphone,
  Tag,
  UtensilsCrossed,
  Wifi,
  Zap,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import type { CategoryTransactionType } from "@/api/categoryApi";

export interface CategoryIconOption {
  key: string;
  label: string;
  Icon: LucideIcon;
}

/**
 * Icons are stored on the API as a stable string key, never as a component,
 * so the same category renders consistently on any client.
 */
export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { key: "tag", label: "General", Icon: Tag },
  { key: "shopping-bag", label: "Shopping", Icon: ShoppingBag },
  { key: "utensils", label: "Food", Icon: UtensilsCrossed },
  { key: "coffee", label: "Drinks", Icon: Coffee },
  { key: "car", label: "Transport", Icon: Car },
  { key: "fuel", label: "Fuel", Icon: Fuel },
  { key: "house", label: "Home", Icon: House },
  { key: "zap", label: "Utilities", Icon: Zap },
  { key: "wifi", label: "Internet", Icon: Wifi },
  { key: "smartphone", label: "Airtime", Icon: Smartphone },
  { key: "heart-pulse", label: "Health", Icon: HeartPulse },
  { key: "graduation-cap", label: "Education", Icon: GraduationCap },
  { key: "briefcase", label: "Business", Icon: Briefcase },
  { key: "banknote", label: "Income", Icon: Banknote },
  { key: "gift", label: "Gifts", Icon: Gift },
  { key: "plane", label: "Travel", Icon: Plane },
  { key: "shirt", label: "Clothing", Icon: Shirt },
  { key: "dumbbell", label: "Fitness", Icon: Dumbbell },
  { key: "paw-print", label: "Pets", Icon: PawPrint },
  { key: "baby", label: "Family", Icon: Baby },
  { key: "receipt", label: "Bills", Icon: ReceiptText },
  { key: "landmark", label: "Savings", Icon: Landmark },
];

export const DEFAULT_CATEGORY_ICON = "tag";
export const DEFAULT_CATEGORY_COLOR = "#0B5D4A";

export const CATEGORY_COLORS = [
  "#0B5D4A",
  "#0F766E",
  "#2563EB",
  "#4F46E5",
  "#7C3AED",
  "#DB2777",
  "#DC2626",
  "#C2410C",
  "#CA8A04",
  "#4D7C0F",
  "#0891B2",
  "#475569",
];

export const CATEGORY_TYPE_OPTIONS: {
  value: CategoryTransactionType;
  label: string;
}[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "both", label: "Both" },
];

export function getCategoryIcon(key?: string | null): LucideIcon {
  return (
    CATEGORY_ICON_OPTIONS.find((option) => option.key === key)?.Icon ?? Tag
  );
}

export function getCategoryColor(color?: string | null): string {
  return color || DEFAULT_CATEGORY_COLOR;
}

export function getCategoryTypeLabel(
  type: CategoryTransactionType | undefined,
): string {
  return (
    CATEGORY_TYPE_OPTIONS.find((option) => option.value === type)?.label ??
    "Both"
  );
}
