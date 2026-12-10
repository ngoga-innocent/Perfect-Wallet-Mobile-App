import { baseApi } from "./baseQuery";

interface LoginRequest {
  email: string;

  password: string;
}
interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  password_confirmation: string;
}
interface LoginResponse {
  data: {
    access: string;

    refresh: string;

    user: {
      id: number;
      email: string;
      first_name: string;
    };
    security: {
      setup_required: boolean;
      verification_required: boolean;
      methods: string[];
    };
  };
}
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  confirm_password: string;
}
export interface UserProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string | null;
  username?: string;
}

export interface UpdateUserProfileRequest {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
}

export interface ResetPinRequest {
  reset_token: string;
  pin: string;
  confirm_pin: string;
}

export interface DeleteAccountRequest {
  password: string;
  confirmation: string;
}

export interface AuthenticatorSetupResponse {
  success: boolean;
  message: string;
  data: {
    secret: string;
    otpauth_url: string;
    qr_code: string;
  };
}

export interface AppVersion {
  id: number;
  platform: "android" | "ios";
  latest_version: string;
  minimum_version: string;
  update_url: string;
  force_update: boolean;
  is_active: boolean;
  updated_at: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: "auth/login/",

        method: "POST",

        body: credentials,
      }),
    }),
    register: builder.mutation<unknown, RegisterRequest>({
      query: (body) => ({
        url: "/auth/register/",
        method: "POST",
        body,
      }),
    }),
    tokenVerify: builder.mutation<unknown, { token: string }>({
      query: ({ token }) => ({
        url: "/auth/token/verify/",
        method: "POST",
        body: {
          token,
        },
      }),
    }),
    refreshToken: builder.mutation<
      {
        access: string;
        refresh?: string;
      },
      {
        refresh: string;
      }
    >({
      query: ({ refresh }) => ({
        url: "/auth/token/refresh/",
        method: "POST",
        body: {
          refresh,
        },
      }),
    }),
    pinsetup: builder.mutation({
      query: (body) => ({
        url: "/auth/security/pin/setup/",
        method: "POST",
        body,
      }),
    }),
    pinverify: builder.mutation({
      query: (body) => ({
        url: "/auth/security/pin/verify/",
        method: "POST",
        body,
      }),
    }),
    forgotpassword: builder.mutation({
      query: (body) => ({
        url: "/auth/password/forgot/",
        method: "POST",
        body,
      }),
    }),
    VerifyPasswordResetOtp: builder.mutation({
      query: (body) => ({
        url: "/auth/password/verify-otp/",
        method: "POST",
        body,
      }),
    }),
    ResetPassword: builder.mutation({
      query: (body) => ({
        url: "/auth/password/reset/",
        method: "POST",
        body,
      }),
    }),
    forgotpin: builder.mutation({
      query: (body) => ({
        url: "auth/security/pin_reset/request_otp/",
        method: "POST",
        body,
      }),
    }),
    verifyPinResetOtp: builder.mutation({
      query: ({ otp }) => ({
        url: "auth/security/pin_reset/verify_otp/",
        method: "POST",
        body: {
          otp,
        },
      }),
    }),
    resetPin: builder.mutation<unknown, ResetPinRequest>({
      query: (body) => ({
        url: "/auth/security/pin_reset/reset_pin/",
        method: "POST",
        body,
      }),
    }),
    authenticatorSetup: builder.mutation<AuthenticatorSetupResponse, void>({
      query: () => ({
        url: "/auth/security/authenticator/setup/",
        method: "POST",
      }),
    }),
    authenticatorVerify: builder.mutation<unknown, { code: string }>({
      query: (body) => ({
        url: "/auth/security/authenticator/verify/",
        method: "POST",
        body,
      }),
    }),
    logout: builder.mutation<void, { refresh: string }>({
      query: ({ refresh }) => ({
        url: "auth/logout/",
        method: "POST",
        body: {
          refresh,
        },
      }),
    }),
    getCurrentUser: builder.query<any, void>({
      query: () => ({
        url: "/auth/me/",
        method: "GET",
      }),
    }),
    updateUserProfile: builder.mutation<UserProfile, UpdateUserProfileRequest>({
      query: (body) => ({
        url: "/auth/me/",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["User"],
    }),

    deleteUserAccount: builder.mutation<void, DeleteAccountRequest>({
      query: (body) => ({
        url: "/auth/me/",
        method: "DELETE",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    changePassword: builder.mutation<any, ChangePasswordRequest>({
      query: (body) => ({
        url: "/auth/change-password/",
        method: "POST",
        body,
      }),
    }),
    getCurrentAppVersion: builder.query<AppVersion, string>({
      query: (platform) => ({
        url: "/auth/app-versions/current/",
        params: {
          platform,
        },
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useTokenVerifyMutation,
  usePinsetupMutation,
  usePinverifyMutation,
  useLogoutMutation,
  useForgotpasswordMutation,
  useVerifyPasswordResetOtpMutation,
  useResetPasswordMutation,
  useForgotpinMutation,
  useVerifyPinResetOtpMutation,
  useResetPinMutation,
  useAuthenticatorSetupMutation,
  useAuthenticatorVerifyMutation,
  useLazyGetCurrentUserQuery,
  useGetCurrentUserQuery,
  useRefreshTokenMutation,
  useUpdateUserProfileMutation,
  useDeleteUserAccountMutation,
  useChangePasswordMutation,
  useGetCurrentAppVersionQuery,
} = authApi;
