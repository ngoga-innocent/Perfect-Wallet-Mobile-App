import { createElement, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Ban,
  Check,
  CircleExclamationPoint,
  Search,
  Tag,
  X,
} from "lucide-react-native";

import {
  useGetCategoriesQuery,
  type Category,
} from "@/api/categoryApi";
import Text from "@/components/ui/Text/Text";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import { useTheme } from "@/hooks/use-theme";
import {
  getCategoryColor,
  getCategoryIcon,
} from "@/constants/categoryOptions";

type PickerTransactionType = "income" | "expense";

interface Props {
  visible: boolean;
  transactionType: PickerTransactionType;
  selectedCategoryId?: number | null;
  onSelect: (category: Category | null) => void;
  onClose: () => void;
  /**
   * "modal" (default) presents the picker in its own Modal.
   *
   * "inline" renders it as an overlay instead. iOS cannot present a Modal
   * while another Modal is already on screen, so the picker must be inline
   * when it is opened from inside the transaction form modal.
   */
  presentation?: "modal" | "inline";
}

const EMPTY_CATEGORIES: Category[] = [];

const styles = StyleSheet.create({
  inlineOverlay: {
    zIndex: 100,
  },
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  inlineSheetHost: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalHost: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
});

export default function CategoryPickerModal({
  visible,
  transactionType,
  selectedCategoryId,
  onSelect,
  onClose,
  presentation = "modal",
}: Props) {
  const theme = useTheme();
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching, isError, refetch } =
    useGetCategoriesQuery(
      {
        page_size: 100,
        is_active: true,
        ordering: "name",
      },
      { skip: !visible },
    );

  const categories = data?.results ?? EMPTY_CATEGORIES;

  const availableCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesType =
        category.transaction_type === "both" ||
        category.transaction_type === transactionType;

      if (!matchesType) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        category.name.toLowerCase().includes(query) ||
        category.default_description.toLowerCase().includes(query)
      );
    });
  }, [categories, search, transactionType]);

  const handleSelect = (category: Category | null) => {
    setSearch("");
    onSelect(category);
  };

  const handleClose = () => {
    setSearch("");
    onClose();
  };

  const sheet = (
    <View className="max-h-[86%] rounded-t-[28px] bg-background px-5 pb-8 pt-5 dark:bg-background-dark">
      <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-xl font-bold text-text dark:text-text-dark">
                Choose category
              </Text>

              <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
                {transactionType === "income"
                  ? "Income categories"
                  : "Expense categories"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-surface-dark"
              accessibilityRole="button"
              accessibilityLabel="Close category picker"
            >
              <X size={20} color={theme.textLight} />
            </TouchableOpacity>
          </View>

          <View className="mt-4 flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
            <Search size={18} color={theme.textLight} />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search categories"
              placeholderTextColor={theme.textLight}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              className="ml-2 flex-1 py-3 text-[15px] text-text dark:text-text-dark"
            />
          </View>

          <ScrollView
            className="mt-3"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 12 }}
          >
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleSelect(null)}
              className="mb-2 flex-row items-center rounded-2xl border border-border bg-white p-4 dark:border-border-dark dark:bg-surface-dark"
              accessibilityRole="button"
              accessibilityState={{ selected: !selectedCategoryId }}
            >
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-background dark:bg-background-dark">
                <Ban size={19} color={theme.textLight} strokeWidth={2} />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-semibold text-text dark:text-text-dark">
                  No category
                </Text>

                <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                  Keep this transaction uncategorised
                </Text>
              </View>

              {!selectedCategoryId && (
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                  <Check size={14} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>

            {isLoading ? (
              <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
                <ActivityIndicator size="small" color={theme.primary} />

                <Text className="mt-2 text-sm text-textMuted dark:text-textMuted-dark">
                  Loading categories...
                </Text>
              </View>
            ) : isError && categories.length === 0 ? (
              <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
                <CircleExclamationPoint size={24} color={theme.danger} />

                <Text className="mt-2 text-center text-sm text-textMuted dark:text-textMuted-dark">
                  Unable to load categories.
                </Text>

                <TouchableOpacity
                  onPress={() => refetch()}
                  className="mt-3 rounded-xl bg-primary px-4 py-2"
                >
                  <Text className="text-xs font-semibold text-white">
                    Try again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : availableCategories.length === 0 ? (
              <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
                <Tag size={22} color={theme.textLight} />

                <Text className="mt-2 text-center text-sm font-semibold text-text dark:text-text-dark">
                  {search.trim()
                    ? "No matching categories"
                    : `No ${
                        transactionType === "income" ? "income" : "expense"
                      } categories yet`}
                </Text>

                <Text className="mt-1 text-center text-xs text-textMuted dark:text-textMuted-dark">
                  {search.trim()
                    ? "Try a different search."
                    : "Create categories from More → Categories."}
                </Text>
              </View>
            ) : (
              availableCategories.map((category) => {
                const selected = category.id === selectedCategoryId;
                const color = getCategoryColor(category.color);

                return (
                  <TouchableOpacity
                    key={category.id}
                    activeOpacity={0.75}
                    onPress={() => handleSelect(category)}
                    className={`mb-2 flex-row items-center rounded-2xl border p-4 ${
                      selected
                        ? "border-primary bg-primary/10"
                        : "border-border bg-white dark:border-border-dark dark:bg-surface-dark"
                    }`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <View
                      style={{ backgroundColor: `${color}1A` }}
                      className="h-11 w-11 items-center justify-center rounded-xl"
                    >
                      {createElement(getCategoryIcon(category.icon), {
                        size: 20,
                        color,
                        strokeWidth: 2,
                      })}
                    </View>

                    <View className="ml-3 flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-semibold text-text dark:text-text-dark"
                      >
                        {category.name}
                      </Text>

                      <Text
                        numberOfLines={1}
                        className="mt-1 text-xs text-textMuted dark:text-textMuted-dark"
                      >
                        {category.default_description || "No default description"}
                      </Text>
                    </View>

                    {selected && (
                      <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                        <Check size={14} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )}

            {isFetching && !isLoading && (
              <View className="items-center py-2">
                <ActivityIndicator size="small" color={theme.primary} />
              </View>
            )}
          </ScrollView>
    </View>
  );

  /*
   * iOS does not support presenting a second Modal while another one is
   * already visible. When the picker is opened from inside the transaction
   * form modal, render it as an in-place overlay instead.
   */
  if (presentation === "inline") {
    if (!visible) {
      return null;
    }

    return (
      <View style={[StyleSheet.absoluteFill, styles.inlineOverlay]}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close category picker"
        />

        <KeyboardAvoidingView
          style={styles.inlineSheetHost}
          pointerEvents="box-none"
        >
          {sheet}
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView style={styles.modalHost}>{sheet}</KeyboardAvoidingView>
    </Modal>
  );
}
