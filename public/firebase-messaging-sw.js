/* global importScripts, firebase */
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyASGtRRMK60v_qDfueQ8EAeeFuBNW7FrOc",
  authDomain: "wotchagotcha-cf757.firebaseapp.com",
  databaseURL: "https://wotchagotcha-cf757-default-rtdb.firebaseio.com",
  projectId: "wotchagotcha-cf757",
  storageBucket: "wotchagotcha-cf757.firebasestorage.app",
  messagingSenderId: "333990957728",
  appId: "1:333990957728:web:61766c8ef5deaf75ec2fc5",
  measurementId: "G-MSHVWLHW25",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || "New notification";
  const body = payload?.notification?.body || "";
  const data = payload?.data || {};
  const channelName = data?.channelName || "";
  const moduleToRoute = {
    xpi: "video-mania",
    picTour: "pic-tours",
    news: "on-news",
    qafi: "qafi",
    gebc: "ebic",
    sports: "sports-&-sports",
    item: "mondo-market",
    tvProgmax: "tv-progmax",
    kidVids: "kid-vids",
    fanStar: "fan-star-zone",
    learningHobbies: "learning-and-hobbies",
    cinematics: "cinematic",
    openLetters: "open-letters",
  };
  const resolvedUrl =
    data?.route ||
    (channelName
      ? `/live-stream/${channelName}?role=audience`
      : data?.moduletype && data?.item_id
      ? `/post/${moduleToRoute[String(data.moduletype)] || "mondo-market"}/${data.item_id}`
      : "/");
  self.registration.showNotification(title, {
    body,
    icon: "/vite.svg",
    data: {
      url: resolvedUrl,
    },
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification?.data?.url || "/";
  event.waitUntil(clients.openWindow(url));
});

