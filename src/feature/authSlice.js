import React from "react";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { setCurrentUser } from "../utils";

const getInitialAuthState = () => {
  if (typeof window === "undefined") {
    return { user: null, token: null, isAuthenticated: false };
  }
  try {
    const rawUser = window.localStorage.getItem("user");
    const token = window.localStorage.getItem("token");
    const user = rawUser ? JSON.parse(rawUser) : null;
    return {
      user,
      token: token || null,
      isAuthenticated: Boolean(user || token),
    };
  } catch {
    return { user: null, token: null, isAuthenticated: false };
  }
};

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (!apiUrl) {
        const fallbackUser = {
          fullname: credentials?.mobile || "Guest User",
          mobile: credentials?.mobile || "",
          role: "user",
        };
        setCurrentUser(fallbackUser);
        return { user: fallbackUser, token: "local-session" };
      }
      const res = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return rejectWithValue(data?.message || "Login failed");
      }
      const user = data?.user || data?.data?.user || data?.data || null;
      const token = data?.token || data?.data?.token || null;
      if (user) setCurrentUser(user);
      if (token && typeof window !== "undefined") {
        window.localStorage.setItem("token", token);
      }
      return { user, token };
    } catch (err) {
      return rejectWithValue(err?.message || "Unable to reach authentication server");
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (payload, { rejectWithValue }) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (!apiUrl) {
        return { message: "OTP sent", data: payload };
      }
      const res = await fetch(`${apiUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return rejectWithValue(data?.message || "Registration failed");
      }
      return data;
    } catch (err) {
      return rejectWithValue(err?.message || "Unable to reach authentication server");
    }
  }
);

export const verifyOtpUser = createAsyncThunk(
  "auth/verifyOtp",
  async (payload, { rejectWithValue }) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (!apiUrl) {
        return { message: "Verified", data: payload };
      }
      const res = await fetch(`${apiUrl}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return rejectWithValue(data?.message || "OTP verification failed");
      }
      return data;
    } catch (err) {
      return rejectWithValue(err?.message || "Unable to reach authentication server");
    }
  }
);

const initial = getInitialAuthState();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: initial.user,
    token: initial.token,
    isAuthenticated: initial.isAuthenticated,
    loading: false,
    error: null,
  },
  reducers: {
    logoutSuccess(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
      setCurrentUser(null);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem("token");
        } catch {}
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload?.user || null;
        state.token = action.payload?.token || null;
        state.isAuthenticated = Boolean(action.payload?.user || action.payload?.token);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "Login failed";
      });
  },
});

export const { logoutSuccess } = authSlice.actions;

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, loading, error } = useSelector((state) => state.auth);

  const login = React.useCallback((creds) => dispatch(loginUser(creds)), [dispatch]);
  const register = React.useCallback((data) => dispatch(registerUser(data)), [dispatch]);
  const verifyOtp = React.useCallback((data) => dispatch(verifyOtpUser(data)), [dispatch]);
  const logout = React.useCallback(() => {
    dispatch(logoutSuccess());
    return Promise.resolve();
  }, [dispatch]);

  return { user, token, isAuthenticated, loading, error, login, register, verifyOtp, logout };
};

export default authSlice.reducer;
