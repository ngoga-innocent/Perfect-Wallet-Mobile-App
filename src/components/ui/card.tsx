import { View, ViewProps } from "react-native";

export default function Card({
  children,

  className = "",
}: ViewProps & {
  children: React.ReactNode;
}) {
  return (
    <View
      className={`
bg-card
dark:bg-card-dark
border
border-border
dark:border-border-dark
rounded-[30px]
p-6
shadow-sm
${className}
`}
    >
      {children}
    </View>
  );
}
