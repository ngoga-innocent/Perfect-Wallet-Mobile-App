import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Building2, X } from "lucide-react-native";

import {
  useCreateBusinessMutation,
  useUpdateBusinessMutation,
  type Business,
} from "@/api/businessApi";
import Text from "@/components/ui/Text/Text";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import KeyboardAwareScrollView from "@/components/ui/Keyboard/KeyboardAwareScrollView";
import { useAlert } from "@/components/ui/Alert/AlertProvider";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useTheme } from "@/hooks/use-theme";

interface Props {
  visible: boolean;
  business?: Business | null;
  onClose: () => void;
}

const CURRENCY_OPTIONS = ["RWF", "USD", "EUR"];

export default function BusinessFormModal({
  visible,
  business,
  onClose,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { showAlert } = useAlert();
  const { execute } = useApiMutation();

  const [createBusiness, { isLoading: isCreating }] =
    useCreateBusinessMutation();
  const [updateBusiness, { isLoading: isUpdating }] =
    useUpdateBusinessMutation();

  const isEditing = !!business;
  const isBusy = isCreating || isUpdating;

  // The screen remounts this modal with a new key each time it opens, so
  // initial values come straight from the business being edited.
  const [name, setName] = useState(business?.name ?? "");
  const [industry, setIndustry] = useState(business?.industry ?? "");
  const [description, setDescription] = useState(business?.description ?? "");
  const [currency, setCurrency] = useState(business?.currency ?? "RWF");

  const handleClose = () => {
    if (isBusy) {
      return;
    }

    onClose();
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedCurrency = currency.trim().toUpperCase();

    if (!trimmedName) {
      showAlert({
        type: "warning",
        title: "Name required",
        message: "Give this business a name before saving.",
      });
      return;
    }

    if (trimmedCurrency.length !== 3) {
      showAlert({
        type: "warning",
        title: "Currency required",
        message: "Use a three-letter currency code such as RWF.",
      });
      return;
    }

    const payload = {
      name: trimmedName,
      industry: industry.trim(),
      description: description.trim(),
      currency: trimmedCurrency,
    };

    const result =
      isEditing && business
        ? await execute(
            () =>
              updateBusiness({
                id: business.id,
                data: payload,
              }).unwrap(),
            {
              showSuccess: true,
              successMessage: "Business updated.",
            },
          )
        : await execute(() => createBusiness(payload).unwrap(), {
            showSuccess: true,
            successMessage: "Business created.",
          });

    if (result.success) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text className="text-[22px] font-bold text-text dark:text-text-dark">
                {isEditing ? "Edit Business" : "New Business"}
              </Text>

              <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
                {isEditing
                  ? "Update this business profile."
                  : "Track income and expenses separately from your personal wallet."}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              disabled={isBusy}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={20} color={theme.textLight} />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.label}>Business name</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Moto Express"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              editable={!isBusy}
              maxLength={150}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Industry</Text>

            <TextInput
              value={industry}
              onChangeText={setIndustry}
              placeholder="e.g. Transport, Retail, Services"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              editable={!isBusy}
              maxLength={100}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Description</Text>

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What does this business do?"
              placeholderTextColor="#94A3B8"
              style={[styles.input, styles.multiline]}
              editable={!isBusy}
              maxLength={500}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <Text style={styles.label}>Currency</Text>

            <View style={styles.currencyRow}>
              {CURRENCY_OPTIONS.map((option) => {
                const active = currency.toUpperCase() === option;

                return (
                  <TouchableOpacity
                    key={option}
                    onPress={() => setCurrency(option)}
                    disabled={isBusy}
                    style={[
                      styles.currencyChip,
                      active && styles.currencyChipActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      className={
                        active
                          ? "text-sm font-semibold text-white"
                          : "text-sm font-semibold text-textSecondary dark:text-textSecondary-dark"
                      }
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={currency}
              onChangeText={(value) =>
                setCurrency(value.replace(/[^a-zA-Z]/g, "").toUpperCase())
              }
              placeholder="RWF"
              placeholderTextColor="#94A3B8"
              style={[styles.input, styles.currencyInput]}
              editable={!isBusy}
              maxLength={3}
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
              Business transactions must use an account with the same currency.
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleClose}
                disabled={isBusy}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}
                disabled={isBusy}
              >
                {isBusy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>
                    {isEditing ? "Save Changes" : "Create Business"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {!isEditing && (
              <View style={styles.tip}>
                <Building2 size={16} color={theme.primary} />

                <Text className="ml-2 flex-1 text-xs leading-5 text-textMuted dark:text-textMuted-dark">
                  You can deactivate a business later. Its transactions and
                  balances are always kept.
                </Text>
              </View>
            )}
          </KeyboardAwareScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(15, 23, 42, 0.45)",
    },

    sheet: {
      maxHeight: "92%",
      backgroundColor: theme.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingTop: 10,
    },

    handle: {
      alignSelf: "center",
      width: 45,
      height: 5,
      borderRadius: 10,
      backgroundColor: theme.border,
      marginBottom: 16,
    },

    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 20,
    },

    headerText: {
      flex: 1,
      paddingRight: 12,
    },

    closeButton: {
      height: 36,
      width: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.input,
    },

    scroll: {
      flexShrink: 1,
    },

    content: {
      paddingHorizontal: 20,
      paddingBottom: 30,
    },

    label: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.text,
      marginBottom: 7,
      marginTop: 16,
    },

    input: {
      backgroundColor: theme.input,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: theme.text,
    },

    multiline: {
      minHeight: 84,
      paddingTop: 12,
    },

    currencyRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },

    currencyChip: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
    },

    currencyChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },

    currencyInput: {
      width: 96,
    },

    actions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 24,
    },

    cancelButton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      borderRadius: 14,
      backgroundColor: theme.input,
      borderWidth: 1,
      borderColor: theme.border,
    },

    cancelText: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.text,
    },

    saveButton: {
      flex: 1.4,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      borderRadius: 14,
      backgroundColor: theme.primary,
    },

    saveText: {
      fontSize: 15,
      fontWeight: "700",
      color: "#FFFFFF",
    },

    tip: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginTop: 18,
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderRadius: 14,
      backgroundColor: `${theme.primary}0F`,
    },
  });
