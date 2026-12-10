import { Tabs } from "expo-router/js-tabs";
import WalletTabBar from "@/components/navigations/WalletTabBar";
import { useEffect } from "react";
import { Platform } from "react-native";

import {
  configureNotificationChannel,
  getExpoPushToken,
} from "@/constants/notification";

import { useRegisterDeviceMutation } from "@/api/deviceApi";
import {
  useLazyGetFinancialRemindersQuery,
  useSyncFinancialRemindersMutation,
} from "@/api/financialReminderApi";
import { scheduleReminderLocalNotifications } from "@/utils/reminderNotifications";

export default function TabsLayout() {
  const [registerDevice] = useRegisterDeviceMutation();
  const [syncFinancialReminders] = useSyncFinancialRemindersMutation();
  const [loadReminders] = useLazyGetFinancialRemindersQuery();

  /**
   * App-open reminder sync (email backup). The server dedupes per day, so
   * this only sends reminders that are actually due today. The cron job is
   * still the primary clock.
   */
  useEffect(() => {
    syncFinancialReminders()
      .unwrap()
      .catch(() => {
        // Best-effort backup; never block the UI on this.
      });
  }, [syncFinancialReminders]);

  /**
   * App-open device-local notification backup. Fetch the reminders once and
   * (re)build the local schedule so overdue reminders still fire even if the
   * server push never arrives.
   */
  useEffect(() => {
    loadReminders({ page: 1, pageSize: 100 })
      .unwrap()
      .then((result) => scheduleReminderLocalNotifications(result.results))
      .catch(() => {
        // Best-effort backup; never block the UI on this.
      });
  }, [loadReminders]);

  useEffect(() => {
    let mounted = true;

    const registerPushDevice = async () => {
      try {
        // Notification channels are only required on Android.
        if (Platform.OS === "android") {
          await configureNotificationChannel();
        }

        const token = await getExpoPushToken();

        if (!token || !mounted) {
          return;
        }

        const platform =
          Platform.OS === "ios"
            ? "ios"
            : Platform.OS === "android"
              ? "android"
              : "unknown";

        await registerDevice({
          expo_push_token: token,
          platform,
        }).unwrap();

        if (mounted) {
          console.log("P Cash Flow device registered successfully.");
        }
      } catch (error) {
        console.error("Push registration failed:", error);
      }
    };

    registerPushDevice();

    return () => {
      mounted = false;
    };
  }, [registerDevice]);

  return (
    <Tabs
      tabBar={(props) => <WalletTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,

        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
        }}
      />

      <Tabs.Screen
        name="accounts"
        options={{
          title: "Accounts",
        }}
      />

      <Tabs.Screen
        name="transactions"
        options={{
          title: "Transactions",
        }}
      />

      <Tabs.Screen
        name="more"
        options={{
          title: "More",
        }}
      />
    </Tabs>
  );
}
