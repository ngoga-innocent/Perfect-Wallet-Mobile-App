import { useColorScheme } from "nativewind";

import { COLORS, DARK_COLORS } from "@/constants/theme";

export function useTheme() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return {
    ...COLORS,
    ...(isDark ? DARK_COLORS : {}),
    isDark,
  };
}
