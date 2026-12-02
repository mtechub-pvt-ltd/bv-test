import { initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { registerLivePushToken } from "../liveStream/agora";
import { FIREBASE_VAPID_KEY } from "../../configs/client";
import { firebaseConfig } from "../../configs/firebase";

const app = initializeApp(firebaseConfig);
let onMessageUnsubscribe = null;

const getMessagingInstance = async () => {
  if (typeof window === "undefined") return null;
  const supported = await isSupported();
  if (!supported) return null;
  return getMessaging(app);
};

const getServiceWorkerRegistration = async () => {
  if (!("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  } catch (error) {
    console.error("Service worker registration failed:", error);
    return null;
  }
};

export const initLivePushRegistration = async ({ token }) => {
  try {
    if (!token || typeof window === "undefined") return null;
    if (!("Notification" in window)) return null;

    const permission = await Notification.requestPermission();
    if (permission !== "granted") return null;

    const messaging = await getMessagingInstance();
    if (!messaging) return null;

    const serviceWorkerRegistration = await getServiceWorkerRegistration();
    const vapidKey = FIREBASE_VAPID_KEY;
    if (!vapidKey || vapidKey === "YOUR_VAPID_KEY_HERE") return null;

    const pushToken = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: serviceWorkerRegistration || undefined,
    });
    if (!pushToken) return null;

    await registerLivePushToken({ token, pushToken, platform: "web" });
    return pushToken;
  } catch (error) {
    console.error("Live push registration failed:", error);
    return null;
  }
};

export const initLivePushForegroundListener = ({ onLiveStreamNotification, onGenericNotification }) => {
  (async () => {
    const messaging = await getMessagingInstance();
    if (!messaging) return;
    if (onMessageUnsubscribe) {
      onMessageUnsubscribe();
      onMessageUnsubscribe = null;
    }
    onMessageUnsubscribe = onMessage(messaging, (payload) => {
      const data = payload?.data || {};
      if (data?.moduletype === "live_stream") {
        onLiveStreamNotification?.({
          title: payload?.notification?.title || "Live stream started",
          body: payload?.notification?.body || "Tap to watch now.",
          channelName: data?.channelName,
        });
        return;
      }
      onGenericNotification?.({
        title: payload?.notification?.title || "New notification",
        body: payload?.notification?.body || "",
        data,
      });
    });
  })();
};
