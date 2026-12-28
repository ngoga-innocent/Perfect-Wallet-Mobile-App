import { useState } from "react";

import { View } from "react-native";
import Text from "@/components/ui/Text/Text";

import Logo from "@/components/common/Logo";
import AuthLayout from "@/components/ui/AuthLayout";

import PrimaryButton from "@/components/ui/Buttons/PrimaryButton";
import PinInput from "@/components/ui/Security/PinInput";
import KeyboardAwareScrollView from "@/components/ui/Keyboard/KeyboardAwareScrollView";

export default function CreatePin() {
  const [pin, setPin] = useState("");

  return (
    <AuthLayout>
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 32,
          paddingVertical: 24,
          alignItems: "center",
          justifyContent: "center",
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Logo size={96} />

        <Text
          className="
            mt-6
            text-3xl font-bold text-white
          "
        >
          Create PIN
        </Text>

        <Text
          className="
            mt-3
            text-white/80 text-center
          "
        >
          Create a PIN To secure your account
        </Text>

        <View
          className="
            mt-8
          "
        >
          <PinInput value={pin} onChange={setPin} />
        </View>

        <View
          className="
            w-full
            mt-8
          "
        >
          <PrimaryButton
            title="Continue"
            disabled={pin.length !== 6}
            onPress={() => {
              console.log(pin);
            }}
          />
        </View>
      </KeyboardAwareScrollView>
    </AuthLayout>
  );
}
