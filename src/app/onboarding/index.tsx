import { Dimensions, FlatList, Pressable, View } from "react-native";
import Text from "@/components/ui/Text/Text";

import { useRef, useState } from "react";

import Animated, { FadeIn } from "react-native-reanimated";

import { LinearGradient } from "expo-linear-gradient";

import OnboardingCard from "@/components/onboarding/OnboardingCard";
import Pagination from "@/components/onboarding/Pagination";

import { onboardingSlides } from "@/constants/onboarding";

import { setStorageItem, STORAGE_KEYS } from "@/utils/storage";
import { useTheme } from "@/hooks/use-theme";
import { router } from "expo-router";
const { width } = Dimensions.get("window");

export default function OnboardingScreen() {
  const theme = useTheme();
  const [index, setIndex] = useState(0);

  const listRef = useRef<FlatList>(null);

  async function finishOnboarding() {
    await setStorageItem(STORAGE_KEYS.ONBOARDING_COMPLETED, "true");

    router.replace("/(auth)/login");
  }

  function next() {
    if (index < onboardingSlides.length - 1) {
      listRef.current?.scrollToIndex({
        index: index + 1,
        animated: true,
      });
    } else {
      finishOnboarding();
    }
  }

  return (
    <LinearGradient
      colors={
        theme.isDark
          ? [theme.background, theme.surface, "#123227"]
          : ["#FFFFFF", theme.background, "#E4F0EA"]
      }
      style={{
        flex: 1,
      }}
    >
      {/* floating decoration */}

      <Animated.View
        entering={FadeIn}
        className="
          h-48 w-48
          bg-primary/10
          rounded-full
          absolute right-[-40] top-32
        "
      />

      <Animated.View
        className="
          h-52 w-52
          bg-accent/20
          rounded-full
          absolute left-[-50] bottom-60
        "
      />

      <View
        className="
          flex-1
        "
      >
        {/* Skip */}

        <Pressable
          onPress={finishOnboarding}
          className="
            z-20
            px-4 py-2
            bg-surface
            dark:bg-surface-dark
            border
            border-border
            dark:border-border-dark
            rounded-full
            absolute right-6 top-16 shadow
          "
        >
          <Text variant="highlight" className="font-semibold">
            Skip
          </Text>
        </Pressable>

        <FlatList
          ref={listRef}
          data={onboardingSlides}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          onMomentumScrollEnd={(e) => {
            const position = Math.round(e.nativeEvent.contentOffset.x / width);

            setIndex(position);
          }}
          renderItem={({ item }) => (
            <View
              style={{
                width,
              }}
            >
              <OnboardingCard {...item} />
            </View>
          )}
        />
      </View>

      {/* Bottom section */}

      <View
        className="
          pb-12
          items-center
        "
      >
        <Pagination current={index} total={onboardingSlides.length} />

        <Pressable
          onPress={next}
          style={{
            shadowColor: theme.primary,

            shadowOpacity: 0.25,

            shadowRadius: 15,
          }}
          className="
            h-16 w-[85%]
            mt-8
            bg-primary
            rounded-3xl
            items-center justify-center
          "
        >
          <Text
            className="
              text-white font-bold text-lg
            "
          >
            {index === onboardingSlides.length - 1
              ? "Start Your Journey"
              : "Continue"}
          </Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}
