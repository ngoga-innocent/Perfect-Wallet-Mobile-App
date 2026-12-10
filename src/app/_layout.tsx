import { AlertProvider } from "@/components/ui/Alert/AlertProvider";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import { ThemeProvider } from "@/constants/theme/ThemeProvider";
import { store } from "@/store/store";
import { Stack, router } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Provider } from "react-redux";
import { AppDrawerProvider } from "@/components/navigations/AppDrawerContext";
import SessionGuard from "@/components/system/SessionGuard";
import "../global.css";

import * as Notifications from "expo-notifications";
import * as Application from "expo-application";
import { Platform } from "react-native";
import { useEffect } from "react";

import { useGetCurrentAppVersionQuery } from "@/api/authApi";
import { isVersionBelow } from "@/utils/version";
import { useAppSelector } from "@/store/hooks";
import { cancelReminderLocalNotifications } from "@/utils/reminderNotifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function RootLayoutContent() {
  const platform = Platform.OS === "ios" ? "ios" : "android";

  const { data: appVersion, isLoading: isCheckingVersion } =
    useGetCurrentAppVersionQuery(platform);

  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const authHydrated = useAppSelector((state) => state.auth.hydrated);

  /**
   * Drop any device-local reminder notifications when the user is signed out
   * so a logged-out device does not keep nagging about payments.
   */
  useEffect(() => {
    if (!authHydrated) {
      return;
    }

    if (accessToken) {
      return;
    }

    cancelReminderLocalNotifications();
  }, [accessToken, authHydrated]);

  useEffect(() => {
    if (!appVersion) {
      return;
    }

    const currentVersion = Application.nativeApplicationVersion ?? "0.0.0";

    const mustUpdate = isVersionBelow(
      currentVersion,
      appVersion.minimum_version,
    );

    if (mustUpdate) {
      router.replace({
        pathname: "/update-required",
        params: {
          current: currentVersion,
          latest: appVersion.latest_version,
          url: appVersion.update_url,
        },
      });
    }
  }, [appVersion]);

  useEffect(() => {
    if (isCheckingVersion) {
      return;
    }

    if (!appVersion) {
      return;
    }

    const currentVersion = Application.nativeApplicationVersion ?? "0.0.0";

    const mustUpdate = isVersionBelow(
      currentVersion,
      appVersion.minimum_version,
    );

    // Don't process notification navigation
    // if an update is required.
    if (mustUpdate) {
      return;
    }

    const navigateToFinancialCalendar = (
      data: Record<string, unknown> | undefined,
    ) => {
      const rawId = data?.reminder_id;
      const reminderId = rawId != null ? String(rawId) : undefined;

      router.push(
        reminderId
          ? {
              pathname: "/(tabs)/more/financial-calendar",
              params: { reminderId },
            }
          : { pathname: "/(tabs)/more/financial-calendar" },
      );
    };

    // App running/background
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log("Notification clicked:", response);

        navigateToFinancialCalendar(
          response.notification.request.content.data as
            | Record<string, unknown>
            | undefined,
        );
      },
    );

    // App completely closed
    const checkInitialNotification = async () => {
      const response = await Notifications.getLastNotificationResponseAsync();

      if (response) {
        console.log("App opened from notification:", response);

        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;

        setTimeout(() => {
          navigateToFinancialCalendar(data);
        }, 700);
      }
    };

    checkInitialNotification();

    return () => {
      subscription.remove();
    };
  }, [appVersion, isCheckingVersion]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppDrawerProvider>
        <ThemeProvider>
          <AlertProvider>
            <SessionGuard />

            <KeyboardAvoidingView style={{ flex: 1 }}>
              <Stack
                screenOptions={{
                  headerShown: false,
                }}
              />
            </KeyboardAvoidingView>
          </AlertProvider>
        </ThemeProvider>
      </AppDrawerProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <KeyboardProvider>
        <RootLayoutContent />
      </KeyboardProvider>
    </Provider>
  );
}
