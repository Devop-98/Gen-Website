import React from "react";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { productsData } from "../utils/apiData";

export const normalizeProduct = (p = {}) => ({
  ...p,
  id: p.id || p._id,
  name: p.name || p.title || "",
  title: p.title || p.name || "",
  category: p.category || p.categoryName || "",
  categoryId: p.categoryId || p.category_id || "",
  image: p.image || (Array.isArray(p.images) ? p.images[0] : ""),
  price: p.price ?? 0,
});

export const fetchProducts = createAsyncThunk(
  "product/fetchProducts",
  async (params = {}) => {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (!apiUrl) return productsData || [];
    try {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
      ).toString();
      const res = await fetch(`${apiUrl}/api/products${qs ? `?${qs}` : ""}`);
      if (!res.ok) return productsData || [];
      const data = await res.json();
      const list = data?.data || data?.products || data;
      return Array.isArray(list) ? list : productsData || [];
    } catch {
      return productsData || [];
    }
  }
);

const productSlice = createSlice({
  name: "product",
  initialState: {
    products: productsData || [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to load products";
      });
  },
});

export const useProducts = () => {
  const dispatch = useDispatch();
  const { products, loading, error } = useSelector((state) => state.product);

  const getProducts = React.useCallback(
    (params) => dispatch(fetchProducts(params)),
    [dispatch]
  );

  return { products, loading, error, getProducts };
};

export default productSlice.reducer;
