import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Pressable,
  View,
} from "react-native";

import {
  Plus,
  Eye,
  EyeOff,
  Wallet,
  TrendingUp,
  Layers3,
  ArrowUpRight,
  ChevronRight,
  PieChart,
  Pencil,
  Trash2,
  X,
} from "lucide-react-native";

import { useMemo, useState } from "react";
import { router } from "expo-router";

import {
  useGetAccountsQuery,
  useDeleteAccountMutation,
  type Account,
} from "@/api/accountApi";

import AccountCard from "@/components/account/AccountCard";
import AccountFormModal from "@/components/account/AccountFormModal";
import AppHeader from "@/components/ui/Header/AppHeader";
import Text from "@/components/ui/Text/Text";
import AppView from "@/components/ui/Views/AppView";
import LiquidFinancialPattern from "@/components/brand/LiquidFintechPattern";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApiMutation } from "@/hooks/useApiMutation";

const PRIMARY = "#0B5D4A";
const BLUE = "#2563EB";
const ORANGE = "#EA580C";
const PURPLE = "#7C3AED";

export default function AccountsScreen() {
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [menuAccount, setMenuAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [showBalance, setShowBalance] = useState(true);

  const { data, isLoading, isFetching, isError, refetch } = useGetAccountsQuery(
    {
      page: 1,
      page_size: 20,
    },
  );

  const [deleteAccount, { isLoading: isDeleting }] =
    useDeleteAccountMutation();
  const { execute } = useApiMutation();

  const accounts = data?.results ?? [];

  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.is_active),
    [accounts],
  );

  const totalBalance = useMemo(() => {
    return activeAccounts.reduce(
      (total, account) => total + Number(account.balance || 0),
      0,
    );
  }, [activeAccounts]);

  const highestBalanceAccount = useMemo(() => {
    if (!activeAccounts.length) return null;

    return activeAccounts.reduce((highest, account) => {
      return Number(account.balance || 0) > Number(highest.balance || 0)
        ? account
        : highest;
    });
  }, [activeAccounts]);

  const averageBalance = useMemo(() => {
    if (!activeAccounts.length) return 0;

    return totalBalance / activeAccounts.length;
  }, [activeAccounts, totalBalance]);

  const largestAccountPercentage = useMemo(() => {
    if (!highestBalanceAccount || totalBalance <= 0) return 0;

    return Math.round(
      (Number(highestBalanceAccount.balance || 0) / totalBalance) * 100,
    );
  }, [highestBalanceAccount, totalBalance]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: "RWF",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const displayBalance = (amount: number) => {
    return showBalance ? formatCurrency(amount) : "••••••••";
  };

  const openCreateForm = () => {
    setEditingAccount(null);
    setShowAccountForm(true);
  };

  const openEditForm = (account: Account) => {
    setMenuAccount(null);
    setEditingAccount(account);
    setShowAccountForm(true);
  };

  const closeAccountForm = () => {
    setShowAccountForm(false);
    setEditingAccount(null);
  };

  const handleDelete = async () => {
    if (!deletingAccount || isDeleting) {
      return;
    }

    const accountId = deletingAccount.id;

    const result = await execute(() => deleteAccount(accountId).unwrap(), {
      showSuccess: true,
      successMessage: "Account deleted successfully.",
    });

    if (result.success) {
      setDeletingAccount(null);
    }
  };

  const handleAccountPress = (id: number) => {
    router.push(`/account/${id}`);
  };
  const insets = useSafeAreaInsets();
  return (
    <AppView
      className="flex-1 bg-background dark:bg-background-dark"
      style={{
        paddingBottom: insets.bottom * 3.35,
      }}
    >
      {/* ========================================================= */}
      {/* APP HEADER */}
      {/* ========================================================= */}

      <AppHeader
        title="My Accounts"
        showBack={true}
        onMenuPress={() => {
          // Drawer will be connected here
        }}
        rightIcon={Plus}
        onRightPress={() => openCreateForm()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={() => {
              refetch();
            }}
            tintColor={PRIMARY}
          />
        }
        contentContainerStyle={{
          paddingBottom: 40,
        }}
      >
        {/* ========================================================= */}
        {/* PAGE INTRO */}
        {/* ========================================================= */}

        {/*  <AppView className="px-5 pt-5">
          <AppView className="flex-row items-center justify-between">
            <AppView className="flex-1 pr-4">
              <Text className="text-2xl font-bold text-text dark:text-text-dark">
                Your money
              </Text>

              <Text className="mt-1 text-sm leading-5 text-textMuted dark:text-textMuted-dark">
                Everything you own, in one place.
              </Text>
            </AppView>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => openCreateForm()}
              className="h-11 w-11 items-center justify-center rounded-full bg-primary"
            >
              <Plus size={21} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
          </AppView>
        </AppView>
        */}

        {/* ========================================================= */}
        {/* BALANCE HERO */}
        {/* ========================================================= */}

        <AppView className="mx-5 mt-6 overflow-hidden rounded-[28px] bg-primary">
          <AppView className="relative p-5 bg-primary">
            {/* Top row */}
            <AppView className="absolute inset-0 bg-primary">
              <LiquidFinancialPattern />
            </AppView>
            <AppView className="flex-row items-center justify-between bg-primary">
              <AppView className="flex-row items-center bg-primary">
                <AppView className="h-10 w-10 items-center justify-center rounded-2xl bg-white/15">
                  <Wallet size={20} color="#FFFFFF" strokeWidth={2} />
                </AppView>

                <AppView className="ml-3 bg-primary">
                  <Text className="text-xs font-medium text-white/70">
                    Total portfolio
                  </Text>

                  <Text className="mt-0.5 text-xs text-white/50">
                    {activeAccounts.length}{" "}
                    {activeAccounts.length === 1
                      ? "active account"
                      : "active accounts"}
                  </Text>
                </AppView>
              </AppView>

              <Pressable
                onPress={() => setShowBalance((value) => !value)}
                className="h-9 w-9 items-center justify-center rounded-full bg-white/10"
              >
                {showBalance ? (
                  <EyeOff size={17} color="#FFFFFF" />
                ) : (
                  <Eye size={17} color="#FFFFFF" />
                )}
              </Pressable>
            </AppView>

            {/* Main balance */}
            <Text
              className="mt-7 text-[32px] font-extrabold tracking-tight text-white"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {displayBalance(totalBalance)}
            </Text>

            <Text className="mt-1 text-xs text-white/60">
              Available across your active accounts
            </Text>

            {/* Divider */}
            <AppView className="my-5 h-px bg-white/10" />

            {/* Hero footer */}
            <AppView className="flex-row items-center justify-between bg-primary">
              <AppView className="flex-1 bg-primary">
                <Text className="text-[11px] font-medium uppercase tracking-wide text-white/50">
                  Largest account
                </Text>

                <Text
                  className="mt-1 text-sm font-semibold text-white"
                  numberOfLines={1}
                >
                  {highestBalanceAccount?.name ?? "No accounts"}
                </Text>
              </AppView>

              <AppView className="items-end bg-primary">
                <Text className="text-sm font-bold text-white">
                  {highestBalanceAccount
                    ? displayBalance(Number(highestBalanceAccount.balance || 0))
                    : "—"}
                </Text>

                {highestBalanceAccount && (
                  <Text className="mt-0.5 text-[11px] text-white/50">
                    {largestAccountPercentage}% of portfolio
                  </Text>
                )}
              </AppView>
            </AppView>
          </AppView>
        </AppView>

        {/* ========================================================= */}
        {/* PORTFOLIO SNAPSHOT */}
        {/* ========================================================= */}

        {activeAccounts.length > 0 && (
          <AppView className="mt-5 px-5">
            <AppView className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-text dark:text-text-dark">
                Portfolio snapshot
              </Text>

              <PieChart size={18} color={PURPLE} strokeWidth={2} />
            </AppView>

            <AppView className="flex-row gap-3">
              {/* Accounts */}
              <AppView className="flex-1 rounded-2xl bg-white p-4 dark:bg-surface-dark">
                <AppView className="h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950">
                  <Layers3 size={18} color={BLUE} strokeWidth={2} />
                </AppView>

                <Text className="mt-4 text-xs text-textMuted dark:text-textMuted-dark">
                  Accounts
                </Text>

                <Text className="mt-1 text-xl font-bold text-text dark:text-text-dark">
                  {activeAccounts.length}
                </Text>
              </AppView>

              {/* Average */}
              <AppView className="flex-1 rounded-2xl bg-white p-4 dark:bg-surface-dark">
                <AppView className="h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950">
                  <TrendingUp size={18} color="#D97706" strokeWidth={2} />
                </AppView>

                <Text className="mt-4 text-xs text-textMuted dark:text-textMuted-dark">
                  Average balance
                </Text>

                <Text
                  className="mt-1 text-base font-bold text-text dark:text-text-dark"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {showBalance ? formatCurrency(averageBalance) : "••••"}
                </Text>
              </AppView>

              {/* Portfolio */}
              <AppView className="flex-1 rounded-2xl bg-white p-4 dark:bg-surface-dark">
                <AppView className="h-9 w-9 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950">
                  <Wallet size={18} color={PURPLE} strokeWidth={2} />
                </AppView>

                <Text className="mt-4 text-xs text-textMuted dark:text-textMuted-dark">
                  Portfolio
                </Text>

                <Text
                  className="mt-1 text-base font-bold text-text dark:text-text-dark"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {showBalance ? formatCurrency(totalBalance) : "••••"}
                </Text>
              </AppView>
            </AppView>
          </AppView>
        )}

        {/* ========================================================= */}
        {/* ACCOUNTS */}
        {/* ========================================================= */}

        <AppView className="mt-7 px-5">
          <AppView className="mb-4 flex-row items-end justify-between">
            <AppView>
              <Text className="text-lg font-bold text-text dark:text-text-dark">
                Your accounts
              </Text>

              <Text className="mt-1 text-xs text-textMuted dark:text-textMuted-dark">
                Bank, mobile money, cash and savings
              </Text>
            </AppView>

            {activeAccounts.length > 0 && (
              <Text className="text-xs font-semibold text-primary">
                {activeAccounts.length} total
              </Text>
            )}
          </AppView>

          {/* ======================================================= */}
          {/* LOADING */}
          {/* ======================================================= */}

          {isLoading && (
            <AppView className="rounded-2xl bg-surface p-5 dark:bg-surface-dark">
              <Text className="text-sm text-textMuted dark:text-textMuted-dark">
                Loading accounts...
              </Text>
            </AppView>
          )}

          {/* ======================================================= */}
          {/* ERROR */}
          {/* ======================================================= */}

          {!isLoading && isError && (
            <AppView className="rounded-2xl bg-surface p-5 dark:bg-surface-dark">
              <AppView className="h-10 w-10 items-center justify-center rounded-full bg-red-50 dark:bg-red-950">
                <Text className="font-bold text-red-600">!</Text>
              </AppView>

              <Text className="mt-3 font-semibold text-text dark:text-text-dark">
                Unable to load accounts
              </Text>

              <Text className="mt-1 text-sm leading-5 text-textMuted dark:text-textMuted-dark">
                Check your connection and try again.
              </Text>

              <TouchableOpacity
                onPress={refetch}
                activeOpacity={0.8}
                className="mt-4 self-start rounded-xl bg-primary px-4 py-2.5"
              >
                <Text className="font-semibold text-white">Try again</Text>
              </TouchableOpacity>
            </AppView>
          )}

          {/* ======================================================= */}
          {/* EMPTY STATE */}
          {/* ======================================================= */}

          {!isLoading && !isError && activeAccounts.length === 0 && (
            <AppView className="overflow-hidden rounded-[28px] bg-white px-6 py-10 dark:bg-surface-dark">
              <AppView className="items-center">
                <AppView className="h-20 w-20 items-center justify-center rounded-[26px] bg-primary/10">
                  <Wallet size={34} color={PRIMARY} strokeWidth={1.8} />
                </AppView>

                <Text className="mt-5 text-xl font-bold text-text dark:text-text-dark">
                  Start your portfolio
                </Text>

                <Text className="mt-2 max-w-[290px] text-center text-sm leading-5 text-textMuted dark:text-textMuted-dark">
                  Add your bank, mobile money, cash, or savings account to start
                  tracking your money.
                </Text>

                <TouchableOpacity
                  onPress={() => openCreateForm()}
                  activeOpacity={0.8}
                  className="mt-6 flex-row items-center rounded-xl bg-primary px-5 py-3"
                >
                  <Plus size={18} color="#FFFFFF" />

                  <Text className="ml-2 font-semibold text-white">
                    Add first account
                  </Text>
                </TouchableOpacity>
              </AppView>
            </AppView>
          )}

          {/* ======================================================= */}
          {/* ACCOUNT LIST */}
          {/* ======================================================= */}

          {!isLoading &&
            !isError &&
            activeAccounts.map((account) => (
              <AppView key={account.id} className="mb-3">
                <AccountCard
                  account={account}
                  onPress={() => handleAccountPress(account.id)}
                  onMenuPress={() => setMenuAccount(account)}
                />
              </AppView>
            ))}
        </AppView>

        {/* ========================================================= */}
        {/* ADD ACCOUNT CTA */}
        {/* ========================================================= */}

        {activeAccounts.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openCreateForm()}
            className="mx-5 mt-2 flex-row items-center justify-between rounded-2xl border border-primary/15 bg-primary/5 px-4 py-4"
          >
            <AppView className="flex-row items-center bg-transparent">
              <AppView className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Plus size={18} color={PRIMARY} strokeWidth={2.3} />
              </AppView>

              <AppView className="ml-3 bg-transparent">
                <Text className="text-sm font-bold text-text dark:text-text-dark">
                  Add another account
                </Text>

                <Text className="mt-0.5 text-xs text-textMuted dark:text-textMuted-dark">
                  Connect another place where you keep money
                </Text>
              </AppView>
            </AppView>

            <ChevronRight size={19} color={PRIMARY} strokeWidth={2} />
          </TouchableOpacity>
        )}

        {/* ========================================================= */}
        {/* FOOTER INSIGHT */}
        {/* ========================================================= */}

        {activeAccounts.length > 1 && highestBalanceAccount && (
          <AppView className="mx-5 mt-5 flex-row items-center rounded-2xl bg-blue-50 px-4 py-3.5 dark:bg-blue-950/40">
            <AppView className="h-9 w-9 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900">
              <ArrowUpRight size={18} color={BLUE} strokeWidth={2} />
            </AppView>

            <AppView className="ml-3 flex-1 bg-transparent">
              <Text className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                Portfolio insight
              </Text>

              <Text className="mt-0.5 text-xs leading-4 text-blue-600 dark:text-blue-400">
                {highestBalanceAccount.name} currently holds the largest share
                of your available funds.
              </Text>
            </AppView>
          </AppView>
        )}
      </ScrollView>

      {/* ========================================================= */}
      {/* ACCOUNT FORM */}
      {/* ========================================================= */}

      <AccountFormModal
        key={editingAccount ? `edit-${editingAccount.id}` : "create"}
        visible={showAccountForm}
        account={editingAccount}
        onClose={closeAccountForm}
      />

      {/* ========================================================= */}
      {/* ACCOUNT OPTIONS MENU */}
      {/* ========================================================= */}

      <Modal
        visible={menuAccount !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuAccount(null)}
      >
        <View className="flex-1 justify-end">
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setMenuAccount(null)}
            className="absolute inset-0 bg-black/40"
          />

          <View className="rounded-t-[32px] bg-background px-5 pb-8 pt-5 dark:bg-background-dark">
            <View className="mb-5 items-center">
              <View className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
            </View>

            <Text className="text-lg font-bold text-text dark:text-text-dark">
              {menuAccount?.name}
            </Text>

            <Text className="mt-1 text-sm text-textMuted dark:text-textMuted-dark">
              Choose an action for this account
            </Text>

            <TouchableOpacity
              onPress={() => menuAccount && openEditForm(menuAccount)}
              activeOpacity={0.8}
              className="mt-6 flex-row items-center rounded-2xl border border-border bg-white p-4 dark:border-border-dark dark:bg-surface-dark"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Pencil size={19} color="#0B5D4A" strokeWidth={2} />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-semibold text-text dark:text-text-dark">
                  Edit account
                </Text>

                <Text className="mt-0.5 text-xs text-textMuted dark:text-textMuted-dark">
                  Change the name or account type
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                const account = menuAccount;
                setMenuAccount(null);
                setDeletingAccount(account);
              }}
              activeOpacity={0.8}
              className="mt-3 flex-row items-center rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/30"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/40">
                <Trash2 size={19} color="#DC2626" strokeWidth={2} />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-semibold text-red-600 dark:text-red-400">
                  Delete account
                </Text>

                <Text className="mt-0.5 text-xs text-red-500/80 dark:text-red-400/70">
                  You will be asked to confirm before deleting
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMenuAccount(null)}
              className="mt-5 items-center rounded-2xl py-3"
            >
              <Text className="font-semibold text-textMuted dark:text-textMuted-dark">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ========================================================= */}
      {/* DELETE CONFIRMATION */}
      {/* ========================================================= */}

      <Modal
        visible={deletingAccount !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isDeleting) setDeletingAccount(null);
        }}
      >
        <View className="flex-1 items-center justify-center px-5 bg-black/40">
          <View className="w-full rounded-3xl bg-background p-6 dark:bg-background-dark">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/40">
              <Trash2 size={24} color="#DC2626" />
            </View>

            <Text className="mt-4 text-lg font-bold text-text dark:text-text-dark">
              Delete account?
            </Text>

            <Text className="mt-2 text-sm leading-5 text-textMuted dark:text-textMuted-dark">
              Are you sure you want to delete{" "}
              <Text className="font-semibold text-text dark:text-text-dark">
                {deletingAccount?.name}
              </Text>
              ? This action cannot be undone.
            </Text>

            <View className="mt-6 flex-row gap-3">
              <TouchableOpacity
                onPress={() => setDeletingAccount(null)}
                disabled={isDeleting}
                className="flex-1 items-center rounded-2xl border border-border bg-white py-3.5 dark:border-border-dark dark:bg-surface-dark"
              >
                <Text className="font-semibold text-text dark:text-text-dark">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDelete}
                disabled={isDeleting}
                className="flex-1 flex-row items-center justify-center rounded-2xl bg-red-600 py-3.5"
              >
                {isDeleting && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}

                <Text className="ml-1 font-semibold text-white">
                  {isDeleting ? "Deleting..." : "Delete"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setDeletingAccount(null)}
              disabled={isDeleting}
              className="mt-3 items-center py-2"
            >
              <X size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AppView>
  );
}
