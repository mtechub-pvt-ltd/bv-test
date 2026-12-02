import axios from "axios";
import { getAuthToken, notifyUnauthorized } from "./authBridge";

export const API_URL = import.meta.env.VITE_API_URL || "";
export const APP_ENV = import.meta.env.VITE_APP_ENV || "stage";
export const FIREBASE_VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || "";
export const AGORA_APP_ID = import.meta.env.VITE_AGORA_APP_ID || "";

export const client = axios.create({
  baseURL: API_URL,
  timeout: 25000,
});

// Auth endpoints legitimately answer 401 (wrong password / bad or expired code); never treat
// those as an expired session.
const AUTH_ENDPOINT_RE =
  /\/user\/(login|register|forgetPassword|verifyOtp|reset_password|verifyEmailOtp|resendEmailVerificationOtp)(\?|$|\/)/;

client.interceptors.request.use((config) => {
  const headers = config.headers;
  const hasAuth = headers && (headers.Authorization || headers.authorization);
  if (!hasAuth && !AUTH_ENDPOINT_RE.test(String(config.url || ""))) {
    const token = getAuthToken();
    if (token) {
      if (typeof headers?.set === "function") headers.set("Authorization", `Bearer ${token}`);
      else config.headers = { ...(headers || {}), Authorization: `Bearer ${token}` };
    }
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || "");
    // Only react when we actually sent a session token (otherwise it is not an expired session).
    const sentAuth = !!(error?.config?.headers?.Authorization || error?.config?.headers?.get?.("Authorization"));
    if (status === 401 && sentAuth && !AUTH_ENDPOINT_RE.test(url)) {
      notifyUnauthorized();
    }
    return Promise.reject(error);
  }
);
