import { Modal, TouchableOpacity, View } from "react-native";
import Text from "@/components/ui/Text/Text";

import { useState } from "react";

import * as Clipboard from "expo-clipboard";
import QRCode from "react-native-qrcode-svg";

import { Check, Copy, ShieldCheck } from "lucide-react-native";

import { useAlert } from "@/components/ui/Alert/AlertProvider";
import TextInput from "@/components/ui/Inputs/TextInput";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import { useTheme } from "@/hooks/use-theme";

interface Props {
  visible: boolean;

  secret: string;

  otpauthUrl: string;

  onVerify: (code: string) => void;

  onClose: () => void;
}

export default function AuthenticatorSetupModal({
  visible,

  secret,

  otpauthUrl,

  onVerify,

  onClose,
}: Props) {
  const theme = useTheme();
  const { showAlert } = useAlert();
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopySetupKey = async () => {
    try {
      const saved = await Clipboard.setStringAsync(secret);

      if (!saved) {
        throw new Error("Clipboard unavailable");
      }

      setCopied(true);
      showAlert({
        type: "success",
        title: "Copied",
        message: "Authenticator setup key copied to your clipboard.",
      });
    } catch {
      showAlert({
        type: "error",
        title: "Copy failed",
        message: "Unable to copy the setup key. Please copy it manually.",
      });
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(0, 0, 0, 0.4)",
        }}
      >
        <View
          className="
            px-6 pt-8 pb-10
            bg-surface
            dark:bg-surface-dark
            rounded-t-[40px]
          "
        >
          <View
            className="
              items-center
            "
          >
            <View
              className="
                w-16 h-16
                bg-primary/10
                rounded-full
                items-center justify-center
              "
            >
              <ShieldCheck size={32} color={theme.highlight} />
            </View>

            <Text
              className="
                mt-5
                text-2xl font-bold
              "
            >
              Setup Authenticator
            </Text>

            <Text variant="secondary" className="mt-2 text-center">
              Scan this QR code using Google Authenticator
            </Text>
          </View>

          <View
            className="
              mt-6
              items-center
            "
          >
            <QRCode value={otpauthUrl} size={180} />
          </View>

          <Text variant="secondary" className="mt-6 text-center">
            Can&apos;t scan?
          </Text>

          <View
            className="
              p-4 mt-3
              bg-input
              dark:bg-input-dark
              rounded-2xl
            "
          >
            <Text
              selectable
              variant="highlight"
              className="text-center font-bold tracking-widest"
            >
              {secret}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => void handleCopySetupKey()}
            accessibilityRole="button"
            accessibilityLabel={copied ? "Setup key copied" : "Copy setup key"}
            className="mt-3 flex-row items-center justify-center"
          >
            {copied ? (
              <Check size={18} color={theme.highlight} />
            ) : (
              <Copy size={18} color={theme.highlight} />
            )}

            <Text variant="highlight" className="ml-2 font-semibold">
              {copied ? "Copied" : "Copy setup key"}
            </Text>
          </TouchableOpacity>

          <TextInput
            label="Authenticator Code"
            value={code}
            onChangeText={setCode}
            placeholder="Enter 6-digit code"
            keyboardType="number-pad"
            maxLength={6}
            containerClassName="mt-6"
            inputClassName="text-center text-xl"
          />

          <TouchableOpacity
            onPress={() => onVerify(code)}
            className="
              h-14
              mt-5
              bg-primary
              rounded-2xl
              items-center justify-center
            "
          >
            <Text
              className="
                text-white font-bold
              "
            >
              Verify & Enable
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            className="
              mt-5
              items-center
            "
          >
            <Text variant="secondary">
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
