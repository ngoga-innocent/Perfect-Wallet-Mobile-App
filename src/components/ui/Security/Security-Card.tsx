import { TouchableOpacity, View } from "react-native";
import { Check, ChevronRight } from "lucide-react-native";

import Text from "@/components/ui/Text/Text";
import { useTheme } from "@/hooks/use-theme";

interface Props {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled?: boolean;
  disabled?: boolean;
  action?: string;
  onPress: () => void;
}

export default function SecurityCard({
  icon,
  title,
  description,
  enabled = false,
  disabled = false,
  action = "Setup",
  onPress,
}: Props) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={disabled ? 1 : 0.8}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={`${title}: ${action}`}
      className={`
        mb-4 flex-row items-center rounded-3xl border border-border bg-card p-5
        shadow-sm dark:border-border-dark dark:bg-card-dark
        ${disabled ? "opacity-60" : ""}
      `}
    >
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
        <Text>{icon}</Text>
      </View>

      <View className="ml-4 flex-1">
        <View className="flex-row items-center">
          <Text className="text-lg font-semibold">{title}</Text>

          {enabled && (
            <View className="ml-2 rounded-full bg-secondary/20 px-2 py-1">
              <Text variant="highlight" className="text-xs font-semibold">
                Enabled
              </Text>
            </View>
          )}
        </View>

        <Text variant="secondary" className="mt-1 text-sm">
          {description}
        </Text>
      </View>

      <View className="ml-2 flex-row items-center">
        <Text variant="highlight" className="mr-2 font-semibold">
          {action}
        </Text>

        {enabled ? (
          <Check size={20} color={theme.highlight} strokeWidth={2.5} />
        ) : disabled ? null : (
          <ChevronRight size={20} color={theme.highlight} />
        )}
      </View>
    </TouchableOpacity>
  );
}
