import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Trash2,
  X,
} from "lucide-react-native";

import { useDeleteUserAccountMutation } from "@/api/authApi";
import KeyboardAwareScrollView from "@/components/ui/Keyboard/KeyboardAwareScrollView";
import Text from "@/components/ui/Text/Text";
import Input from "@/components/ui/Inputs/TextInput";
import AppView from "@/components/ui/Views/AppView";
import { getApiError } from "@/utils/apiHandler";

const DANGER = "#DC2626";

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

export default function DeleteAccountModal({
  visible,
  onClose,
  onDeleted,
}: DeleteAccountModalProps) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [deleteUserAccount, { isLoading }] = useDeleteUserAccountMutation();

  const resetForm = () => {
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
  };

  const handleClose = () => {
    if (isLoading) return;

    resetForm();
    onClose();
  };

  const canSubmit =
    password.length > 0 && confirmation === "DELETE" && !isLoading;

  const handleSubmit = async () => {
    if (!password) {
      Alert.alert("Password required", "Enter your current password.");
      return;
    }

    if (confirmation !== "DELETE") {
      Alert.alert(
        "Confirmation required",
        'Type DELETE in capital letters to confirm.',
      );
      return;
    }

    try {
      await deleteUserAccount({
        password,
        confirmation,
      }).unwrap();

      resetForm();
      onDeleted();
    } catch (error) {
      Alert.alert("Unable to delete account", getApiError(error));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <AppView className="flex-1 justify-end bg-black/50">
        <AppView className="max-h-[92%] overflow-hidden rounded-t-[28px] bg-background dark:bg-background-dark">
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 pb-4 pt-5">
            <View className="flex-1 flex-row items-center">
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/40">
                <Trash2 size={21} color={DANGER} strokeWidth={2} />
              </View>

              <View className="flex-1">
                <Text className="text-lg font-bold text-slate-900 dark:text-white">
                  Delete Account
                </Text>

                <Text className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  This action is permanent
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              disabled={isLoading}
              className="h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingBottom: 30,
            }}
          >
            {/* Warning */}
            <View className="mb-5 flex-row items-start rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-950/20">
              <AlertTriangle
                size={20}
                color={DANGER}
                strokeWidth={2}
                style={{ marginTop: 1 }}
              />

              <View className="ml-3 flex-1">
                <Text className="font-bold text-red-700 dark:text-red-300">
                  This cannot be undone
                </Text>

                <Text className="mt-1 text-sm leading-5 text-red-700/90 dark:text-red-300/90">
                  Your account and all of its data will be permanently deleted,
                  including accounts, transactions, businesses, loans and
                  reminders.
                </Text>
              </View>
            </View>

            {/* Password */}
            <View className="mb-4">
              <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Current Password
              </Text>

              <View className="relative">
                <Input
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your current password"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />

                <TouchableOpacity
                  onPress={() => setShowPassword((value) => !value)}
                  className="absolute bottom-0 right-3 top-0 justify-center px-2"
                >
                  {showPassword ? (
                    <EyeOff size={20} color="#64748B" />
                  ) : (
                    <Eye size={20} color="#64748B" />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirmation */}
            <View className="mb-5">
              <Text className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                Type DELETE to confirm
              </Text>

              <Input
                value={confirmation}
                onChangeText={setConfirmation}
                placeholder="DELETE"
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            {/* Delete */}
            <Pressable
              onPress={handleSubmit}
              disabled={!canSubmit}
              className={`items-center justify-center rounded-2xl bg-red-600 py-4 ${
                canSubmit ? "" : "opacity-50"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="font-bold text-white">Delete My Account</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleClose}
              disabled={isLoading}
              className="items-center py-4"
            >
              <Text className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Cancel
              </Text>
            </Pressable>
          </KeyboardAwareScrollView>
        </AppView>
      </AppView>
    </Modal>
  );
}
