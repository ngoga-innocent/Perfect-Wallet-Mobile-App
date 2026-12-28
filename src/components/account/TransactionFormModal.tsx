import {
  ActivityIndicator,
  Modal,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import Text from "@/components/ui/Text/Text";
import KeyboardAwareScrollView from "@/components/ui/Keyboard/KeyboardAwareScrollView";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  Tag,
  X,
} from "lucide-react-native";

import { createElement, useState } from "react";

import type { Account } from "@/api/accountApi";
import { useGetAccountsQuery } from "@/api/accountApi";
import type { Business } from "@/api/businessApi";
import type { Category } from "@/api/categoryApi";
import {
  useCreateTransactionMutation,
  type TransactionType,
} from "@/api/transactionApi";
import { useApiMutation } from "@/hooks/useApiMutation";
import BusinessPickerModal from "@/components/business/BusinessPickerModal";
import CategoryPickerModal from "@/components/categories/CategoryPickerModal";
import {
  getCategoryColor,
  getCategoryIcon,
} from "@/constants/categoryOptions";
interface TransactionFormModalProps {
  visible: boolean;
  account?: Account;
  /**
   * Prefills and locks the transaction type. Business quick actions use this
   * to open the form directly on "income" or "expense".
   */
  transaction_kind?: TransactionType;
  /**
   * Prefills the business for transactions started from a business screen.
   * The user can still change or clear it while the type is income/expense.
   */
  business?: Business | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const TYPES: {
  value: TransactionType;
  label: string;
  description: string;
}[] = [
  {
    value: "income",
    label: "Income",
    description: "Money received",
  },
  {
    value: "expense",
    label: "Expense",
    description: "Money spent",
  },
  {
    value: "transfer",
    label: "Transfer",
    description: "Move money between accounts",
  },
];

export default function TransactionFormModal({
  visible,
  account: parentAccount,
  transaction_kind: parentTransactionKind,
  business: parentBusiness,
  onClose,
  onSuccess,
}: TransactionFormModalProps) {
  const [type, setType] = useState<TransactionType>(
    parentTransactionKind ?? "expense",
  );

  const [selectedAccount, setSelectedAccount] = useState<Account | null>(
    parentAccount ?? null,
  );

  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(
    parentBusiness ?? null,
  );
  const [businessPickerVisible, setBusinessPickerVisible] = useState(false);
  const [destinationAccount, setDestinationAccount] = useState<Account | null>(
    null,
  );

  const { execute } = useApiMutation();

  const [createTransaction, { isLoading, error }] =
    useCreateTransactionMutation();

  /*
   * The modal can now be opened from anywhere.
   *
   * We fetch accounts whenever the modal is visible because:
   * - Independent mode needs them for source-account selection.
   * - Transfer mode needs them for destination-account selection.
   */
  const {
    data: accountsData,
    isLoading: isLoadingAccounts,
    isFetching: isFetchingAccounts,
  } = useGetAccountsQuery(undefined, {
    skip: !visible,
  });

  const accounts = accountsData?.results ?? [];

  /*
   * If an account was supplied by the parent, that account
   * remains the source account.
   *
   * Otherwise the user must select one.
   */
  const sourceAccount = parentAccount ?? selectedAccount;

  /*
   * A business entry must use an account in the business currency. Once a
   * business is selected, only matching accounts are offered.
   */
  const businessCurrencyMatches =
    !selectedBusiness ||
    !sourceAccount ||
    sourceAccount.currency.toUpperCase() ===
      selectedBusiness.currency.toUpperCase();

  const availableSourceAccounts = accounts.filter(
    (item: Account) =>
      item.is_active &&
      (!selectedBusiness ||
        item.currency.toUpperCase() ===
          selectedBusiness.currency.toUpperCase()),
  );

  const selectedType = TYPES.find((item) => item.value === type);

  /*
   * Reset the form every time the modal opens. Reinitialising from the
   * Modal's onShow callback (instead of an effect) avoids synchronous
   * setState during render/effects and matches the initial state below.
   */
  const resetForm = () => {
    setType(parentTransactionKind ?? "expense");
    setSelectedAccount(parentAccount ?? null);
    setAmount("");
    setFee("");
    setDescription("");
    setCategory(null);
    setCategoryPickerVisible(false);
    setSelectedBusiness(parentBusiness ?? null);
    setBusinessPickerVisible(false);
    setDestinationAccount(null);
  };

  /*
   * Only active accounts other than the source
   * can be transfer destinations.
   */
  const destinationAccounts = accounts.filter(
    (item: any) => item.id !== sourceAccount?.id && item.is_active,
  );

  const handleClose = () => {
    if (businessPickerVisible) {
      setBusinessPickerVisible(false);
      return;
    }

    if (categoryPickerVisible) {
      setCategoryPickerVisible(false);
      return;
    }

    if (isLoading) {
      return;
    }

    setAmount("");
    setFee("");
    setDescription("");
    setCategory(null);
    setCategoryPickerVisible(false);
    setSelectedBusiness(parentBusiness ?? null);
    setBusinessPickerVisible(false);
    setDestinationAccount(null);
    setSelectedAccount(parentAccount ?? null);
    setType(parentTransactionKind ?? "expense");

    onClose();
  };

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);

    /*
     * Fees only apply to expenses and transfers, never income.
     */
    if (newType === "income") {
      setFee("");
    }

    /*
     * Destination only applies to transfers.
     */
    if (newType !== "transfer") {
      setDestinationAccount(null);
    }

    /*
     * Businesses only apply to income and expense entries.
     */
    if (newType === "transfer") {
      setSelectedBusiness(null);
      setBusinessPickerVisible(false);
    }

    /*
     * Categories only apply to income and expense. Also drop a category that
     * cannot be used for the newly selected type.
     */
    if (
      newType === "transfer" ||
      (category &&
        category.transaction_type !== "both" &&
        category.transaction_type !== newType)
    ) {
      setCategory(null);
    }
  };

  const handleSelectCategory = (nextCategory: Category | null) => {
    const previousDefault = category?.default_description?.trim() ?? "";
    const currentDescription = description.trim();

    /*
     * Mirror the API behaviour: only autofill from the category when the
     * description is empty, or still holds the previous category default.
     */
    if (
      nextCategory &&
      (!currentDescription || currentDescription === previousDefault)
    ) {
      setDescription(nextCategory.default_description ?? "");
    } else if (
      !nextCategory &&
      previousDefault &&
      currentDescription === previousDefault
    ) {
      // Removing a category also removes a description it had autofilled.
      setDescription("");
    }

    setCategory(nextCategory);
    setCategoryPickerVisible(false);
  };

  const handleSelectBusiness = (nextBusiness: Business | null) => {
    setSelectedBusiness(nextBusiness);

    /*
     * The account and business currencies must match. When the user picks a
     * business in a different currency, drop the account so they choose a
     * compatible one instead of sending a request the API will reject.
     */
    if (
      nextBusiness &&
      !parentAccount &&
      sourceAccount &&
      sourceAccount.currency.toUpperCase() !==
        nextBusiness.currency.toUpperCase()
    ) {
      setSelectedAccount(null);
    }

    setBusinessPickerVisible(false);
  };

  const numericAmount = Number(amount);
  const numericFee = fee.trim() === "" ? 0 : Number(fee);
  const hasValidFee = Number.isFinite(numericFee) && numericFee >= 0;
  const supportsFee = type === "expense" || type === "transfer";

  const handleSubmit = async () => {
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return;
    }
    if (supportsFee && !hasValidFee) {
      return;
    }
    if (!sourceAccount) {
      return;
    }
    if (type === "transfer" && !destinationAccount) {
      return;
    }
    if (!businessCurrencyMatches) {
      return;
    }

    try {
      await execute(
        () =>
          createTransaction({
            account: sourceAccount.id,
            transaction_type: type,
            amount: numericAmount.toFixed(2),
            ...(supportsFee ? { fee: numericFee.toFixed(2) } : {}),
            category_id: type === "transfer" ? null : (category?.id ?? null),
            business:
              type === "transfer" ? null : (selectedBusiness?.id ?? null),
            description: description.trim(),
            destination_account:
              type === "transfer" ? destinationAccount!.id : null,
            transaction_date: new Date().toISOString(),
          }).unwrap(),
        {
          showSuccess: true,
          successMessage: "Transaction Saved Successfully!",
        },
      );

      /*
       * API succeeded.
       *
       * RTK Query invalidates the appropriate
       * transaction/account caches.
       */

      onSuccess?.();

      onClose();

      /*
       * Reset after successful creation.
       */
      setAmount("");
      setFee("");
      setDescription("");
      setCategory(null);
      setSelectedBusiness(null);
      setDestinationAccount(null);
      setType("expense");
    } catch {
      /*
       * Error is already exposed through the
       * mutation's `error` state.
       *
       * We intentionally keep the modal open
       * so the user doesn't lose their input.
       */
    }
  };

  const hasValidAmount =
    amount.trim().length > 0 &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0;

  const canSubmit =
    !!sourceAccount &&
    hasValidAmount &&
    (!supportsFee || hasValidFee) &&
    !isLoading &&
    businessCurrencyMatches &&
    (type !== "transfer" || destinationAccount !== null);
  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onShow={resetForm}
        onRequestClose={handleClose}
      >
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[90%] rounded-t-[30px] bg-background px-5 pb-8 pt-5 dark:bg-background-dark">
          {/* Header */}

          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-4">
              <Text className="text-xl font-bold text-text dark:text-text-dark">
                Add transaction
              </Text>

              <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
                {sourceAccount?.name ?? "Choose Account"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              disabled={isLoading}
              className={`h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-surface-dark ${
                isLoading ? "opacity-40" : ""
              }`}
            >
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView style={{ marginTop: 24 }}>
            {/* Transaction type */}
            {/* Source account */}

            {!parentAccount && (
              <View>
                <Text className="mb-3 text-sm font-semibold text-text dark:text-text-dark">
                  Account
                </Text>

                {isLoadingAccounts || isFetchingAccounts ? (
                  <View className="items-center rounded-2xl border border-border bg-white p-5 dark:border-border-dark dark:bg-surface-dark">
                    <ActivityIndicator size="small" color="#0B5D4A" />

                    <Text className="mt-2 text-sm text-textMuted dark:text-textMuted-dark">
                      Loading accounts...
                    </Text>
                  </View>
                ) : availableSourceAccounts.length === 0 ? (
                  <View className="rounded-2xl bg-red-50 p-4 dark:bg-red-950/30">
                    <Text className="text-sm text-red-600 dark:text-red-400">
                      {selectedBusiness
                        ? `No active ${selectedBusiness.currency} accounts. Create one or pick a ${selectedBusiness.currency} business.`
                        : "You don't have any active accounts available."}
                    </Text>
                  </View>
                ) : (
                  availableSourceAccounts.map((item: Account) => {
                    const selected = selectedAccount?.id === item.id;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => {
                          setSelectedAccount(item);

                          /*
                           * A source account cannot also be the
                           * transfer destination.
                           */
                          if (destinationAccount?.id === item.id) {
                            setDestinationAccount(null);
                          }

                          /*
                           * Keep the business and account currencies in
                           * sync when switching accounts.
                           */
                          if (
                            selectedBusiness &&
                            item.currency.toUpperCase() !==
                              selectedBusiness.currency.toUpperCase()
                          ) {
                            setSelectedBusiness(null);
                          }
                        }}
                        disabled={isLoading}
                        activeOpacity={0.8}
                        className={`mb-2 flex-row items-center rounded-2xl border p-4 ${
                          selected
                            ? "border-primary bg-primary/10"
                            : "border-border bg-white dark:border-border-dark dark:bg-surface-dark"
                        }`}
                      >
                        <View className="flex-1">
                          <Text className="font-semibold text-text dark:text-text-dark">
                            {item.name}
                          </Text>

                          <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                            {item.balance} {item.currency}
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
              </View>
            )}
            {!parentTransactionKind && (
              <>
                <Text className="mb-3 text-sm font-semibold text-text dark:text-text-dark">
                  Transaction type
                </Text>

                {TYPES.map((item) => {
                  const selected = item.value === type;

                  return (
                    <TouchableOpacity
                      key={item.value}
                      onPress={() => handleTypeChange(item.value)}
                      disabled={isLoading}
                      activeOpacity={0.8}
                      className={`mb-2 flex-row items-center rounded-2xl border p-4 ${
                        selected
                          ? "border-primary bg-primary/10"
                          : "border-border bg-white dark:border-border-dark dark:bg-surface-dark"
                      }`}
                    >
                      <View
                        className={`h-11 w-11 items-center justify-center rounded-xl ${
                          selected
                            ? "bg-primary"
                            : "bg-background dark:bg-background-dark"
                        }`}
                      >
                        {item.value === "income" && (
                          <ArrowDownLeft
                            size={20}
                            color={selected ? "#FFFFFF" : "#0B5D4A"}
                          />
                        )}

                        {item.value === "expense" && (
                          <ArrowUpRight
                            size={20}
                            color={selected ? "#FFFFFF" : "#0B5D4A"}
                          />
                        )}

                        {item.value === "transfer" && (
                          <ArrowLeftRight
                            size={20}
                            color={selected ? "#FFFFFF" : "#0B5D4A"}
                          />
                        )}
                      </View>

                      <View className="ml-3">
                        <Text className="font-semibold text-text dark:text-text-dark">
                          {item.label}
                        </Text>

                        <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                          {item.description}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {/* Amount */}

            <View className="mt-5">
              <Text className="mb-2 text-sm font-semibold text-text dark:text-text-dark">
                Amount
              </Text>

              <View className="flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
                <Text className="mr-2 font-semibold text-textMuted dark:text-textMuted-dark">
                  {sourceAccount?.currency ?? "Rwf"}
                </Text>

                <TextInput
                  value={amount}
                  onChangeText={setAmount}
                  editable={!isLoading}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor="#94A3B8"
                  className="flex-1 py-4 text-lg font-semibold text-text dark:text-text-dark"
                />
              </View>
            </View>

            {/* Transaction fee (expense and transfer only) */}

            {supportsFee && (
              <View className="mt-5">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-text dark:text-text-dark">
                    Transaction fee
                  </Text>

                  <Text className="text-xs text-textMuted dark:text-textMuted-dark">
                    Optional
                  </Text>
                </View>

                <View className="flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
                  <Text className="mr-2 font-semibold text-textMuted dark:text-textMuted-dark">
                    {sourceAccount?.currency ?? "Rwf"}
                  </Text>

                  <TextInput
                    value={fee}
                    onChangeText={setFee}
                    editable={!isLoading}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor="#94A3B8"
                    className="flex-1 py-4 text-lg font-semibold text-text dark:text-text-dark"
                  />
                </View>

                <Text className="mt-2 text-xs text-textMuted dark:text-textMuted-dark">
                  Provider charges (mobile money, bank, or transfer fees) are
                  added to the amount deducted from your account.
                </Text>

                {!hasValidFee && (
                  <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
                    Enter a valid fee of 0 or more.
                  </Text>
                )}
              </View>
            )}

            {/* Total deducted preview */}

            {supportsFee && hasValidAmount && hasValidFee && (
              <View className="mt-4 flex-row items-center justify-between rounded-2xl bg-primary/10 px-4 py-3">
                <Text className="text-sm font-semibold text-text dark:text-text-dark">
                  {type === "transfer"
                    ? "Total deducted from account"
                    : "Total to be deducted"}
                </Text>

                <Text className="text-sm font-bold text-primary">
                  {(numericAmount + numericFee).toLocaleString()}{" "}
                  {sourceAccount?.currency ?? "RWF"}
                </Text>
              </View>
            )}

            {/* Business */}

            {type !== "transfer" && (
              <View className="mt-5">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-text dark:text-text-dark">
                    Business
                  </Text>

                  <Text className="text-xs text-textMuted dark:text-textMuted-dark">
                    Optional
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setBusinessPickerVisible(true)}
                  disabled={isLoading}
                  activeOpacity={0.8}
                  className="flex-row items-center rounded-2xl border border-border bg-white p-4 dark:border-border-dark dark:bg-surface-dark"
                  accessibilityRole="button"
                  accessibilityLabel={
                    selectedBusiness
                      ? `Business: ${selectedBusiness.name}`
                      : "Choose business"
                  }
                >
                  {selectedBusiness ? (
                    <>
                      <View className="h-10 w-10 items-center justify-center rounded-xl bg-softGreen dark:bg-softGreen-dark">
                        <Building2
                          size={19}
                          color="#0B5D4A"
                          strokeWidth={2}
                        />
                      </View>

                      <View className="ml-3 flex-1">
                        <Text
                          numberOfLines={1}
                          className="font-semibold text-text dark:text-text-dark"
                        >
                          {selectedBusiness.name}
                        </Text>

                        <Text
                          numberOfLines={1}
                          className="mt-1 text-xs text-textMuted dark:text-textMuted-dark"
                        >
                          {selectedBusiness.industry || "Business"} ·{" "}
                          {selectedBusiness.currency}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <View className="h-10 w-10 items-center justify-center rounded-xl bg-background dark:bg-background-dark">
                        <Building2 size={18} color="#0B5D4A" strokeWidth={2} />
                      </View>

                      <View className="ml-3 flex-1">
                        <Text className="font-semibold text-text dark:text-text-dark">
                          Select a business
                        </Text>

                        <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                          Optional, tracks this entry in a business
                        </Text>
                      </View>
                    </>
                  )}

                  <ChevronDown size={18} color="#64748B" />
                </TouchableOpacity>

                {!businessCurrencyMatches && (
                  <Text className="mt-2 text-xs text-red-600 dark:text-red-400">
                    This account uses {sourceAccount?.currency}, but{" "}
                    {selectedBusiness?.name} uses {selectedBusiness?.currency}.
                    Choose a matching account.
                  </Text>
                )}
              </View>
            )}

            {/* Category */}

            {type !== "transfer" && (
              <View className="mt-5">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-text dark:text-text-dark">
                    Category
                  </Text>

                  <Text className="text-xs text-textMuted dark:text-textMuted-dark">
                    Optional
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setCategoryPickerVisible(true)}
                  disabled={isLoading}
                  activeOpacity={0.8}
                  className="flex-row items-center rounded-2xl border border-border bg-white p-4 dark:border-border-dark dark:bg-surface-dark"
                  accessibilityRole="button"
                  accessibilityLabel={
                    category ? `Category: ${category.name}` : "Choose category"
                  }
                >
                  {category ? (
                    <>
                      <View
                        style={{
                          backgroundColor: `${getCategoryColor(category.color)}1A`,
                        }}
                        className="h-10 w-10 items-center justify-center rounded-xl"
                      >
                        {createElement(getCategoryIcon(category.icon), {
                          size: 19,
                          color: getCategoryColor(category.color),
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

                        {category.default_description ? (
                          <Text
                            numberOfLines={1}
                            className="mt-1 text-xs text-textMuted dark:text-textMuted-dark"
                          >
                            {category.default_description}
                          </Text>
                        ) : null}
                      </View>
                    </>
                  ) : (
                    <>
                      <View className="h-10 w-10 items-center justify-center rounded-xl bg-background dark:bg-background-dark">
                        <Tag size={18} color="#0B5D4A" strokeWidth={2} />
                      </View>

                      <View className="ml-3 flex-1">
                        <Text className="font-semibold text-text dark:text-text-dark">
                          Select a category
                        </Text>

                        <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                          Optional, helps organise your spending
                        </Text>
                      </View>
                    </>
                  )}

                  <ChevronDown size={18} color="#64748B" />
                </TouchableOpacity>
              </View>
            )}

            {/* Description */}

            <View className="mt-5">
              <Text className="mb-2 text-sm font-semibold text-text dark:text-text-dark">
                Description
              </Text>

              <TextInput
                value={description}
                onChangeText={setDescription}
                editable={!isLoading}
                placeholder={
                  type === "income"
                    ? "e.g. Salary"
                    : type === "expense"
                      ? "e.g. Groceries"
                      : "e.g. Transfer to savings"
                }
                placeholderTextColor="#94A3B8"
                multiline
                className="min-h-[90px] rounded-2xl border border-border bg-white px-4 py-4 text-text dark:border-border-dark dark:bg-surface-dark"
              />
            </View>

            {/* Transfer destination */}

            {type === "transfer" && (
              <View className="mt-5 rounded-2xl bg-primary/10 p-4">
                <Text className="font-semibold text-text dark:text-text-dark">
                  Destination account
                </Text>

                <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
                  Choose where the money should be transferred.
                </Text>

                {isLoadingAccounts || isFetchingAccounts ? (
                  <View className="mt-3 items-center rounded-xl bg-white p-5 dark:bg-surface-dark">
                    <ActivityIndicator size="small" color="#0B5D4A" />

                    <Text className="mt-2 text-sm text-textMuted dark:text-textMuted-dark">
                      Loading accounts...
                    </Text>
                  </View>
                ) : destinationAccounts.length === 0 ? (
                  <View className="mt-3 rounded-xl bg-white p-4 dark:bg-surface-dark">
                    <Text className="text-sm text-textMuted dark:text-textMuted-dark">
                      You don&apos;t have another active account available.
                    </Text>
                  </View>
                ) : (
                  <View className="mt-3">
                    {destinationAccounts.map((item: Account) => {
                      const selected = destinationAccount?.id === item.id;

                      return (
                        <TouchableOpacity
                          key={item.id}
                          onPress={() => setDestinationAccount(item)}
                          disabled={isLoading}
                          className={`mb-2 flex-row items-center rounded-xl border p-4 ${
                            selected
                              ? "border-primary bg-primary/10"
                              : "border-border bg-white dark:border-border-dark dark:bg-surface-dark"
                          }`}
                        >
                          <View className="flex-1">
                            <Text className="font-semibold text-text dark:text-text-dark">
                              {item.name}
                            </Text>

                            <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                              {item.balance} {item.currency}
                            </Text>
                          </View>

                          {selected && (
                            <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
                              <Check size={14} color="#FFFFFF" />
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* Error */}

            {error && (
              <View className="mt-4 rounded-2xl bg-red-50 p-4 dark:bg-red-950/30">
                <Text className="text-sm text-red-600 dark:text-red-400">
                  Unable to save the transaction. Please check your information
                  and try again.
                </Text>
              </View>
            )}

            {/* Submit */}

            <TouchableOpacity
              disabled={!canSubmit}
              onPress={handleSubmit}
              activeOpacity={0.8}
              className={`mt-7 mb-2 items-center rounded-2xl py-4 ${
                canSubmit ? "bg-primary" : "bg-primary/40"
              }`}
            >
              {isLoading ? (
                <View className="flex-row items-center">
                  <ActivityIndicator size="small" color="#FFFFFF" />

                  <Text className="ml-2 font-bold text-white">Saving...</Text>
                </View>
              ) : (
                <Text className="font-bold text-white">
                  Save {selectedType?.label.toLowerCase()}
                </Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>

        {/*
         * Rendered inside the form modal on purpose: iOS cannot present a
         * second Modal while this one is open, so the category picker uses
         * the inline presentation.
         */}
        <BusinessPickerModal
          presentation="inline"
          visible={businessPickerVisible}
          selectedBusinessId={selectedBusiness?.id ?? null}
          currency={sourceAccount?.currency}
          onSelect={handleSelectBusiness}
          onClose={() => setBusinessPickerVisible(false)}
        />

        <CategoryPickerModal
          presentation="inline"
          visible={categoryPickerVisible}
          transactionType={type === "income" ? "income" : "expense"}
          selectedCategoryId={category?.id ?? null}
          onSelect={handleSelectCategory}
          onClose={() => setCategoryPickerVisible(false)}
        />
      </View>
    </Modal>
  </>
  );
}
