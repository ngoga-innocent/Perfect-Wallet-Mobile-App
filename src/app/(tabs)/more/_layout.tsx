import { Stack } from "expo-router";

export default function MoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "More" }} />
      <Stack.Screen name="loans" options={{ title: "Loans Management" }} />
      <Stack.Screen name="business/index" options={{ title: "Businesses" }} />
      <Stack.Screen name="business/[id]" options={{ title: "Business" }} />
      <Stack.Screen name="financial-calendar" options={{ title: "Financial Calendar" }} />
      <Stack.Screen name="categories" options={{ title: "Categories" }} />
      <Stack.Screen name="settings" options={{ title: "Settings" }} />
    </Stack>
  );
}
