import React from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import Text from "@/components/ui/Text/Text";
import type { FinancialReminder } from "@/api/financialReminderApi";
import { useTheme } from "@/hooks/use-theme";

type Props = {
  visible: boolean;
  reminders: FinancialReminder[];
  selectedDate: string | null;
  onClose: () => void;
  onEdit: (reminder: FinancialReminder) => void;
  onDelete: (reminder: FinancialReminder) => void;
  onComplete: (reminder: FinancialReminder) => void;
  onReopen: (reminder: FinancialReminder) => void;
  isMutating?: boolean;
};

type BadgeTone = "overdue" | "today" | "upcoming" | "completed";

function getBadge(reminder: FinancialReminder): {
  label: string;
  tone: BadgeTone;
} {
  if (reminder.status === "completed") {
    return { label: "Completed", tone: "completed" };
  }

  if (reminder.is_overdue) {
    const days = reminder.days_overdue;

    return {
      label: days > 0 ? `Overdue · ${days}d` : "Overdue",
      tone: "overdue",
    };
  }

  if (reminder.days_until_due === 0) {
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

export default function FinancialReminderDetailsModal({
  visible,
  reminders,
  selectedDate,
  onClose,
  onEdit,
  onDelete,
  onComplete,
  onReopen,
  isMutating = false,
}: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);

  if (!selectedDate) {
    return null;
  }

  const formatDate = (dateString: string) => {
    const date = new Date(`${dateString}T00:00:00`);

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatAmount = (amount: string) => {
    return Number(amount).toLocaleString("en-US");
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Financial Events</Text>

              <Text style={styles.date}>{formatDate(selectedDate)}</Text>
            </View>

            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeText}>×</Text>
            </TouchableOpacity>
          </View>

          {/* Events */}

          {reminders.map((reminder) => {
            const badge = getBadge(reminder);
            const isCompleted = reminder.status === "completed";

            return (
              <View key={reminder.id} style={styles.eventCard}>
                <View style={styles.eventTop}>
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventName}>{reminder.name}</Text>

                    <Text style={styles.amount}>
                      {formatAmount(reminder.amount)} RWF
                    </Text>
                  </View>

                  <View
                    style={[styles.statusBadge, badgeStyleFor(badge.tone)]}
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

                {/* Meta */}

                <View style={styles.metaRow}>
                  <Text style={styles.meta}>
                    Due {formatDate(reminder.payment_date)}
                  </Text>

                  {reminder.recurrence && reminder.recurrence !== "none" ? (
                    <Text style={styles.meta}>
                      Repeats {reminder.recurrence}
                    </Text>
                  ) : null}
                </View>

                {reminder.is_overdue ? (
                  <Text style={styles.overdueNotice}>
                    This payment is {reminder.days_overdue}{" "}
                    {reminder.days_overdue === 1 ? "day" : "days"} overdue. Mark
                    it as done once it is settled.
                  </Text>
                ) : null}

                {/* Primary action */}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    isCompleted && styles.reopenButton,
                  ]}
                  onPress={() =>
                    isCompleted
                      ? onReopen(reminder)
                      : onComplete(reminder)
                  }
                  disabled={isMutating}
                  activeOpacity={0.8}
                >
                  {isMutating ? (
                    <ActivityIndicator
                      color={isCompleted ? theme.highlight : "#FFFFFF"}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.primaryText,
                        isCompleted && styles.reopenText,
                      ]}
                    >
                      {isCompleted ? "Reopen reminder" : "Mark as done"}
                    </Text>
                  )}
                </TouchableOpacity>

                {/* Secondary actions */}

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => onEdit(reminder)}
                    disabled={isMutating}
                  >
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => onDelete(reminder)}
                    disabled={isMutating}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          <TouchableOpacity style={styles.doneButton} onPress={onClose}>
            <Text style={styles.doneText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0,0,0,0.45)",
    },

    container: {
      backgroundColor: theme.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 20,
      paddingBottom: 35,
      maxHeight: "85%",
    },

    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 20,
    },

    title: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.text,
    },

    date: {
      marginTop: 5,
      fontSize: 14,
      color: theme.textLight,
    },

    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: theme.input,
      alignItems: "center",
      justifyContent: "center",
    },

    closeText: {
      fontSize: 27,
      lineHeight: 29,
      color: theme.text,
    },

    eventCard: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },

    eventTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },

    eventInfo: {
      flex: 1,
    },

    eventName: {
      fontSize: 17,
      fontWeight: "700",
      color: theme.text,
    },

    amount: {
      marginTop: 7,
      fontSize: 16,
      fontWeight: "700",
      color: theme.highlight,
    },

    statusBadge: {
      marginLeft: 10,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: theme.isDark ? "#1C3A2E" : "#E8F3EF",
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

    metaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      marginTop: 12,
    },

    meta: {
      fontSize: 13,
      color: theme.textLight,
      textTransform: "capitalize",
    },

    overdueNotice: {
      marginTop: 12,
      fontSize: 13,
      lineHeight: 19,
      color: theme.danger,
    },

    primaryButton: {
      height: 48,
      borderRadius: 12,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 16,
    },

    primaryText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "700",
    },

    reopenButton: {
      backgroundColor: theme.isDark ? "#17382D" : "#E8F3EF",
    },

    reopenText: {
      color: theme.highlight,
    },

    actions: {
      flexDirection: "row",
      marginTop: 10,
      gap: 10,
    },

    editButton: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.isDark ? "#17382D" : "#E8F3EF",
      alignItems: "center",
      justifyContent: "center",
    },

    editText: {
      color: theme.highlight,
      fontSize: 14,
      fontWeight: "700",
    },

    deleteButton: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.isDark ? "#3B1D1D" : "#FEE2E2",
      alignItems: "center",
      justifyContent: "center",
    },

    deleteText: {
      color: theme.danger,
      fontSize: 14,
      fontWeight: "700",
    },

    doneButton: {
      height: 50,
      borderRadius: 14,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },

    doneText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "700",
    },
  });
