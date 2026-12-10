import { View } from "react-native";

import KeyboardAwareScrollView from "./Keyboard/KeyboardAwareScrollView";

interface Props {
  children: React.ReactNode;
}

export default function AuthBottomCard({ children }: Props) {
  return (
    <View className="flex-1 overflow-hidden rounded-t-[2rem] bg-surface dark:bg-surface-dark">
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 32,
          paddingTop: 40,
          paddingBottom: 32,
        }}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}
