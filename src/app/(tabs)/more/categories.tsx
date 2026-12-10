import { createElement, useMemo, useState } from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  ChevronRight,
  CircleExclamationPoint,
  Plus,
  Search,
  Tag,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppHeader from "@/components/ui/Header/AppHeader";
import Text from "@/components/ui/Text/Text";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import { useGetCategoriesQuery, type Category } from "@/api/categoryApi";
import { useTheme } from "@/hooks/use-theme";
import {
  getCategoryColor,
  getCategoryIcon,
  getCategoryTypeLabel,
} from "@/constants/categoryOptions";

type TypeFilter = "all" | "income" | "expense";

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
];

const EMPTY_CATEGORIES: Category[] = [];

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const { data, isLoading, isFetching, isError, refetch } =
    useGetCategoriesQuery({
      page_size: 100,
      ordering: "name",
    });

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [modalVisible, setModalVisible] = useState(false);
  const [formSession, setFormSession] = useState(0);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const categories = data?.results ?? EMPTY_CATEGORIES;

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesType =
        typeFilter === "all" ||
        category.transaction_type === "both" ||
        category.transaction_type === typeFilter;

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
  }, [categories, search, typeFilter]);

  const activeCategories = filteredCategories.filter(
    (category) => category.is_active,
  );
  const archivedCategories = filteredCategories.filter(
    (category) => !category.is_active,
  );

  const activeCount = categories.filter((category) => category.is_active).length;
  const archivedCount = categories.length - activeCount;

  const openCreate = () => {
    setEditingCategory(null);
    setFormSession((session) => session + 1);
    setModalVisible(true);
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    setFormSession((session) => session + 1);
    setModalVisible(true);
  };

  // Keep the category until the next open so the slide-down animation is not
  // interrupted; the next open remounts the form with a fresh session key.
  const closeModal = () => {
    setModalVisible(false);
  };

  return (
    <View className="flex-1 bg-background dark:bg-background-dark">
      <AppHeader
        title="Categories"
        showBack
        showProfile={false}
        rightIcon={Plus}
        onRightPress={openCreate}
        rightIconLabel="Add category"
      />

      {isLoading && !data ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.primary} />
          <Text className="mt-3 text-sm text-textMuted dark:text-textMuted-dark">
            Loading categories...
          </Text>
        </View>
      ) : isError && !data ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-danger/10">
            <CircleExclamationPoint size={26} color={theme.danger} />
          </View>

          <Text className="mt-4 text-center text-base font-semibold text-text dark:text-text-dark">
            Unable to load categories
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
          {/* Search */}
          <View className="mx-5 mt-5 flex-row items-center rounded-2xl border border-border bg-white px-4 dark:border-border-dark dark:bg-surface-dark">
            <Search size={18} color={theme.textLight} />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search categories"
              placeholderTextColor={theme.textLight}
              className="ml-2 flex-1 py-3 text-[15px] text-text dark:text-text-dark"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
          </View>

          {/* Type filters */}
          <View className="mx-5 mt-3 flex-row gap-2">
            {TYPE_FILTERS.map((filter) => {
              const active = typeFilter === filter.value;

              return (
                <TouchableOpacity
                  key={filter.value}
                  onPress={() => setTypeFilter(filter.value)}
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

          {/* Summary */}
          {categories.length > 0 && (
            <Text className="mx-5 mt-4 text-xs font-medium text-textMuted dark:text-textMuted-dark">
              {categories.length}{" "}
              {categories.length === 1 ? "category" : "categories"} ·{" "}
              {activeCount} active
              {archivedCount > 0 ? ` · ${archivedCount} archived` : ""}
            </Text>
          )}

          {categories.length === 0 ? (
            <EmptyState onCreate={openCreate} theme={theme} />
          ) : filteredCategories.length === 0 ? (
            <View className="mx-5 mt-10 items-center rounded-[24px] bg-white px-6 py-10 dark:bg-surface-dark">
              <Search size={26} color={theme.textLight} />

              <Text className="mt-3 text-base font-semibold text-text dark:text-text-dark">
                No matching categories
              </Text>

              <Text className="mt-1 text-center text-sm text-textMuted dark:text-textMuted-dark">
                Try a different search or filter.
              </Text>
            </View>
          ) : (
            <>
              {activeCategories.length > 0 && (
                <Section
                  title="Active"
                  count={activeCategories.length}
                  categories={activeCategories}
                  onPress={openEdit}
                />
              )}

              {archivedCategories.length > 0 && (
                <Section
                  title="Archived"
                  count={archivedCategories.length}
                  categories={archivedCategories}
                  onPress={openEdit}
                  muted
                />
              )}
            </>
          )}

          {categories.length > 0 && (
            <View className="mx-5 mt-6 rounded-[18px] border border-border bg-white px-4 py-3 dark:border-border-dark dark:bg-surface-dark">
              <Text className="text-xs leading-5 text-textMuted dark:text-textMuted-dark">
                Archived categories keep their transaction history but cannot
                be used for new transactions.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      <CategoryFormModal
        key={formSession}
        visible={modalVisible}
        category={editingCategory}
        onClose={closeModal}
      />
    </View>
  );
}

function Section({
  title,
  count,
  categories,
  onPress,
  muted = false,
}: {
  title: string;
  count: number;
  categories: Category[];
  onPress: (category: Category) => void;
  muted?: boolean;
}) {
  return (
    <View className="mt-6">
      <Text className="mb-3 px-5 text-xs font-semibold uppercase tracking-wider text-textMuted dark:text-textMuted-dark">
        {title} ({count})
      </Text>

      <View className={muted ? "mx-5 opacity-70" : "mx-5"}>
        <View className="overflow-hidden rounded-[24px] bg-white dark:bg-surface-dark">
          {categories.map((category, index) => (
            <View key={category.id}>
              <CategoryRow category={category} onPress={() => onPress(category)} />

              {index !== categories.length - 1 && (
                <View className="ml-[76px] h-px bg-border dark:bg-border-dark" />
              )}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function CategoryRow({
  category,
  onPress,
}: {
  category: Category;
  onPress: () => void;
}) {
  const theme = useTheme();
  const color = getCategoryColor(category.color);

  const typeLabel = getCategoryTypeLabel(category.transaction_type);

  const typeTone =
    category.transaction_type === "income"
      ? { background: `${theme.success}14`, color: theme.success }
      : category.transaction_type === "expense"
        ? {
            background: `${theme.orange}14`,
            color: theme.isDark ? "#F59E0B" : theme.orange,
          }
        : { background: theme.input, color: theme.textLight };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className="flex-row items-center px-4 py-4"
      accessibilityRole="button"
      accessibilityLabel={`Edit ${category.name}`}
    >
      <View
        style={{ backgroundColor: `${color}1A` }}
        className="h-12 w-12 items-center justify-center rounded-2xl"
      >
        {createElement(getCategoryIcon(category.icon), {
          size: 21,
          color,
          strokeWidth: 2,
        })}
      </View>

      <View className="ml-4 flex-1">
        <View className="flex-row items-center">
          <Text
            numberOfLines={1}
            className="mr-2 shrink text-base font-semibold text-text dark:text-text-dark"
          >
            {category.name}
          </Text>

          {!category.is_active && (
            <View className="rounded-full bg-border/60 px-2 py-0.5 dark:bg-border-dark">
              <Text className="text-[10px] font-semibold uppercase tracking-wide text-textMuted dark:text-textMuted-dark">
                Archived
              </Text>
            </View>
          )}
        </View>

        <Text
          numberOfLines={1}
          className="mt-1 pr-2 text-sm text-textMuted dark:text-textMuted-dark"
        >
          {category.default_description || "No default description"}
        </Text>
      </View>

      <View
        style={{ backgroundColor: typeTone.background }}
        className="rounded-full px-2 py-1"
      >
        <Text
          style={{ color: typeTone.color }}
          className="text-[10px] font-semibold"
        >
          {typeLabel}
        </Text>
      </View>

      <ChevronRight
        size={17}
        color={theme.textLight}
        style={{ marginLeft: 6 }}
      />
    </TouchableOpacity>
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
        <Tag size={28} color={theme.primary} strokeWidth={2} />
      </View>

      <Text className="mt-4 text-lg font-bold text-text dark:text-text-dark">
        No categories yet
      </Text>

      <Text className="mt-1 text-center text-sm leading-5 text-textMuted dark:text-textMuted-dark">
        Create categories like Groceries, Rent or Salary so transactions are
        faster to record and easier to understand.
      </Text>

      <TouchableOpacity
        onPress={onCreate}
        className="mt-5 flex-row items-center rounded-xl bg-primary px-5 py-3"
        accessibilityRole="button"
      >
        <Plus size={17} color="#FFFFFF" />
        <Text className="ml-1.5 text-sm font-semibold text-white">
          Create category
        </Text>
      </TouchableOpacity>
    </View>
  );
}
