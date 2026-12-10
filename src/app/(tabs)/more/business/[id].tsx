import { useState } from "react";

import {
  ActivityIndicator,
  Alert as NativeAlert,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CircleExclamationPoint,
  Pencil,
  RotateCcw,
} from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppHeader from "@/components/ui/Header/AppHeader";
import Text from "@/components/ui/Text/Text";
import TransactionCard from "@/components/account/TransactionCard";
import TransactionFormModal from "@/components/account/TransactionFormModal";
import BusinessFormModal from "@/components/business/BusinessFormModal";
import {
  useDeactivateBusinessMutation,
  useGetBusinessPerformanceQuery,
  useGetBusinessQuery,
  useGetBusinessTransactionsQuery,
  useUpdateBusinessMutation,
} from "@/api/businessApi";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useTheme } from "@/hooks/use-theme";

type EntryFilter = "all" | "income" | "expense";

const ENTRY_FILTERS: { value: EntryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
];

const formatMoney = (value: string | number | undefined) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatMonth = (value: string) => {
  const [year, month] = value.split("-").map(Number);

  if (!year || !month) {
    return value;
  }

  return new Date(year, month - 1, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
};

export default function BusinessDetailScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();

  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const businessId = Number(rawId);
  const hasValidId = Number.isFinite(businessId) && businessId > 0;

  const [entryFilter, setEntryFilter] = useState<EntryFilter>("all");
  const [editVisible, setEditVisible] = useState(false);
  const [formSession, setFormSession] = useState(0);
  const [transactionVisible, setTransactionVisible] = useState(false);
  const [transactionKind, setTransactionKind] = useState<
    "income" | "expense"
  >("income");

  const {
    data: business,
    isLoading,
    isFetching: isFetchingBusiness,
    isError,
    refetch: refetchBusiness,
  } = useGetBusinessQuery(businessId, { skip: !hasValidId });

  const {
    data: transactionsData,
    isLoading: isLoadingTransactions,
    isFetching: isFetchingTransactions,
    refetch: refetchTransactions,
  } = useGetBusinessTransactionsQuery(
    {
      id: businessId,
      params: {
        page_size: 50,
        transaction_type:
          entryFilter === "all" ? undefined : entryFilter,
      },
    },
    { skip: !hasValidId },
  );

  const {
    data: performanceEnvelope,
    isLoading: isLoadingPerformance,
    refetch: refetchPerformance,
  } = useGetBusinessPerformanceQuery(businessId, { skip: !hasValidId });

  const [deactivateBusiness, { isLoading: isDeactivating }] =
    useDeactivateBusinessMutation();
  const [updateBusiness, { isLoading: isReactivating }] =
    useUpdateBusinessMutation();
  const { execute } = useApiMutation();

  const performance = performanceEnvelope?.data;
  const transactions = transactionsData?.results ?? [];
  const isActive = business?.is_active ?? false;

  const openTransactionForm = (kind: "income" | "expense") => {
    setTransactionKind(kind);
    setTransactionVisible(true);
  };

  const openEdit = () => {
    if (!business) {
      return;
    }

    setFormSession((session) => session + 1);
    setEditVisible(true);
  };

  const refreshAll = () => {
    refetchBusiness();
    refetchTransactions();
    refetchPerformance();
  };

  const handleReactivate = async () => {
    if (!business) {
      return;
    }

    await execute(
      () =>
        updateBusiness({
          id: business.id,
          data: { is_active: true },
        }).unwrap(),
      {
        showSuccess: true,
        successMessage: "Business reactivated.",
      },
    );
  };

  const handleDeactivate = () => {
    if (!business || isDeactivating) {
      return;
    }

    NativeAlert.alert(
      "Archive business?",
      `"${business.name}" will keep all of its transactions and balance, but new income and expense entries will be blocked until you reactivate it.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Archive",
          style: "destructive",
          onPress: async () => {
            const result = await execute(
              () => deactivateBusiness(business.id).unwrap(),
              {
                showSuccess: true,
                successMessage: "Business archived.",
              },
            );

            if (result.success) {
              refreshAll();
            }
          },
        },
      ],
    );
  };

  if (!hasValidId || (isError && !business)) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark">
        <AppHeader title="Business" showBack showProfile={false} />

        <View className="flex-1 items-center justify-center px-8">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-danger/10">
            <CircleExclamationPoint size={26} color={theme.danger} />
          </View>

          <Text className="mt-4 text-center text-base font-semibold text-text dark:text-text-dark">
            Unable to load this business
          </Text>

          <Text className="mt-1 text-center text-sm text-textMuted dark:text-textMuted-dark">
            It may have been removed, or your connection is offline.
          </Text>

          <TouchableOpacity
            onPress={() => router.back()}
            className="mt-5 rounded-xl bg-primary px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading && !business) {
    return (
      <View className="flex-1 bg-background dark:bg-background-dark">
        <AppHeader title="Business" showBack showProfile={false} />

        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.primary} />

          <Text className="mt-3 text-sm text-textMuted dark:text-textMuted-dark">
            Loading business...
          </Text>
        </View>
      </View>
    );
  }

  if (!business) {
    return null;
  }

  const monthly = performance?.monthly ?? [];
  const categories = performance?.by_category ?? [];
  const netIsNegative = Number(performance?.net ?? business.balance) < 0;

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <AppHeader
        title={business.name}
        showBack
        showProfile={false}
        rightIcon={Pencil}
        onRightPress={openEdit}
        rightIconLabel="Edit business"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom * 3.5 }}
        refreshControl={
          <RefreshControl
            refreshing={
              isFetchingBusiness ||
              isFetchingTransactions ||
              isLoadingPerformance
            }
            onRefresh={refreshAll}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        {/* Balance hero */}
        <View className="mx-5 mt-5 overflow-hidden rounded-[28px] bg-primary">
          <View className="relative p-5">
            <View className="absolute -right-10 -top-12 h-36 w-36 rounded-full border border-white/10" />
            <View className="absolute -right-1 -top-3 h-20 w-20 rounded-full border border-white/10" />

            <View className="flex-row items-start justify-between">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                <Building2 size={23} color="#FFFFFF" strokeWidth={2} />
              </View>

              <View
                className={`rounded-full px-3 py-1 ${
                  isActive ? "bg-white/15" : "bg-black/20"
                }`}
              >
                <Text className="text-[10px] font-semibold uppercase tracking-wider text-white/85">
                  {isActive ? "Active" : "Archived"}
                </Text>
              </View>
            </View>

            <Text className="mt-4 text-xs font-medium uppercase tracking-wider text-white/60">
              {business.industry || "Business"}
            </Text>

            <Text className="mt-1 text-3xl font-extrabold text-white">
              {formatMoney(business.balance)}{" "}
              <Text className="text-base font-bold text-white/70">
                {business.currency}
              </Text>
            </Text>

            <Text className="mt-1 text-xs text-white/60">
              Business balance · {business.transaction_count}{" "}
              {business.transaction_count === 1 ? "entry" : "entries"}
            </Text>

            {business.description ? (
              <Text className="mt-3 text-sm leading-5 text-white/70">
                {business.description}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Archived notice */}
        {!isActive && (
          <View
            style={{
              backgroundColor: `${theme.orange}14`,
              borderColor: `${theme.orange}33`,
            }}
            className="mx-5 mt-4 rounded-2xl border p-4"
          >
            <View className="flex-row items-start">
              <Archive size={18} color={theme.orange} />

              <Text className="ml-2 flex-1 text-sm leading-5 text-textSecondary dark:text-textSecondary-dark">
                This business is archived. Its history and balance are kept,
                but new entries are blocked.
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleReactivate}
              disabled={isReactivating}
              className={`mt-3 flex-row items-center self-start rounded-xl bg-primary px-4 py-2.5 ${
                isReactivating ? "opacity-60" : ""
              }`}
              accessibilityRole="button"
            >
              {isReactivating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <RotateCcw size={15} color="#FFFFFF" />
              )}

              <Text className="ml-1.5 text-sm font-semibold text-white">
                Reactivate
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick actions */}
        {isActive && (
          <View className="mx-5 mt-4 flex-row gap-3">
            <TouchableOpacity
              onPress={() => openTransactionForm("income")}
              activeOpacity={0.8}
              className="flex-1 flex-row items-center rounded-2xl border border-border bg-white px-4 py-4 dark:border-border-dark dark:bg-surface-dark"
              accessibilityRole="button"
            >
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-success/10">
                <ArrowDownLeft size={18} color={theme.success} />
              </View>

              <Text className="ml-2 text-sm font-semibold text-text dark:text-text-dark">
                Add income
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => openTransactionForm("expense")}
              activeOpacity={0.8}
              className="flex-1 flex-row items-center rounded-2xl border border-border bg-white px-4 py-4 dark:border-border-dark dark:bg-surface-dark"
              accessibilityRole="button"
            >
              <View
                style={{ backgroundColor: `${theme.orange}14` }}
                className="h-9 w-9 items-center justify-center rounded-xl"
              >
                <ArrowUpRight size={18} color={theme.orange} />
              </View>

              <Text className="ml-2 text-sm font-semibold text-text dark:text-text-dark">
                Add expense
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Summary */}
        <View className="mx-5 mt-4 rounded-[24px] bg-white p-4 dark:bg-surface-dark">
          <Text className="text-base font-bold text-text dark:text-text-dark">
            Summary
          </Text>

          {isLoadingPerformance && !performance ? (
            <View className="items-center py-5">
              <ActivityIndicator size="small" color={theme.primary} />
            </View>
          ) : (
            <>
              <View className="mt-4 flex-row">
                <SummaryStat
                  label="Income"
                  value={formatMoney(performance?.income)}
                  currency={business.currency}
                  color={theme.success}
                />

                <View className="mx-2 h-10 w-px bg-border dark:bg-border-dark" />

                <SummaryStat
                  label="Expenses"
                  value={formatMoney(performance?.expenses)}
                  currency={business.currency}
                  color={theme.danger}
                />

                <View className="mx-2 h-10 w-px bg-border dark:bg-border-dark" />

                <SummaryStat
                  label="Net"
                  value={formatMoney(performance?.net ?? business.balance)}
                  currency={business.currency}
                  color={netIsNegative ? theme.danger : theme.primary}
                />
              </View>

              <Text className="mt-4 text-xs text-textMuted dark:text-textMuted-dark">
                Money moves through your real accounts, so account balances
                stay accurate.
              </Text>
            </>
          )}
        </View>

        {/* Entries */}
        <View className="mx-5 mt-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-bold text-text dark:text-text-dark">
              Entries
            </Text>

            <Text className="text-xs font-medium text-textMuted dark:text-textMuted-dark">
              {transactionsData?.count ?? business.transaction_count}
            </Text>
          </View>

          <View className="mt-3 flex-row gap-2">
            {ENTRY_FILTERS.map((filter) => {
              const active = entryFilter === filter.value;

              return (
                <TouchableOpacity
                  key={filter.value}
                  onPress={() => setEntryFilter(filter.value)}
                  className={
                    active
                      ? "rounded-full bg-primary px-4 py-2"
                      : "rounded-full border border-border bg-white px-4 py-2 dark:border-border-dark dark:bg-surface-dark"
                  }
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    className={
                      active
                        ? "text-xs font-semibold text-white"
                        : "text-xs font-semibold text-textSecondary dark:text-textSecondary-dark"
                    }
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isLoadingTransactions && transactions.length === 0 ? (
            <View className="mt-4 items-center rounded-[24px] bg-white py-8 dark:bg-surface-dark">
              <ActivityIndicator size="small" color={theme.primary} />
            </View>
          ) : transactions.length === 0 ? (
            <View className="mt-4 items-center rounded-[24px] bg-white px-6 py-8 dark:bg-surface-dark">
              <Building2 size={24} color={theme.textLight} />

              <Text className="mt-3 text-sm font-semibold text-text dark:text-text-dark">
                No entries yet
              </Text>

              <Text className="mt-1 text-center text-xs text-textMuted dark:text-textMuted-dark">
                {isActive
                  ? "Add income or an expense to start this business ledger."
                  : "Archived businesses keep their existing entries."}
              </Text>
            </View>
          ) : (
            <View className="mt-4 gap-2">
              {transactions.map((transaction) => (
                <TransactionCard
                  key={transaction.id}
                  transaction={transaction}
                  currency={business.currency}
                />
              ))}
            </View>
          )}
        </View>

        {/* Monthly performance */}
        {monthly.length > 0 && (
          <View className="mx-5 mt-6 rounded-[24px] bg-white p-4 dark:bg-surface-dark">
            <Text className="text-base font-bold text-text dark:text-text-dark">
              Monthly performance
            </Text>

            <View className="mt-3">
              {monthly.slice(-6).reverse().map((row, index) => (
                <View
                  key={row.month}
                  className={
                    index === 0
                      ? "py-2"
                      : "border-t border-border py-2 dark:border-border-dark"
                  }
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-text dark:text-text-dark">
                      {formatMonth(row.month)}
                    </Text>

                    <Text
                      className={`text-sm font-bold ${
                        Number(row.net) < 0 ? "text-danger" : "text-primary"
                      }`}
                    >
                      {Number(row.net) >= 0 ? "+" : ""}
                      {formatMoney(row.net)} {business.currency}
                    </Text>
                  </View>

                  <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                    In {formatMoney(row.income)} · Out{" "}
                    {formatMoney(row.expenses)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Category breakdown */}
        {categories.length > 0 && (
          <View className="mx-5 mt-4 rounded-[24px] bg-white p-4 dark:bg-surface-dark">
            <Text className="text-base font-bold text-text dark:text-text-dark">
              By category
            </Text>

            <View className="mt-3">
              {categories.map((category, index) => {
                const isIncome = category.transaction_type === "income";

                return (
                  <View
                    key={`${category.transaction_type}-${category.category_id ?? "none"}-${category.name}`}
                    className={`flex-row items-center justify-between ${
                      index === 0
                        ? "py-2"
                        : "border-t border-border py-2 dark:border-border-dark"
                    }`}
                  >
                    <View className="flex-1 pr-3">
                      <Text
                        numberOfLines={1}
                        className="text-sm font-semibold text-text dark:text-text-dark"
                      >
                        {category.name}
                      </Text>

                      <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                        {isIncome ? "Income" : "Expense"} · {category.count}{" "}
                        {category.count === 1 ? "entry" : "entries"}
                      </Text>
                    </View>

                    <Text
                      className={`text-sm font-bold ${
                        isIncome ? "text-primary" : "text-text dark:text-text-dark"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatMoney(category.total)} {business.currency}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Archive action */}
        {isActive && (
          <TouchableOpacity
            onPress={handleDeactivate}
            disabled={isDeactivating}
            className={`mx-5 mt-6 flex-row items-center justify-center rounded-2xl border border-danger/30 px-4 py-3.5 ${
              isDeactivating ? "opacity-60" : ""
            }`}
            accessibilityRole="button"
          >
            {isDeactivating ? (
              <ActivityIndicator size="small" color={theme.danger} />
            ) : (
              <Archive size={16} color={theme.danger} />
            )}

            <Text className="ml-2 text-sm font-semibold text-danger">
              Archive business
            </Text>
          </TouchableOpacity>
        )}

        <View className="mx-5 mt-4 rounded-[18px] border border-border bg-white px-4 py-3 dark:border-border-dark dark:bg-surface-dark">
          <Text className="text-xs leading-5 text-textMuted dark:text-textMuted-dark">
            Businesses are never deleted. Archiving keeps every entry and can be
            undone at any time.
          </Text>
        </View>
      </ScrollView>

      <BusinessFormModal
        key={formSession}
        visible={editVisible}
        business={business}
        onClose={() => setEditVisible(false)}
      />

      <TransactionFormModal
        visible={transactionVisible}
        business={business}
        transaction_kind={transactionKind}
        onClose={() => setTransactionVisible(false)}
      />
    </View>
  );
}

function SummaryStat({
  label,
  value,
  currency,
  color,
}: {
  label: string;
  value: string;
  currency: string;
  color: string;
}) {
  return (
    <View className="flex-1">
      <Text className="text-[11px] font-semibold uppercase tracking-wide text-textMuted dark:text-textMuted-dark">
        {label}
      </Text>

      <Text
        numberOfLines={1}
        style={{ color }}
        className="mt-1 text-sm font-bold"
      >
        {value}
      </Text>

      <Text className="mt-0.5 text-[10px] font-medium uppercase text-textMuted dark:text-textMuted-dark">
        {currency}
      </Text>
    </View>
  );
}
