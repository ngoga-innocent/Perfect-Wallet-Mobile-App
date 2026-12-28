import { Pressable, View, useWindowDimensions } from "react-native";
import Text from "@/components/ui/Text/Text";

interface Props {
  value: string;

  onChange: (value: string) => void;
}

const BACKSPACE = "⌫";

export default function PinInput({ value, onChange }: Props) {
  const { width, height } = useWindowDimensions();
  const isCompact = height < 760;
  const isVeryCompact = height < 680;

  const keySize = Math.min(
    80,
    Math.max(isVeryCompact ? 56 : 64, Math.floor(width * (isVeryCompact ? 0.17 : 0.2))),
  );
  const keyMargin = isVeryCompact ? 6 : 8;
  const keyFontSize = isVeryCompact ? 22 : 26;
  const dotSize = isVeryCompact ? 12 : 16;
  const dotGap = isVeryCompact ? 10 : 16;
  const dotsMarginBottom = isVeryCompact ? 20 : isCompact ? 28 : 40;

  const numbers = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", BACKSPACE];

  const handlePress = (num: string) => {
    if (num === BACKSPACE) {
      onChange(value.slice(0, -1));

      return;
    }

    if (value.length < 6) {
      onChange(value + num);
    }
  };

  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          marginBottom: dotsMarginBottom,
          gap: dotGap,
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View
            key={i}
            style={{
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
            }}
            className={value.length > i ? "bg-orange" : "bg-slate-300"}
          />
        ))}
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          alignSelf: "center",
          maxWidth: (keySize + keyMargin * 2) * 3,
        }}
      >
        {numbers.map((num, index) => (
          <Pressable
            key={index}
            onPress={() => handlePress(num)}
            className="bg-primary items-center justify-center shadow-sm"
            style={{
              width: keySize,
              height: keySize,
              margin: keyMargin,
              borderRadius: keySize / 2,
            }}
          >
            <Text
              className="font-semibold text-white"
              style={{ fontSize: keyFontSize, lineHeight: keyFontSize + 4 }}
            >
              {num}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
