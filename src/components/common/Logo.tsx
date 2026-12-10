import { Image } from "expo-image";

import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";

const LOGO_SOURCE = require("../../../assets/images/logo.png");

export default function Logo({ size = 112 }: { size?: number }) {
  return (
    <Animated.View
      entering={ZoomIn.duration(900)}
      className="items-center justify-center overflow-hidden rounded-[28px] bg-white"
      style={{
        width: size,
        height: size,
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
      }}
    >
      <Animated.View
        entering={FadeIn.delay(500)}
        style={{ width: size, height: size }}
      >
        <Image
          source={LOGO_SOURCE}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
          transition={250}
          accessibilityLabel="P Cash Flow logo"
        />
      </Animated.View>
    </Animated.View>
  );
}
