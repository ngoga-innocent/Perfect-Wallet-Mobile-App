import {
  createApi,
  fetchBaseQuery,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { BaseQueryApi } from "@reduxjs/toolkit/query";

import { tokenStorage } from "@/utils/storage";
import { emitSessionExpired } from "@/utils/session";

import { logout, setAccessToken } from "@/store/slices/authSlice";

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");

if (!API_URL) {
  throw new Error("EXPO_PUBLIC_API_URL is required to start P Cash Flow.");
}

if (!__DEV__ && !/^https:\/\//i.test(API_URL)) {
  throw new Error("Production API requests require an HTTPS EXPO_PUBLIC_API_URL.");
}

const REFRESH_ENDPOINT = "/auth/token/refresh/";

/**
 * Endpoints where a 401 means "these credentials are wrong" (login, OTP,
 * refresh, ...) instead of "the session is gone". A 401 here must NOT log
 * the user out or trigger the session-expired redirect — the screen shows
 * the validation error itself.
 */
const PUBLIC_AUTH_ENDPOINTS = [
  "auth/login/",
  "auth/register/",
  "auth/logout/",
  "auth/token/refresh/",
  "auth/token/verify/",
  "auth/password/forgot/",
  "auth/password/verify-otp/",
  "auth/password/reset/",
  "auth/security/pin_reset/",
  "auth/app-versions/current/",
];

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,

  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as any).auth.accessToken;

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    headers.set("Content-Type", "application/json");

    return headers;
  },
});

function getRequestPath(args: string | FetchArgs): string {
  const url = typeof args === "string" ? args : args.url;

  // Support both relative URLs and absolute ones.
  const path = url.replace(/^https?:\/\/[^/]+/i, "");

  return path.replace(/^\/+/, "");
}

function shouldSkipSessionExpiry(args: string | FetchArgs): boolean {
  const path = getRequestPath(args);

  return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => path.includes(endpoint));
}

/**
 * Clears the local session and tells the UI layer to show the session
 * expired error and return to the login screen.
 */
async function expireSession(
  api: BaseQueryApi,
  message?: string,
): Promise<void> {
  const state = api.getState() as any;

  /**
   * If the session was already cleared (for example the user tapped
   * "Sign Out" and an in-flight request failed afterwards), do not show a
   * second "Session Expired" notice.
   */
  const alreadySignedOut =
    Boolean(state.auth?.hydrated) && !state.auth?.accessToken;

  await tokenStorage.clearTokens();

  api.dispatch(logout());

  if (!alreadySignedOut) {
    emitSessionExpired(message);
  }
}

/**
 * Shared in-flight refresh.
 *
 * Parallel requests (dashboard queries, for example) can all receive a 401
 * at the same time. Without this lock each one would consume the same
 * refresh token, and with token rotation all but the first would fail and
 * incorrectly log the user out.
 */
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(
  api: BaseQueryApi,
  extraOptions: object,
): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const refreshToken = await tokenStorage.getRefreshToken();

        if (!refreshToken) {
          return null;
        }

        const refreshResult = await rawBaseQuery(
          {
            url: REFRESH_ENDPOINT,
            method: "POST",
            body: {
              refresh: refreshToken,
            },
          },
          api,
          extraOptions,
        );

        const data = refreshResult.data as
          | { access?: string; refresh?: string }
          | undefined;

        if (!data?.access) {
          return null;
        }

        await tokenStorage.setTokens(data.access, data.refresh);

        // Keep Redux in sync so the retried request uses the new token.
        api.dispatch(setAccessToken(data.access));

        return data.access;
      } catch (error) {
        console.log("Unable to refresh access token:", error);

        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401) {
    return result;
  }

  // Bad credentials on a public auth endpoint — let the screen handle it.
  if (shouldSkipSessionExpiry(args)) {
    return result;
  }

  const newAccessToken = await refreshAccessToken(api, extraOptions);

  if (!newAccessToken) {
    // No refresh token, or the refresh token is invalid/expired.
    await expireSession(api);

    return result;
  }

  // Retry the original request with the refreshed access token.
  result = await rawBaseQuery(args, api, extraOptions);

  // Still unauthorized after a successful refresh: the server no longer
  // accepts this session, so send the user back to login.
  if (result.error?.status === 401) {
    await expireSession(api);
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",

  baseQuery: baseQueryWithReauth,

  tagTypes: [
    "Auth",
    "Accounts",
    "Transaction",
    "Category",
    "Business",
    "Loans",
    "FinancialReminder",
    "Dashboard",
    "User",
  ],

  endpoints: () => ({}),
});
