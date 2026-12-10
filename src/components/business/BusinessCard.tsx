import { Building2, ChevronRight } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";

import type { Business } from "@/api/businessApi";
import Text from "@/components/ui/Text/Text";
import { useTheme } from "@/hooks/use-theme";

interface BusinessCardProps {
  business: Business;
  onPress?: () => void;
}

const formatMoney = (value: string) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function BusinessCard({
  business,
  onPress,
}: BusinessCardProps) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className="flex-row items-center px-4 py-4"
      accessibilityRole="button"
      accessibilityLabel={`Open ${business.name}`}
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-softGreen dark:bg-softGreen-dark">
        <Building2 size={21} color={theme.primary} strokeWidth={2} />
      </View>

      <View className="ml-4 flex-1">
        <View className="flex-row items-center">
          <Text
            numberOfLines={1}
            className="mr-2 shrink text-base font-semibold text-text dark:text-text-dark"
          >
            {business.name}
          </Text>

          {!business.is_active && (
            <View className="rounded-full bg-border/60 px-2 py-0.5 dark:bg-border-dark">
              <Text className="text-[10px] font-semibold uppercase tracking-wide text-textMuted dark:text-textMuted-dark">
                Archived
              </Text>
            </View>
          )}
        </View>

        <Text
          numberOfLines={1}
          className="mt-1 pr-2 text-sm text-textMuted dark:text-textMuted-dark"
        >
          {business.industry || "Business"} ·{" "}
          {business.transaction_count}{" "}
          {business.transaction_count === 1 ? "entry" : "entries"}
        </Text>
      </View>

      <View className="items-end">
        <Text
          numberOfLines={1}
          className={`text-sm font-bold ${
            Number(business.balance) < 0
              ? "text-danger"
              : "text-text dark:text-text-dark"
          }`}
        >
          {formatMoney(business.balance)}
        </Text>

        <Text className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-textMuted dark:text-textMuted-dark">
          {business.currency}
        </Text>
      </View>

      <ChevronRight
        size={17}
        color={theme.textLight}
        style={{ marginLeft: 6 }}
      />
    </TouchableOpacity>
  );
}
