import React from "react";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { categoriesData } from "../utils/apiData";
import { slugify } from "../utils/slugify";

export const getActiveVendorMobile = () =>
  String(import.meta.env.VITE_VENDOR || "").trim();

export const filterByVendor = (list = [], vendorMobile) => {
  if (!Array.isArray(list)) return [];
  if (!vendorMobile) return list;
  const hasVendorField = list.some((item) => item?.mobile || item?.vendorMobile || item?.clientKey);
  if (!hasVendorField) return list;
  return list.filter((item) => {
    const key = String(item?.mobile || item?.vendorMobile || item?.clientKey || "").trim();
    return !key || key === String(vendorMobile).trim();
  });
};

export const normalizeProductCategory = (cat = {}) => {
  const name = cat.name || cat.title || cat.categoryName || "";
  return {
    ...cat,
    id: cat.id || cat._id,
    name,
    title: cat.title || name,
    categoryName: cat.categoryName || name,
    slug: cat.slug || slugify(name),
    megaMenuKey: cat.megaMenuKey || cat.slug || slugify(name) || String(cat.id || cat._id || ""),
  };
};

export const fetchAllCategories = createAsyncThunk(
  "productCategory/fetchAll",
  async (params = {}) => {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (!apiUrl) return categoriesData || [];
    try {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null)
      ).toString();
      const res = await fetch(`${apiUrl}/api/product-categories${qs ? `?${qs}` : ""}`);
      if (!res.ok) return categoriesData || [];
      const data = await res.json();
      const list = data?.data || data?.categories || data;
      return Array.isArray(list) ? list : categoriesData || [];
    } catch {
      return categoriesData || [];
    }
  }
);

const productCategorySlice = createSlice({
  name: "productCategory",
  initialState: {
    categories: categoriesData || [],
    allCategories: categoriesData || [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllCategories.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAllCategories.fulfilled, (state, action) => {
        state.loading = false;
        const list = Array.isArray(action.payload) ? action.payload : [];
        state.categories = list;
        state.allCategories = list;
      })
      .addCase(fetchAllCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to load categories";
      });
  },
});

export const useProductCategories = () => {
  const dispatch = useDispatch();
  const { categories, allCategories, loading, error } = useSelector((state) => state.productCategory);

  const getAllCategories = React.useCallback(
    (params) => dispatch(fetchAllCategories(params)),
    [dispatch]
  );

  return { categories, allCategories, loading, error, getAllCategories };
};

export default productCategorySlice.reducer;
