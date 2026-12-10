import { useState } from "react";
import { TouchableOpacity } from "react-native";
import Text from "@/components/ui/Text/Text";
import { EyeClosed, EyeOffIcon, LockIcon, Mail } from "lucide-react-native";
import { router } from "expo-router";

import { useLoginMutation } from "@/api/authApi";
import { useAlert } from "@/components/ui/Alert/AlertProvider";
import AuthBottomCard from "@/components/ui/AuthBottomCard";
import AuthLayout from "@/components/ui/AuthLayout";
import PrimaryButton from "@/components/ui/Buttons/PrimaryButton";
import AuthHeader from "@/components/ui/Header/AuthHeader";
import TextInput from "@/components/ui/Inputs/TextInput";
import AppLoader from "@/components/ui/Loader/AppLoader";
import { useApiMutation } from "@/hooks/useApiMutation";
import { useAppDispatch } from "@/store/hooks";
import { setCredentials } from "@/store/slices/authSlice";
import { tokenStorage } from "@/utils/storage";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const { execute } = useApiMutation();
  const { showAlert } = useAlert();

  const handleLogin = async () => {
    const result = await execute(
      () =>
        login({
          email: email.trim(),
          password,
        }).unwrap(),
      {
        showSuccess: true,
        successMessage: "Welcome back!",
      },
    );

    if (!result.success) return;

    const credentials = result.data?.data;
    if (!credentials?.access) {
      showAlert({
        title: "Error",
        type: "error",
        message: "Login succeeded but no access token was returned.",
      });
      return;
    }

    await tokenStorage.setTokens(credentials.access, credentials.refresh);
    dispatch(setCredentials(credentials));

    const security = credentials.security;
    if (security?.setup_required) {
      router.replace("/(auth)/security-setup");
      return;
    }

    if (security?.verification_required) {
      router.replace("/(auth)/security-verify");
      return;
    }

    router.replace("/(tabs)");
  };

  return (
    <AuthLayout>
      <AuthHeader
        title="Welcome Back 👋"
        subtitle="Login to access your P Cash Flow account"
      />
      <AppLoader visible={isLoading} message="Signing you In..." />
      <AuthBottomCard>
        <TextInput
          label="Email"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          icon={Mail}
          containerClassName="mb-5"
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          icon={LockIcon}
          placeholder="Enter your Password"
          rightIcon={showPassword ? EyeOffIcon : EyeClosed}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          onRightIconPress={() => setShowPassword((value) => !value)}
        />

        <TouchableOpacity
          className="self-end mb-6"
          onPress={() => router.push("/(auth)/forgot-password")}
        >
          <Text className="text-textHighlight dark:text-textHighlight-dark font-semibold">
            Forgot Password?
          </Text>
        </TouchableOpacity>

        <PrimaryButton
          title="Login"
          loading={isLoading}
          disabled={isLoading || !email.trim() || !password}
          onPress={handleLogin}
        />

        <TouchableOpacity
          className="flex-row justify-center mt-8"
          onPress={() => router.push("/(auth)/register")}
        >
          <Text className="text-textMuted dark:text-textMuted-dark">
            Don&apos;t have an account?
          </Text>
          <Text className="ml-1 text-textHighlight dark:text-textHighlight-dark font-bold">
            Create Account
          </Text>
        </TouchableOpacity>
      </AuthBottomCard>
    </AuthLayout>
  );
}
