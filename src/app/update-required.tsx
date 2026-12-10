// app/update-required.tsx

import React from "react";
import { View, Pressable, Linking, StyleSheet } from "react-native";
import Text from "@/components/ui/Text/Text";
import { LinearGradient } from "expo-linear-gradient";
import { Download } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import { useTheme } from "@/hooks/use-theme";

export default function UpdateRequiredScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const params = useLocalSearchParams<{
    current?: string;
    latest?: string;
    url?: string;
  }>();

  const handleUpdate = async () => {
    if (!params.url) return;

    try {
      await Linking.openURL(params.url);
    } catch (error) {
      console.error("Failed to open Play Store:", error);
    }
  };

  return (
    <LinearGradient
      colors={
        theme.isDark
          ? [theme.background, theme.surface, "#123227"]
          : ["#FFFFFF", theme.background, "#E4F0EA"]
      }
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Download size={42} color={theme.highlight} />
        </View>

        <Text style={styles.title}>Update Required</Text>

        <Text style={styles.description}>
          A newer version of P Cash Flow is required to continue. Please update the
          app to continue using all features.
        </Text>

        <View style={styles.versionCard}>
          <View>
            <Text style={styles.label}>Current version</Text>

            <Text style={styles.version}>{params.current ?? "-"}</Text>
          </View>

          <View>
            <Text style={styles.label}>Latest version</Text>

            <Text style={styles.version}>{params.latest ?? "-"}</Text>
          </View>
        </View>

        <Pressable
          onPress={handleUpdate}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        >
          <Download size={20} color="#fff" />

          <Text style={styles.buttonText}>Update P Cash Flow</Text>
        </Pressable>

        <Text style={styles.footer}>
          Please keep P Cash Flow updated for the latest improvements and security
          updates.
        </Text>
      </View>
    </LinearGradient>
  );
}

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },

  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: theme.isDark ? "#17372C" : "#E5F3ED",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: theme.text,
    textAlign: "center",
    marginBottom: 12,
  },

  description: {
    fontSize: 16,
    lineHeight: 24,
    color: theme.textLight,
    textAlign: "center",
    maxWidth: 380,
    marginBottom: 28,
  },

  versionCard: {
    width: "100%",
    maxWidth: 390,
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
  },

  label: {
    fontSize: 12,
    color: theme.textLight,
    marginBottom: 5,
  },

  version: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.text,
  },

  button: {
    width: "100%",
    maxWidth: 390,
    height: 56,
    borderRadius: 17,
    backgroundColor: theme.primary,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },

  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },

  footer: {
    marginTop: 28,
    color: theme.textLight,
    fontSize: 12,
    textAlign: "center",
    maxWidth: 350,
  },
});
