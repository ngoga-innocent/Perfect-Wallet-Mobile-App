import { useMemo, useState } from "react";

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
  Building2,
  Check,
  CircleExclamationPoint,
  Search,
  X,
} from "lucide-react-native";

import {
  useGetBusinessesQuery,
  type Business,
} from "@/api/businessApi";
import Text from "@/components/ui/Text/Text";
import KeyboardAvoidingView from "@/components/ui/Keyboard/KeyboardAvoidingView";
import { useTheme } from "@/hooks/use-theme";

interface Props {
  visible: boolean;
  selectedBusinessId?: number | null;
  /**
   * When provided, only businesses using this currency are selectable.
   * The backend requires the business and the account to share a currency.
   */
  currency?: string;
  onSelect: (business: Business | null) => void;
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

const EMPTY_BUSINESSES: Business[] = [];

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

export default function BusinessPickerModal({
  visible,
  selectedBusinessId,
  currency,
  onSelect,
  onClose,
  presentation = "modal",
}: Props) {
  const theme = useTheme();
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching, isError, refetch } =
    useGetBusinessesQuery(
      {
        page_size: 100,
        is_active: true,
        ordering: "name",
      },
      { skip: !visible },
    );

  const businesses = data?.results ?? EMPTY_BUSINESSES;

  const availableBusinesses = useMemo(() => {
    const query = search.trim().toLowerCase();
    const targetCurrency = currency?.trim().toUpperCase();

    return businesses.filter((business) => {
      if (
        targetCurrency &&
        business.currency.toUpperCase() !== targetCurrency
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        business.name.toLowerCase().includes(query) ||
        business.industry.toLowerCase().includes(query) ||
        business.description.toLowerCase().includes(query)
      );
    });
  }, [businesses, currency, search]);

  const handleSelect = (business: Business | null) => {
    setSearch("");
    onSelect(business);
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
            Choose business
          </Text>

          <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
            {currency
              ? `Businesses using ${currency.toUpperCase()}`
              : "Link this transaction to a business"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleClose}
          className="h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-surface-dark"
          accessibilityRole="button"
          accessibilityLabel="Close business picker"
        >
          <X size={20} color={theme.textLight} />
        </TouchableOpacity>
      </View>

      <View className="mt-4 flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
        <Search size={18} color={theme.textLight} />

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search businesses"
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
          accessibilityState={{ selected: !selectedBusinessId }}
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-background dark:bg-background-dark">
            <X size={19} color={theme.textLight} strokeWidth={2} />
          </View>

          <View className="ml-3 flex-1">
            <Text className="font-semibold text-text dark:text-text-dark">
              No business
            </Text>

            <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
              Keep this transaction personal
            </Text>
          </View>

          {!selectedBusinessId && (
            <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
              <Check size={14} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>

        {isLoading ? (
          <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
            <ActivityIndicator size="small" color={theme.primary} />

            <Text className="mt-2 text-sm text-textMuted dark:text-textMuted-dark">
              Loading businesses...
            </Text>
          </View>
        ) : isError && businesses.length === 0 ? (
          <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
            <CircleExclamationPoint size={24} color={theme.danger} />

            <Text className="mt-2 text-center text-sm text-textMuted dark:text-textMuted-dark">
              Unable to load businesses.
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
        ) : availableBusinesses.length === 0 ? (
          <View className="items-center rounded-2xl bg-white p-6 dark:bg-surface-dark">
            <Building2 size={22} color={theme.textLight} />

            <Text className="mt-2 text-center text-sm font-semibold text-text dark:text-text-dark">
              {search.trim()
                ? "No matching businesses"
                : currency
                  ? `No active businesses using ${currency.toUpperCase()}`
                  : "No active businesses yet"}
            </Text>

            <Text className="mt-1 text-center text-xs text-textMuted dark:text-textMuted-dark">
              {search.trim()
                ? "Try a different search or currency."
                : "Create businesses from More → Businesses."}
            </Text>
          </View>
        ) : (
          availableBusinesses.map((business) => {
            const selected = business.id === selectedBusinessId;

            return (
              <TouchableOpacity
                key={business.id}
                activeOpacity={0.75}
                onPress={() => handleSelect(business)}
                className={`mb-2 flex-row items-center rounded-2xl border p-4 ${
                  selected
                    ? "border-primary bg-primary/10"
                    : "border-border bg-white dark:border-border-dark dark:bg-surface-dark"
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-softGreen dark:bg-softGreen-dark">
                  <Building2 size={20} color={theme.primary} strokeWidth={2} />
                </View>

                <View className="ml-3 flex-1">
                  <Text
                    numberOfLines={1}
                    className="font-semibold text-text dark:text-text-dark"
                  >
                    {business.name}
                  </Text>

                  <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-textMuted dark:text-textMuted-dark"
                  >
                    {business.industry || "Business"} · {business.balance}{" "}
                    {business.currency}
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
          accessibilityLabel="Close business picker"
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
