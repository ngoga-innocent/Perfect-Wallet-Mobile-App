import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Building2,
  CircleExclamationPoint,
  Plus,
  Search,
} from "lucide-react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppHeader from "@/components/ui/Header/AppHeader";
import Text from "@/components/ui/Text/Text";
import BusinessCard from "@/components/business/BusinessCard";
import BusinessFormModal from "@/components/business/BusinessFormModal";
import { useGetBusinessesQuery, type Business } from "@/api/businessApi";
import { useTheme } from "@/hooks/use-theme";

const EMPTY_BUSINESSES: Business[] = [];

export default function BusinessesScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const { data, isLoading, isFetching, isError, refetch } =
    useGetBusinessesQuery({
      page_size: 100,
      ordering: "name",
    });

  const [search, setSearch] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [formSession, setFormSession] = useState(0);

  const businesses = data?.results ?? EMPTY_BUSINESSES;

  const filteredBusinesses = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return businesses;
    }

    return businesses.filter(
      (business) =>
        business.name.toLowerCase().includes(query) ||
        business.industry.toLowerCase().includes(query) ||
        business.description.toLowerCase().includes(query),
    );
  }, [businesses, search]);

  const activeBusinesses = filteredBusinesses.filter(
    (business) => business.is_active,
  );
  const archivedBusinesses = filteredBusinesses.filter(
    (business) => !business.is_active,
  );

  const activeCount = businesses.filter((business) => business.is_active).length;
  const archivedCount = businesses.length - activeCount;

  const openCreate = () => {
    setFormSession((session) => session + 1);
    setModalVisible(true);
  };

  const openBusiness = (business: Business) => {
    router.push(`/more/business/${business.id}`);
  };

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <AppHeader
        title="Businesses"
        showBack
        showProfile={false}
        rightIcon={Plus}
        onRightPress={openCreate}
        rightIconLabel="Add business"
      />

      {isLoading && !data ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.primary} />

          <Text className="mt-3 text-sm text-textMuted dark:text-textMuted-dark">
            Loading businesses...
          </Text>
        </View>
      ) : isError && !data ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-danger/10">
            <CircleExclamationPoint size={26} color={theme.danger} />
          </View>

          <Text className="mt-4 text-center text-base font-semibold text-text dark:text-text-dark">
            Unable to load businesses
          </Text>

          <Text className="mt-1 text-center text-sm text-textMuted dark:text-textMuted-dark">
            Check your connection and try again.
          </Text>

          <TouchableOpacity
            onPress={refetch}
            className="mt-5 rounded-xl bg-primary px-5 py-3"
          >
            <Text className="text-sm font-semibold text-white">Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom * 3.5,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={() => {
                refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        >
          <View className="mx-5 mt-5 flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
            <Search size={18} color={theme.textLight} />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search businesses"
              placeholderTextColor={theme.textLight}
              className="ml-2 flex-1 py-3 text-[15px] text-text dark:text-text-dark"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
          </View>

          {businesses.length > 0 && (
            <Text className="mx-5 mt-4 text-xs font-medium text-textMuted dark:text-textMuted-dark">
              {businesses.length}{" "}
              {businesses.length === 1 ? "business" : "businesses"} ·{" "}
              {activeCount} active
              {archivedCount > 0 ? ` · ${archivedCount} archived` : ""}
            </Text>
          )}

          {businesses.length === 0 ? (
            <EmptyState onCreate={openCreate} theme={theme} />
          ) : filteredBusinesses.length === 0 ? (
            <View className="mx-5 mt-10 items-center rounded-[24px] bg-white px-6 py-10 dark:bg-surface-dark">
              <Search size={26} color={theme.textLight} />

              <Text className="mt-3 text-base font-semibold text-text dark:text-text-dark">
                No matching businesses
              </Text>

              <Text className="mt-1 text-center text-sm text-textMuted dark:text-textMuted-dark">
                Try a different search.
              </Text>
            </View>
          ) : (
            <>
              {activeBusinesses.length > 0 && (
                <Section
                  title="Active"
                  count={activeBusinesses.length}
                  businesses={activeBusinesses}
                  onPress={openBusiness}
                />
              )}

              {archivedBusinesses.length > 0 && (
                <Section
                  title="Archived"
                  count={archivedBusinesses.length}
                  businesses={archivedBusinesses}
                  onPress={openBusiness}
                  muted
                />
              )}
            </>
          )}

          {businesses.length > 0 && (
            <View className="mx-5 mt-6 rounded-[18px] border border-border bg-white px-4 py-3 dark:border-border-dark dark:bg-surface-dark">
              <Text className="text-xs leading-5 text-textMuted dark:text-textMuted-dark">
                Businesses are never deleted. Archiving keeps every transaction
                and balance, but blocks new entries until you reactivate it.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      <BusinessFormModal
        key={formSession}
        visible={modalVisible}
        business={null}
        onClose={() => setModalVisible(false)}
      />
    </View>
  );
}

function Section({
  title,
  count,
  businesses,
  onPress,
  muted = false,
}: {
  title: string;
  count: number;
  businesses: Business[];
  onPress: (business: Business) => void;
  muted?: boolean;
}) {
  return (
    <View className="mt-6">
      <Text className="mb-3 px-5 text-xs font-semibold uppercase tracking-wider text-textMuted dark:text-textMuted-dark">
        {title} ({count})
      </Text>

      <View className={muted ? "mx-5 opacity-70" : "mx-5"}>
        <View className="overflow-hidden rounded-[24px] bg-white dark:bg-surface-dark">
          {businesses.map((business, index) => (
            <View key={business.id}>
              <BusinessCard
                business={business}
                onPress={() => onPress(business)}
              />

              {index !== businesses.length - 1 && (
                <View className="ml-[76px] h-px bg-border dark:bg-border-dark" />
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function EmptyState({
  onCreate,
  theme,
}: {
  onCreate: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View className="mx-5 mt-8 items-center rounded-[28px] bg-white px-6 py-10 dark:bg-surface-dark">
      <View className="h-16 w-16 items-center justify-center rounded-3xl bg-softGreen dark:bg-softGreen-dark">
        <Building2 size={28} color={theme.primary} strokeWidth={2} />
      </View>

      <Text className="mt-4 text-lg font-bold text-text dark:text-text-dark">
        No businesses yet
      </Text>

      <Text className="mt-1 text-center text-sm leading-5 text-textMuted dark:text-textMuted-dark">
        Track a shop, side hustle or company separately while its money still
        moves through your real accounts.
      </Text>

      <TouchableOpacity
        onPress={onCreate}
        className="mt-5 flex-row items-center rounded-xl bg-primary px-5 py-3"
        accessibilityRole="button"
      >
        <Plus size={17} color="#FFFFFF" />

        <Text className="ml-1.5 text-sm font-semibold text-white">
          Create business
        </Text>
      </TouchableOpacity>
    </View>
  );
}
