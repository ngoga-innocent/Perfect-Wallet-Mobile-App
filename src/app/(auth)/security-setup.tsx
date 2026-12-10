import React, { useEffect, useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { router } from "expo-router";

import Logo from "@/components/common/Logo";
import Text from "@/components/ui/Text/Text";
import {
  useAuthenticatorSetupMutation,
  useAuthenticatorVerifyMutation,
  usePinsetupMutation,
} from "@/api/authApi";
import AuthLayout from "@/components/ui/AuthLayout";
import PrimaryButton from "@/components/ui/Buttons/PrimaryButton";
import AppLoader from "@/components/ui/Loader/AppLoader";
import AuthenticatorSetupModal from "@/components/ui/Security/AuthenticatorSetupModal";
import BiometricSetupModal from "@/components/ui/Security/BiometricModal";
import PinSetupModal from "@/components/ui/Security/PinSetupModal";
import SecurityCard from "@/components/ui/Security/Security-Card";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSecurityMethods } from "@/store/slices/authSlice";
import {
  getStorageItem,
  setStorageItem,
  STORAGE_KEYS,
} from "@/utils/storage";

type BiometricAvailability = "checking" | "available" | "unavailable";

export default function SecuritySetup() {
  const dispatch = useAppDispatch();
  const security = useAppSelector((state) => state.auth.security);
  const [setupPinModalVisible, setSetupPinModalVisible] = useState(false);
  const [showBiometric, setShowBiometric] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailability, setBiometricAvailability] =
    useState<BiometricAvailability>("checking");
  const [biometricDescription, setBiometricDescription] = useState(
    "Checking device capabilities...",
  );
  const [authenticatorVisible, setAuthenticatorVisible] = useState(false);
  const [authenticatorData, setAuthenticatorData] = useState<{
    secret: string;
    otpauth_url: string;
  } | null>(null);

  const [pinSetup, { isLoading: pinSetupLoading }] = usePinsetupMutation();
  const [setupAuthenticator, { isLoading: authenticatorSetupLoading }] =
    useAuthenticatorSetupMutation();
  const [verifyAuthenticator, { isLoading: authenticatorVerifyLoading }] =
    useAuthenticatorVerifyMutation();
  const { execute } = useApiMutation();

  const pinEnabled = security?.methods.includes("pin") ?? false;
  const authenticatorEnabled =
    security?.methods.includes("authenticator") ?? false;

  useEffect(() => {
    let mounted = true;

    const initializeBiometrics = async () => {
      const storedPreference = await getStorageItem(
        STORAGE_KEYS.BIOMETRIC_ENABLED,
      ).catch(() => null);

      if (mounted) {
        setBiometricEnabled(storedPreference === "true");
      }

      try {
        const [hasHardware, isEnrolled] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
        ]);

        if (!mounted) return;

        if (!hasHardware) {
          setBiometricAvailability("unavailable");
          setBiometricDescription(
            "This device does not support biometric authentication",
          );
          return;
        }

        if (!isEnrolled) {
          setBiometricAvailability("unavailable");
          setBiometricDescription(
            "No biometrics enrolled. Add Face ID or fingerprint in device settings",
          );
          return;
        }

        setBiometricAvailability("available");
        setBiometricDescription("Use fingerprint or Face ID");
      } catch {
        if (!mounted) return;

        setBiometricAvailability("unavailable");
        setBiometricDescription(
          "Biometric availability could not be verified on this device",
        );
      }
    };

    void initializeBiometrics();

    return () => {
      mounted = false;
    };
  }, []);

  const markMethodAsConfigured = (method: "pin" | "authenticator") => {
    dispatch(setSecurityMethods([...(security?.methods ?? []), method]));
  };

  const setUpPinHandler = async (pin: string) => {
    const result = await execute(
      () => pinSetup({ pin, confirm_pin: pin }).unwrap(),
      {
        showSuccess: true,
        successMessage: "PIN setup successful!",
      },
    );

    if (result.success) {
      markMethodAsConfigured("pin");
      setSetupPinModalVisible(false);
    }
  };

  const openAuthenticatorSetup = async () => {
    if (authenticatorEnabled) return;

    const result = await execute(() => setupAuthenticator().unwrap());
    const data = result.success ? result.data?.data : null;

    if (!data?.secret || !data.otpauth_url) {
      return;
    }

    setAuthenticatorData(data);
    setAuthenticatorVisible(true);
  };

  const handleAuthenticatorVerification = async (code: string) => {
    if (code.length !== 6) {
      Alert.alert("Invalid code", "Enter the 6-digit authenticator code.");
      return;
    }

    const result = await execute(
      () => verifyAuthenticator({ code }).unwrap(),
      {
        showSuccess: true,
        successMessage: "Authenticator enabled successfully!",
      },
    );

    if (result.success) {
      markMethodAsConfigured("authenticator");
      setAuthenticatorVisible(false);
      setAuthenticatorData(null);
    }
  };

  const handleBiometricSuccess = async () => {
    try {
      await setStorageItem(STORAGE_KEYS.BIOMETRIC_ENABLED, "true");
      setBiometricEnabled(true);
    } catch {
      Alert.alert(
        "Biometrics not saved",
        "Biometrics were verified, but the preference could not be saved. Please try again.",
      );
    }
  };

  const openBiometricSetup = () => {
    if (biometricAvailability !== "available" || biometricEnabled) return;

    setShowBiometric(true);
  };

  const isLoading =
    pinSetupLoading || authenticatorSetupLoading || authenticatorVerifyLoading;
  const biometricIsSet =
    biometricAvailability === "available" && biometricEnabled;
  const biometricAction =
    biometricAvailability === "checking"
      ? "Checking..."
      : biometricAvailability === "unavailable"
        ? "Unavailable"
        : biometricIsSet
          ? "Enabled"
          : "Enable";

  return (
    <AuthLayout>
      <ScrollView
        className="flex-1 px-6"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <AppLoader visible={isLoading} message="Securing your wallet..." />

        <View className="mt-8 items-center">
          <Logo size={96} />
        </View>

        <Text className="mt-6 text-3xl font-bold text-white">
          Secure Your Wallet
        </Text>
        <Text className="mt-2 text-white/80">
          Choose your preferred authentication methods
        </Text>

        <SecurityCard
          icon="🔐"
          title="Biometric Login"
          description={biometricDescription}
          action={biometricAction}
          enabled={biometricIsSet}
          disabled={biometricAvailability !== "available" || biometricIsSet}
          onPress={openBiometricSetup}
        />

        <SecurityCard
          icon="🔢"
          title="Wallet PIN"
          description={
            pinEnabled ? "Your wallet PIN is already configured" : "Create a backup PIN"
          }
          action={pinEnabled ? "Enabled" : "Setup"}
          enabled={pinEnabled}
          disabled={pinEnabled}
          onPress={() => {
            if (!pinEnabled) setSetupPinModalVisible(true);
          }}
        />

        <SecurityCard
          icon="🔑"
          title="Authenticator App"
          description={
            authenticatorEnabled
              ? "Two-factor authentication is already configured"
              : "Enable two-factor authentication"
          }
          action={authenticatorEnabled ? "Enabled" : "Setup"}
          enabled={authenticatorEnabled}
          disabled={authenticatorEnabled}
          onPress={openAuthenticatorSetup}
        />

        <PrimaryButton
          title="Continue"
          onPress={() => router.replace("/(tabs)")}
        />

        <PinSetupModal
          visible={setupPinModalVisible}
          mode="setup"
          loading={pinSetupLoading}
          onClose={() => setSetupPinModalVisible(false)}
          onComplete={setUpPinHandler}
        />
        <BiometricSetupModal
          visible={showBiometric}
          onClose={() => setShowBiometric(false)}
          onSuccess={handleBiometricSuccess}
        />
        {authenticatorData && (
          <AuthenticatorSetupModal
            visible={authenticatorVisible}
            secret={authenticatorData.secret}
            otpauthUrl={authenticatorData.otpauth_url}
            onVerify={handleAuthenticatorVerification}
            onClose={() => {
              setAuthenticatorVisible(false);
              setAuthenticatorData(null);
            }}
          />
        )}
      </ScrollView>
    </AuthLayout>
  );
}
