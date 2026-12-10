import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface SecurityState {
  setup_required: boolean;
  verification_required: boolean;
  methods: string[];
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: any | null;
  security: SecurityState | null;
  hydrated: boolean;
  sessionVerified: boolean;
}

interface CredentialsPayload {
  access: string;
  refresh?: string;
  user: any;
  security?: SecurityState;
}

const initialState: AuthState = {
  accessToken: null,
  refreshToken: null,
  user: null,
  security: null,
  hydrated: false,
  sessionVerified: false,
};

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    setCredentials: (state, action: PayloadAction<CredentialsPayload>) => {
      state.accessToken = action.payload.access;

      if (action.payload.refresh) {
        state.refreshToken = action.payload.refresh;
      }

      state.user = action.payload.user;

      if (action.payload.security) {
        state.security = action.payload.security;
      }
    },

    setSecurityMethods: (state, action: PayloadAction<string[]>) => {
      const methods = [...new Set(action.payload)];

      state.security = {
        methods,
        setup_required: methods.length === 0,
        verification_required: methods.length > 0,
      };
    },

    setAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
    },

    setRefreshToken: (state, action: PayloadAction<string>) => {
      state.refreshToken = action.payload;
    },

    setHydrated: (state, action: PayloadAction<boolean>) => {
      state.hydrated = action.payload;
    },
    setSessionVerified: (state, action: PayloadAction<boolean>) => {
      state.sessionVerified = action.payload;
    },
    logout: (state) => {
      state.accessToken = null;
      state.refreshToken = null;
      state.user = null;
      state.security = null;
      state.sessionVerified = false;
      state.hydrated = true;
    },
  },
});

export const {
  setCredentials,
  setSecurityMethods,
  setAccessToken,
  setRefreshToken,
  setHydrated,
  setSessionVerified,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
