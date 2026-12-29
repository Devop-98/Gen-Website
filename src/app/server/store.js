import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { apiSlice } from "../../api/apiSlice.js";
import { featureReducers } from "../../feature/index.js";

export const createStore = (preloadedState) => {
  const nextStore = configureStore({
    reducer: {
      [apiSlice.reducerPath]: apiSlice.reducer,
      ...featureReducers,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(apiSlice.middleware),
    preloadedState,
    devTools: import.meta.env.DEV,
  });

  return nextStore;
};

let preloadedState;
export let hasSsrPreloadedState = false;
if (typeof window !== "undefined" && window.__INITIAL_STATE__) {
  preloadedState = window.__INITIAL_STATE__;
  hasSsrPreloadedState = true;
  delete window.__INITIAL_STATE__;
}

export const store = createStore(preloadedState);

setupListeners(store.dispatch);

export default store;
