import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import Text from "@/components/ui/Text/Text";

import { Calendar, DateData } from "react-native-calendars";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FinancialReminder,
  useCompleteFinancialReminderMutation,
  useDeleteFinancialReminderMutation,
  useGetFinancialReminderQuery,
  useGetFinancialRemindersQuery,
  useReopenFinancialReminderMutation,
} from "@/api/financialReminderApi";
import AppHeader from "@/components/ui/Header/AppHeader";
import FinancialReminderModal from "@/components/financial-calendar/FinancialReminderModal";
import FinancialReminderDetailsModal from "@/components/financial-calendar/FinancialReminderDetailModal";
import AppLoader from "@/components/ui/Loader/AppLoader";
import { useTheme } from "@/hooks/use-theme";
import { scheduleReminderLocalNotifications } from "@/utils/reminderNotifications";

const PAGE_SIZE = 100;

type FilterKey = "all" | "overdue" | "upcoming" | "completed";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "overdue", label: "Overdue" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
];

type BadgeTone = "overdue" | "today" | "upcoming" | "completed";

function getBadge(reminder: FinancialReminder): {
  label: string;
  tone: BadgeTone;
} {
  if (reminder.status === "completed") {
    return { label: "Completed", tone: "completed" };
  }

  if (reminder.is_overdue) {
    return { label: `Overdue · ${reminder.days_overdue}d`, tone: "overdue" };
  }

  if (reminder.days_until_due <= 0) {
    return { label: "Due today", tone: "today" };
  }

  if (reminder.days_until_due === 1) {
    return { label: "Due tomorrow", tone: "upcoming" };
  }

  return {
    label: `Due in ${reminder.days_until_due}d`,
    tone: "upcoming",
  };
}

export default function FinancialCalendarScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const inset = useSafeAreaInsets();
  const { reminderId } = useLocalSearchParams<{ reminderId?: string }>();

  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } =
    useGetFinancialRemindersQuery({ page, pageSize: PAGE_SIZE });

  const [deleteFinancialReminder] = useDeleteFinancialReminderMutation();
  const [completeFinancialReminder, { isLoading: isCompleting }] =
    useCompleteFinancialReminderMutation();
  const [reopenFinancialReminder, { isLoading: isReopening }] =
    useReopenFinancialReminderMutation();

  function getTodayDateString() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  const today = getTodayDateString();

  const reminders = useMemo(
    () => data?.results ?? [],
    [data?.results],
  );

  const [selectedDate, setSelectedDate] = useState<string | null>(today);

  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();

    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const [filter, setFilter] = useState<FilterKey>("all");

  const [modalVisible, setModalVisible] = useState(false);

  const [detailsVisible, setDetailsVisible] = useState(false);

  const [editingReminder, setEditingReminder] =
    useState<FinancialReminder | null>(null);

  const [selectedReminder, setSelectedReminder] =
    useState<FinancialReminder | null>(null);

  const lastDeepLinkId = useRef<string | null>(null);

  const deepLinkId = reminderId ? Number(reminderId) : 0;

  // Fall back to fetching the reminder directly when it is not in the loaded
  // list (for example an old overdue item beyond the first page).
  const reminderInList = deepLinkId
    ? reminders.find((reminder) => reminder.id === deepLinkId)
    : undefined;

  const { data: reminderById } = useGetFinancialReminderQuery(deepLinkId, {
    skip: !deepLinkId || Boolean(reminderInList),
  });

  /**
   * Rebuild the device-local notification plan whenever the reminder set
   * changes (initial load, refresh, create, edit, complete, ...).
   */
  useEffect(() => {
    if (!data) {
      return;
    }

    scheduleReminderLocalNotifications(data.results);
  }, [data]);

  /**
   * Open a specific reminder when the user tapped a push notification.
   */
  useEffect(() => {
    if (!reminderId) {
      return;
    }

    // Only react once per reminder id, but still handle a *different*
    // reminder when the user taps another notification later.
    if (lastDeepLinkId.current === reminderId) {
      return;
    }

    const found =
      reminders.find((reminder) => reminder.id === Number(reminderId)) ??
      reminderById;

    if (!found) {
      return;
    }

    lastDeepLinkId.current = reminderId;

    // Defer the state updates so the deep link is applied after the current
    // render settles instead of synchronously inside the effect.
    const timer = setTimeout(() => {
      setSelectedDate(found.payment_date);
      setSelectedReminder(found);
      setDetailsVisible(true);
    }, 0);

    return () => clearTimeout(timer);
  }, [reminderId, reminders, reminderById]);

  /**
   * Create calendar marks. Overdue dates win over upcoming, which win over
   * completed-only dates.
   */
  const markedDates = useMemo(() => {
    const meta: Record<
      string,
      { hasOverdue: boolean; hasPending: boolean }
    > = {};

    reminders.forEach((reminder) => {
      if (!reminder.payment_date) {
        return;
      }

      const entry = meta[reminder.payment_date] ?? {
        hasOverdue: false,
        hasPending: false,
      };

      if (reminder.status === "pending" && reminder.is_overdue) {
        entry.hasOverdue = true;
      } else if (reminder.status === "pending") {
        entry.hasPending = true;
      }

      meta[reminder.payment_date] = entry;
    });

    const marks: Record<string, any> = {};

    Object.entries(meta).forEach(([date, entry]) => {
      marks[date] = {
        marked: true,
        dotColor: entry.hasOverdue
          ? theme.danger
          : entry.hasPending
            ? theme.highlight
            : theme.textLight,
      };
    });

    if (selectedDate) {
      marks[selectedDate] = {
        ...(marks[selectedDate] || {}),
        selected: true,
        selectedColor: theme.primary,
      };
    }

    return marks;
  }, [
    reminders,
    selectedDate,
    theme.danger,
    theme.highlight,
    theme.primary,
    theme.textLight,
  ]);

  /**
   * Reminders belonging to the currently selected date.
   */
  const selectedReminders = useMemo(() => {
    if (!selectedDate) {
      return [];
    }

    return reminders.filter(
      (reminder) => reminder.payment_date === selectedDate,
    );
  }, [reminders, selectedDate]);

  /**
   * Month summary: overdue is global (always urgent), the rest is scoped to
   * the month currently shown on the calendar.
   */
  const monthStats = useMemo(() => {
    const prefix = `${visibleMonth.year}-${String(
      visibleMonth.month,
    ).padStart(2, "0")}`;

    let overdueCount = 0;
    let overdueTotal = 0;
    let dueCount = 0;
    let dueTotal = 0;
    let completedCount = 0;

    reminders.forEach((reminder) => {
      const inMonth = reminder.payment_date.startsWith(prefix);

      if (reminder.status === "pending" && reminder.is_overdue) {
        overdueCount += 1;
        overdueTotal += Number(reminder.amount);
      }

      if (inMonth && reminder.status === "pending") {
        dueCount += 1;
        dueTotal += Number(reminder.amount);
      }

      if (inMonth && reminder.status === "completed") {
        completedCount += 1;
      }
    });

    return {
      overdueCount,
      overdueTotal,
      dueCount,
      dueTotal,
      completedCount,
    };
  }, [reminders, visibleMonth]);

  /**
   * The filtered list shown under "All reminders".
   */
  const filteredReminders = useMemo(() => {
    const byDateAsc = (a: FinancialReminder, b: FinancialReminder) =>
      a.payment_date.localeCompare(b.payment_date);

    const byDateDesc = (a: FinancialReminder, b: FinancialReminder) =>
      b.payment_date.localeCompare(a.payment_date);

    if (filter === "overdue") {
      return reminders
        .filter(
          (reminder) =>
            reminder.status === "pending" && reminder.is_overdue,
        )
        .sort(byDateAsc);
    }

    if (filter === "upcoming") {
      return reminders
        .filter(
          (reminder) =>
            reminder.status === "pending" && !reminder.is_overdue,
        )
        .sort(byDateAsc);
    }

    if (filter === "completed") {
      return reminders
        .filter((reminder) => reminder.status === "completed")
        .sort(byDateDesc);
    }

    // All: overdue first, then upcoming, then completed.
    return [...reminders].sort((a, b) => {
      const rank = (reminder: FinancialReminder) =>
        reminder.status === "completed" ? 2 : reminder.is_overdue ? 0 : 1;

      const rankA = rank(a);
      const rankB = rank(b);

      if (rankA !== rankB) {
        return rankA - rankB;
      }

      if (rankA === 2) {
        return byDateDesc(a, b);
      }

      return byDateAsc(a, b);
    });
  }, [reminders, filter]);

  const filterCounts = useMemo(() => {
    let overdue = 0;
    let upcoming = 0;
    let completed = 0;

    reminders.forEach((reminder) => {
      if (reminder.status === "completed") {
        completed += 1;
      } else if (reminder.is_overdue) {
        overdue += 1;
      } else {
        upcoming += 1;
      }
    });

    return {
      all: reminders.length,
      overdue,
      upcoming,
      completed,
    };
  }, [reminders]);

  const handleDatePress = (day: DateData) => {
    setSelectedDate(day.dateString);

    setDetailsVisible(false);

    setSelectedReminder(null);
  };

  const handleMonthChange = (month: DateData) => {
    setVisibleMonth({ year: month.year, month: month.month });
  };

  const handleReminderPress = (reminder: FinancialReminder) => {
    setSelectedReminder(reminder);
    setDetailsVisible(true);
  };

  const handleCreateReminder = () => {
    if (!selectedDate) {
      return;
    }

    setEditingReminder(null);
    setModalVisible(true);
  };

  const handleEditReminder = (reminder: FinancialReminder) => {
    setDetailsVisible(false);

    setSelectedReminder(null);

    setEditingReminder(reminder);

    setModalVisible(true);
  };

  const handleDeleteReminder = (reminder: FinancialReminder) => {
    Alert.alert(
      "Delete reminder",
      `Are you sure you want to delete "${reminder.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteFinancialReminder(reminder.id).unwrap();

              setDetailsVisible(false);
              setSelectedReminder(null);

              setPage(1);
            } catch (error) {
              console.error("Failed to delete financial reminder:", error);

              Alert.alert(
                "Delete failed",
                "Unable to delete this reminder. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const handleCompleteReminder = async (reminder: FinancialReminder) => {
    try {
      const result = await completeFinancialReminder(reminder.id).unwrap();

      if (result.next_occurrence) {
        Alert.alert(
          "Reminder completed",
          `The next occurrence has been scheduled for ${formatDate(
            result.next_occurrence.payment_date,
          )}.`,
        );
      }

      setDetailsVisible(false);
      setSelectedReminder(null);

      setPage(1);
    } catch (error) {
      console.error("Failed to complete financial reminder:", error);

      Alert.alert(
        "Action failed",
        "Unable to mark this reminder as done. Please try again.",
      );
    }
  };

  const handleReopenReminder = async (reminder: FinancialReminder) => {
    try {
      await reopenFinancialReminder(reminder.id).unwrap();

      setDetailsVisible(false);
      setSelectedReminder(null);

      setPage(1);
    } catch (error) {
      console.error("Failed to reopen financial reminder:", error);

      Alert.alert(
        "Action failed",
        "Unable to reopen this reminder. Please try again.",
      );
    }
  };

  const handleRefresh = () => {
    if (page !== 1) {
      setPage(1);
      return;
    }

    refetch();
  };

  const handleLoadMore = () => {
    if (data?.next && !isFetching) {
      setPage((current) => current + 1);
    }
  };

  const badgeStyleFor = (tone: BadgeTone) => {
    if (tone === "overdue") return styles.overdueBadge;
    if (tone === "completed") return styles.completedBadge;
    if (tone === "today") return styles.todayBadge;

    return styles.statusBadge;
  };

  const badgeTextStyleFor = (tone: BadgeTone) => {
    if (tone === "overdue") return styles.overdueText;
    if (tone === "completed") return styles.completedText;
    if (tone === "today") return styles.todayText;

    return styles.statusText;
  };

  const isMutating = isCompleting || isReopening;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Financial Calendar"
        showBack={true}
        showProfile={false}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        contentContainerStyle={{
          paddingBottom: inset.bottom * 3.5,
          paddingTop: inset.top,
          ...styles.scrollContent,
        }}
      >
        {/* Calendar */}

        <View style={styles.calendarCard}>
          <Calendar
            key={theme.isDark ? "dark" : "light"}
            markedDates={markedDates}
            onDayPress={handleDatePress}
            onMonthChange={handleMonthChange}
            theme={{
              calendarBackground: theme.card,
              dayTextColor: theme.text,
              monthTextColor: theme.highlight,
              textSectionTitleColor: theme.textLight,
              textDisabledColor: theme.isDark ? "#52645E" : "#B5C0BC",
              todayTextColor: theme.highlight,
              selectedDayBackgroundColor: theme.primary,
              selectedDayTextColor: "#FFFFFF",
              arrowColor: theme.highlight,
              textDayFontWeight: "500",
              textMonthFontWeight: "700",
              textDayHeaderFontWeight: "600",
            }}
          />
        </View>

        {/* Month summary */}

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Overdue</Text>

            <Text style={[styles.summaryValue, styles.overdueValue]}>
              {monthStats.overdueCount}
            </Text>

            <Text style={styles.summarySub}>
              {formatAmount(monthStats.overdueTotal)} RWF
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Due this month</Text>

            <Text style={styles.summaryValue}>{monthStats.dueCount}</Text>

            <Text style={styles.summarySub}>
              {formatAmount(monthStats.dueTotal)} RWF
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Completed</Text>

            <Text style={[styles.summaryValue, styles.completedValue]}>
              {monthStats.completedCount}
            </Text>

            <Text style={styles.summarySub}>this month</Text>
          </View>
        </View>

        {/* Selected date */}

        {selectedDate && (
          <View style={styles.selectedSection}>
            <View style={styles.dateHeader}>
              <View>
                <Text style={styles.sectionTitle}>
                  {formatDate(selectedDate)}
                </Text>

                <Text style={styles.dateSubtitle}>
                  {selectedReminders.length === 0
                    ? "No reminders scheduled"
                    : `${selectedReminders.length} ${
                        selectedReminders.length === 1
                          ? "reminder"
                          : "reminders"
                      }`}
                </Text>
              </View>
            </View>

            {selectedReminders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No reminders</Text>

                <Text style={styles.emptyText}>
                  You don&apos;t have any payments scheduled for this date.
                </Text>
              </View>
            ) : (
              selectedReminders.map((reminder) => {
                const badge = getBadge(reminder);

                return (
                  <TouchableOpacity
                    key={reminder.id}
                    style={[
                      styles.reminderCard,
                      reminder.is_overdue && styles.reminderCardOverdue,
                    ]}
                    activeOpacity={0.75}
                    onPress={() => handleReminderPress(reminder)}
                  >
                    <View style={styles.reminderInfo}>
                      <Text style={styles.reminderName}>{reminder.name}</Text>

                      <Text style={styles.reminderAmount}>
                        {formatAmount(reminder.amount)} RWF
                      </Text>

                      {reminder.recurrence !== "none" && (
                        <Text style={styles.recurrenceText}>
                          Repeats {reminder.recurrence}
                        </Text>
                      )}
                    </View>

                    <View style={styles.reminderRight}>
                      <View
                        style={[
                          styles.statusBadge,
                          badgeStyleFor(badge.tone),
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            badgeTextStyleFor(badge.tone),
                          ]}
                        >
                          {badge.label}
                        </Text>
                      </View>

                      <Text style={styles.chevron}>›</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <TouchableOpacity
              style={styles.addReminderButton}
              onPress={handleCreateReminder}
              activeOpacity={0.8}
            >
              <View style={styles.addIcon}>
                <Text style={styles.addIconText}>+</Text>
              </View>

              <Text style={styles.addReminderText}>
                Add reminder for {formatShortDate(selectedDate)}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* All reminders */}

        <View style={styles.upcomingSection}>
          <View style={styles.upcomingHeader}>
            <Text style={styles.sectionTitle}>All reminders</Text>

            {isFetching && !isLoading && (
              <ActivityIndicator size="small" color={theme.primary} />
            )}
          </View>

          <View style={styles.filterRow}>
            {FILTERS.map((item) => {
              const active = filter === item.key;

              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.filterChip,
                    active && styles.filterChipActive,
                  ]}
                  onPress={() => setFilter(item.key)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.filterTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>

                  <Text
                    style={[
                      styles.filterCount,
                      active && styles.filterCountActive,
                    ]}
                  >
                    {filterCounts[item.key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredReminders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {filter === "all"
                  ? "No reminders yet"
                  : `No ${filter} reminders`}
              </Text>

              <Text style={styles.emptyText}>
                {filter === "all"
                  ? "Select a date above to create a reminder."
                  : "Reminders that match this filter will appear here."}
              </Text>
            </View>
          ) : (
            filteredReminders.map((reminder) => {
              const badge = getBadge(reminder);

              return (
                <TouchableOpacity
                  key={reminder.id}
                  style={[
                    styles.reminderCard,
                    reminder.is_overdue && styles.reminderCardOverdue,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => {
                    setSelectedDate(reminder.payment_date);
                    handleReminderPress(reminder);
                  }}
                >
                  <View style={styles.reminderInfo}>
                    <Text style={styles.reminderName}>{reminder.name}</Text>

                    <Text style={styles.reminderDate}>
                      {formatDate(reminder.payment_date)}
                    </Text>
                  </View>

                  <View style={styles.reminderRight}>
                    <View style={styles.reminderRightColumn}>
                      <Text style={styles.reminderAmount}>
                        {formatAmount(reminder.amount)} RWF
                      </Text>

                      <View
                        style={[
                          styles.statusBadge,
                          badgeStyleFor(badge.tone),
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            badgeTextStyleFor(badge.tone),
                          ]}
                        >
                          {badge.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.chevron}>›</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          {data?.next ? (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={handleLoadMore}
              disabled={isFetching}
              activeOpacity={0.8}
            >
              {isFetching ? (
                <ActivityIndicator size="small" color={theme.highlight} />
              ) : (
                <Text style={styles.loadMoreText}>Load more</Text>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </ScrollView>

      {/* Create / Edit Reminder */}

      <FinancialReminderModal
        key={`${editingReminder?.id ?? "new"}-${modalVisible ? "open" : "closed"}`}
        visible={modalVisible}
        selectedDate={selectedDate}
        reminder={editingReminder}
        onClose={() => {
          setModalVisible(false);
          setEditingReminder(null);
        }}
        onSuccess={() => {
          setModalVisible(false);
          setEditingReminder(null);
          setPage(1);
        }}
      />

      {/* Reminder Details */}

      <FinancialReminderDetailsModal
        visible={detailsVisible}
        selectedDate={selectedDate}
        reminders={selectedReminder ? [selectedReminder] : []}
        onClose={() => {
          setDetailsVisible(false);
          setSelectedReminder(null);
        }}
        onEdit={handleEditReminder}
        onDelete={handleDeleteReminder}
        onComplete={handleCompleteReminder}
        onReopen={handleReopenReminder}
        isMutating={isMutating}
      />
      <AppLoader visible={isLoading} message="Loading calendar..." />
    </View>
  );
}

function formatDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatShortDate(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function formatAmount(amount: string | number) {
  return Number(amount).toLocaleString("en-US");
}

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },

    scrollContent: {},

    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: theme.background,
    },

    calendarCard: {
      marginHorizontal: 16,
      borderRadius: 20,
      overflow: "hidden",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      elevation: 2,
    },

    summaryRow: {
      flexDirection: "row",
      gap: 10,
      paddingHorizontal: 16,
      marginTop: 16,
    },

    summaryCard: {
      flex: 1,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      paddingVertical: 12,
      paddingHorizontal: 10,
    },

    summaryLabel: {
      fontSize: 11,
      fontWeight: "600",
      color: theme.textLight,
    },

    summaryValue: {
      marginTop: 6,
      fontSize: 22,
      fontWeight: "800",
      color: theme.text,
    },

    overdueValue: {
      color: theme.danger,
    },

    completedValue: {
      color: theme.success,
    },

    summarySub: {
      marginTop: 2,
      fontSize: 11,
      color: theme.textLight,
    },

    selectedSection: {
      marginTop: 24,
      paddingHorizontal: 16,
    },

    dateHeader: {
      marginBottom: 12,
    },

    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: theme.text,
    },

    dateSubtitle: {
      marginTop: 4,
      fontSize: 13,
      color: theme.textLight,
    },

    reminderCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      padding: 16,
      marginBottom: 10,
    },

    reminderCardOverdue: {
      borderLeftWidth: 4,
      borderLeftColor: theme.danger,
    },

    reminderInfo: {
      flex: 1,
    },

    reminderName: {
      fontSize: 16,
      fontWeight: "600",
      color: theme.text,
    },

    reminderDate: {
      marginTop: 4,
      fontSize: 13,
      color: theme.textLight,
    },

    reminderAmount: {
      marginTop: 6,
      fontSize: 15,
      fontWeight: "700",
      color: theme.highlight,
    },

    recurrenceText: {
      marginTop: 4,
      fontSize: 12,
      color: theme.textLight,
      textTransform: "capitalize",
    },

    reminderRight: {
      flexDirection: "row",
      alignItems: "center",
      marginLeft: 10,
    },

    reminderRightColumn: {
      alignItems: "flex-end",
    },

    chevron: {
      marginLeft: 10,
      fontSize: 25,
      color: theme.textLight,
    },

    statusBadge: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: theme.isDark ? "#1C3A2E" : "#E8F3EF",
      marginTop: 6,
    },

    statusText: {
      fontSize: 11,
      fontWeight: "700",
      color: theme.highlight,
    },

    overdueBadge: {
      backgroundColor: theme.isDark ? "#3B1D1D" : "#FEE2E2",
    },

    overdueText: {
      color: theme.danger,
    },

    todayBadge: {
      backgroundColor: theme.isDark ? "#3A301A" : "#FFF7D6",
    },

    todayText: {
      color: theme.isDark ? "#F2D17C" : "#8A6D00",
    },

    completedBadge: {
      backgroundColor: theme.isDark ? "#143726" : "#DCFCE7",
    },

    completedText: {
      color: theme.isDark ? "#4ADE80" : "#166534",
    },

    addReminderButton: {
      height: 52,
      borderRadius: 15,
      borderWidth: 1.5,
      borderColor: theme.highlight,
      borderStyle: "dashed",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
      backgroundColor: theme.input,
    },

    addIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 9,
    },

    addIconText: {
      color: "#FFFFFF",
      fontSize: 20,
      lineHeight: 22,
      fontWeight: "500",
    },

    addReminderText: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.highlight,
    },

    upcomingSection: {
      marginTop: 28,
      paddingHorizontal: 16,
    },

    upcomingHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },

    filterRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 14,
    },

    filterChip: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },

    filterChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },

    filterText: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.textLight,
    },

    filterTextActive: {
      color: "#FFFFFF",
    },

    filterCount: {
      marginLeft: 6,
      fontSize: 11,
      fontWeight: "700",
      color: theme.textLight,
    },

    filterCountActive: {
      color: "#D7EEE6",
    },

    loadMoreButton: {
      height: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },

    loadMoreText: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.highlight,
    },

    emptyCard: {
      padding: 20,
      borderRadius: 16,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
    },

    emptyTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.text,
    },

    emptyText: {
      marginTop: 5,
      fontSize: 13,
      color: theme.textLight,
      textAlign: "center",
      lineHeight: 19,
    },
  });
