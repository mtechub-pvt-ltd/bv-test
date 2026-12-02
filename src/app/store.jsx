import { configureStore } from "@reduxjs/toolkit";
import rootReducer from "./rootReducer";
import { persistReducer, persistStore } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { configureAuthBridge } from "../configs/authBridge";
import { logoutUser } from "./features/auth";

const persistConfig = {
  key: "root",
  storage,
  whitelist: ["theme", "auth", "language"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) => {
    return getDefaultMiddleware({
      serializableCheck: false,
    });
  },
});

configureAuthBridge({
  getToken: () => store.getState()?.auth?.token || null,
  onUnauthorized: () => {
    if (store.getState()?.auth?.token) store.dispatch(logoutUser());
  },
});

export const persistor = persistStore(store);
