import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../../feature/authSlice";
import cartReducer from "../../feature/cartSlice";
import productReducer from "../../feature/productSlice";
import productCategoryReducer from "../../feature/productCategorySlice";
import roleReducer from "../../feature/roleSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    product: productReducer,
    productCategory: productCategoryReducer,
    role: roleReducer,
  },
});

export default store;
