import React from "react";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";

const DEFAULT_ROLES = [
  { id: "admin", rolename: "admin", pages: ["Full_Access"], permissions: ["view", "create", "edit", "delete"] },
  { id: "user", rolename: "user", pages: ["Profile"], permissions: ["view"] },
];

export const fetchRoles = createAsyncThunk(
  "role/fetchRoles",
  async (params = {}) => {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (!apiUrl) return DEFAULT_ROLES;
    try {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
      ).toString();
      const res = await fetch(`${apiUrl}/api/roles${qs ? `?${qs}` : ""}`);
      if (!res.ok) return DEFAULT_ROLES;
      const data = await res.json();
      const list = data?.data || data?.roles || data;
      return Array.isArray(list) ? list : DEFAULT_ROLES;
    } catch {
      return DEFAULT_ROLES;
    }
  }
);

const roleSlice = createSlice({
  name: "role",
  initialState: {
    roles: DEFAULT_ROLES,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoles.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = Array.isArray(action.payload) ? action.payload : DEFAULT_ROLES;
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to load roles";
      });
  },
});

export const useRoles = () => {
  const dispatch = useDispatch();
  const { roles, loading, error } = useSelector((state) => state.role);

  const getRoles = React.useCallback((params) => dispatch(fetchRoles(params)), [dispatch]);

  return { roles, loading, error, getRoles, fetchRoles: getRoles };
};

export default roleSlice.reducer;
