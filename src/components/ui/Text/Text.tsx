import { Text as RNText, type TextProps } from "react-native";

export type AppTextVariant =
  | "primary"
  | "secondary"
  | "muted"
  | "inverse"
  | "highlight"
  | "danger";

export interface AppTextProps extends TextProps {
  children: React.ReactNode;
  variant?: AppTextVariant;
}

const VARIANT_CLASSES: Record<AppTextVariant, string> = {
  primary: "text-textPrimary dark:text-textPrimary-dark",
  secondary: "text-textSecondary dark:text-textSecondary-dark",
  muted: "text-textMuted dark:text-textMuted-dark",
  inverse: "text-white",
  highlight: "text-textHighlight dark:text-textHighlight-dark",
  danger: "text-danger dark:text-danger-dark",
};

export default function AppText({
  children,
  className = "",
  variant = "primary",
  ...props
}: AppTextProps) {
  const hasDarkTextClass = /(?:^|\s)dark:text-/.test(className);
  const usesBrandTextColor =
    /(?:^|\s)text-(?:primary|secondary|textHighlight)(?:\s|\/|$)/.test(
      className,
    );
  const darkBrandFallback =
    usesBrandTextColor && !hasDarkTextClass
      ? "dark:text-textHighlight-dark"
      : "";

  return (
    <RNText
      {...props}
      className={`${VARIANT_CLASSES[variant]} ${className} ${darkBrandFallback}`}
    >
      {children}
    </RNText>
  );
}
