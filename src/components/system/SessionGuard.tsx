import { useEffect } from "react";

import { router, usePathname } from "expo-router";

import { baseApi } from "@/api/baseQuery";
import { useAlert } from "@/components/ui/Alert/AlertProvider";
import { useAppSelector } from "@/store/hooks";
import { store } from "@/store/store";
import { subscribeToSessionExpired } from "@/utils/session";

/**
 * Routes that are reachable without a valid session. Everything else is a
 * protected screen and must send the user to login once the token is gone.
 */
const PUBLIC_ROUTES = [
  "/splash",
  "/onboarding",
  "/update-required",
  "/login",
  "/register",
  "/forgot-password",
  "/forgot-pin",
  "/create-pin",
  "/security-setup",
  "/security-verify",
];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export default function SessionGuard() {
  const { showAlert } = useAlert();

  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const accessToken = useAppSelector((state) => state.auth.accessToken);

  const pathname = usePathname();

  /**
   * The API layer emits this when a request cannot be recovered (expired or
   * missing refresh token, invalid session). Show the error and return the
   * user to login.
   */
  useEffect(
    () =>
      subscribeToSessionExpired(() => {
        // Drop cached data so the next login starts clean.
        store.dispatch(baseApi.util.resetApiState());

        showAlert({
          type: "error",
          title: "Session Expired",
          message: "You have been signed out. Please sign in again.",
        });

        router.replace("/(auth)/login");
      }),
    [showAlert],
  );

  /**
   * Safety net: if the session is hydrated but has no access token (for
   * example the user was signed out from another screen), a protected
   * screen must not stay visible.
   */
  useEffect(() => {
    if (!hydrated || accessToken) {
      return;
    }

    if (isPublicRoute(pathname)) {
      return;
    }

    router.replace("/(auth)/login");
  }, [hydrated, accessToken, pathname]);

  return null;
}
