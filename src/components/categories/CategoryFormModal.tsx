import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert as NativeAlert,
  Modal,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Archive, Check, RotateCcw, X } from "lucide-react-native";

import {
  useCreateCategoryMutation,
  useDeactivateCategoryMutation,
  useUpdateCategoryMutation,
  type Category,
  type CategoryTransactionType,
} from "@/api/categoryApi";
import Text from "@/components/ui/Text/Text";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import KeyboardAwareScrollView from "@/components/ui/Keyboard/KeyboardAwareScrollView";
import { useAlert } from "@/components/ui/Alert/AlertProvider";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useTheme } from "@/hooks/use-theme";
import {
  CATEGORY_COLORS,
  CATEGORY_ICON_OPTIONS,
  CATEGORY_TYPE_OPTIONS,
  DEFAULT_CATEGORY_COLOR,
  DEFAULT_CATEGORY_ICON,
} from "@/constants/categoryOptions";

interface Props {
  visible: boolean;
  category?: Category | null;
  onClose: () => void;
}

export default function CategoryFormModal({
  visible,
  category,
  onClose,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { showAlert } = useAlert();
  const { execute } = useApiMutation();

  const [createCategory, { isLoading: isCreating }] =
    useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateCategoryMutation();
  const [deactivateCategory] = useDeactivateCategoryMutation();

  const isEditing = !!category;
  const isBusy = isCreating || isUpdating;

  // The screen remounts this modal with a new key each time it opens, so
  // initial values come straight from the category being edited.
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(
    category?.default_description ?? "",
  );
  const [type, setType] = useState<CategoryTransactionType>(
    category?.transaction_type ?? "expense",
  );
  const [icon, setIcon] = useState(category?.icon || DEFAULT_CATEGORY_ICON);
  const [color, setColor] = useState(category?.color || DEFAULT_CATEGORY_COLOR);

  const handleClose = () => {
    if (isBusy) {
      return;
    }

    onClose();
  };

  const handleSave = async () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      showAlert({
        type: "warning",
        title: "Name required",
        message: "Give this category a name before saving.",
      });
      return;
    }

    const payload = {
      name: trimmedName,
      default_description: description.trim(),
      transaction_type: type,
      icon,
      color,
    };

    const result = isEditing && category
      ? await execute(
          () =>
            updateCategory({
              id: category.id,
              data: payload,
            }).unwrap(),
          {
            showSuccess: true,
            successMessage: "Category updated.",
          },
        )
      : await execute(() => createCategory(payload).unwrap(), {
          showSuccess: true,
          successMessage: "Category created.",
        });

    if (result.success) {
      onClose();
    }
  };

  const handleArchive = () => {
    if (!category || isBusy) {
      return;
    }

    NativeAlert.alert(
      "Archive category?",
      `"${category.name}" will no longer appear when adding transactions. Existing transactions keep their category.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: async () => {
            const result = await execute(
              () => deactivateCategory(category.id).unwrap(),
              {
                showSuccess: true,
                successMessage: "Category archived.",
              },
            );

            if (result.success) {
              onClose();
            }
          },
        },
      ],
    );
  };

  const handleReactivate = async () => {
    if (!category || isBusy) {
      return;
    }

    const result = await execute(
      () =>
        updateCategory({
          id: category.id,
          data: { is_active: true },
        }).unwrap(),
      {
        showSuccess: true,
        successMessage: "Category reactivated.",
      },
    );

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
                {isEditing ? "Edit Category" : "New Category"}
              </Text>

              <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
                {isEditing
                  ? "Update how this category appears and behaves."
                  : "Group similar transactions under one label."}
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

          {isEditing && category && !category.is_active && (
            <View style={styles.archivedBanner}>
              <Archive size={16} color={theme.orange} />

              <Text className="ml-2 flex-1 text-xs font-medium text-orange dark:text-orange-dark">
                Archived. This category is hidden from new transactions.
              </Text>

              <TouchableOpacity onPress={handleReactivate} disabled={isBusy}>
                <Text className="text-xs font-bold text-primary dark:text-textHighlight-dark">
                  Reactivate
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <KeyboardAwareScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.label}>Name</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Groceries"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              editable={!isBusy}
              maxLength={100}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Default description</Text>

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. Weekly market shopping"
              placeholderTextColor="#94A3B8"
              style={[styles.input, styles.multiline]}
              editable={!isBusy}
              maxLength={255}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />

            <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
              Used automatically when a transaction leaves the description
              empty.
            </Text>

            <Text style={styles.label}>Used for</Text>

            <View style={styles.typeRow}>
              {CATEGORY_TYPE_OPTIONS.map((option) => {
                const active = type === option.value;

                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setType(option.value)}
                    disabled={isBusy}
                    style={[
                      styles.typeButton,
                      active && styles.typeButtonActive,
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
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Color</Text>

            <View style={styles.colorRow}>
              {CATEGORY_COLORS.map((option) => {
                const active = color.toUpperCase() === option.toUpperCase();

                return (
                  <TouchableOpacity
                    key={option}
                    onPress={() => setColor(option)}
                    disabled={isBusy}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: option },
                      active && styles.colorSwatchActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Color ${option}`}
                    accessibilityState={{ selected: active }}
                  >
                    {active && <Check size={15} color="#FFFFFF" />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Icon</Text>

            <View style={styles.iconGrid}>
              {CATEGORY_ICON_OPTIONS.map((option) => {
                const active = icon === option.key;

                return (
                  <TouchableOpacity
                    key={option.key}
                    onPress={() => setIcon(option.key)}
                    disabled={isBusy}
                    style={[
                      styles.iconButton,
                      active && styles.iconButtonActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: active }}
                  >
                    <option.Icon
                      size={20}
                      color={active ? color : theme.textLight}
                      strokeWidth={2}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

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
                    {isEditing ? "Save Changes" : "Create Category"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {isEditing && category && category.is_active && (
              <TouchableOpacity
                style={styles.archiveButton}
                onPress={handleArchive}
                disabled={isBusy}
                accessibilityRole="button"
              >
                <Archive size={16} color={theme.danger} />
                <Text className="ml-2 text-sm font-semibold text-danger dark:text-danger-dark">
                  Archive Category
                </Text>
              </TouchableOpacity>
            )}

            {isEditing && category && !category.is_active && (
              <TouchableOpacity
                style={styles.reactivateButton}
                onPress={handleReactivate}
                disabled={isBusy}
                accessibilityRole="button"
              >
                <RotateCcw size={16} color={theme.primary} />
                <Text className="ml-2 text-sm font-semibold text-primary dark:text-textHighlight-dark">
                  Reactivate Category
                </Text>
              </TouchableOpacity>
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

    archivedBanner: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 20,
      marginTop: 14,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: `${theme.orange}14`,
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
      minHeight: 68,
      paddingTop: 12,
    },

    typeRow: {
      flexDirection: "row",
      gap: 8,
    },

    typeButton: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
      alignItems: "center",
    },

    typeButtonActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },

    colorRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },

    colorSwatch: {
      height: 36,
      width: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },

    colorSwatchActive: {
      borderWidth: 2,
      borderColor: theme.text,
    },

    iconGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },

    iconButton: {
      height: 44,
      width: 44,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
      alignItems: "center",
      justifyContent: "center",
    },

    iconButtonActive: {
      borderColor: theme.primary,
      backgroundColor: `${theme.primary}14`,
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

    archiveButton: {
      marginTop: 14,
      paddingVertical: 13,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: `${theme.danger}45`,
      backgroundColor: `${theme.danger}0F`,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },

    reactivateButton: {
      marginTop: 14,
      paddingVertical: 13,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: `${theme.primary}45`,
      backgroundColor: `${theme.primary}0F`,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
  });
