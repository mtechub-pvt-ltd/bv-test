import "./App.css";
import { useDispatch, useSelector } from "react-redux";
import Router from "./router/Router";
import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import AuthNavigator from "./navigation/auth";
import { jwtDecode } from "jwt-decode";
import { useEffect, useState } from "react";
import { getUserProfileData, setPremiumModal, setBadgeModal } from "./app/features/user";
import { Spinner } from "./components/theme/Loader";
import ProfileSettingsModal from "./components/modal/ProfileSettingsModal";
import BadgeSubscriptionModal from "./components/modal/BadgeSubscriptionModal";
import { verifyPayment } from "./app/features/payments";
import { logoutUser } from "./app/features/auth";
import { Toast } from "./components/theme/Toast";
import { PREMIUM_KEYS } from "./configs/subscriptionKeys";
import { submitGoldBadgeApplication } from "./services/goldBadge";
import { useNavigate } from "react-router-dom";
import {
  initLivePushForegroundListener,
  initLivePushRegistration,
} from "./services/push/firebaseLivePush";

function App() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const showPremiumModal = useSelector((state) => state.user.showPremiumModal);
  const showBadgeModal = useSelector((state) => state.user.showBadgeModal);

  const [isLoading, setIsLoading] = useState(true);

  const getUserDetails = async () => {
    try {
      setIsLoading(true);
      const decodeToken = jwtDecode(token);

      const currentTime = Math.floor(Date.now() / 1000);

      if (decodeToken.exp < currentTime) {
        dispatch(logoutUser());
      }

      const userId = decodeToken.userId;

      const userRes = await dispatch(getUserProfileData({ userId, token })).unwrap();
      // Persist known premium plan key if backend provides it
      try {
        const key = userRes?.user?.premium_subscription_key || userRes?.user?.banner_subscript_key;
        if (PREMIUM_KEYS.includes(key)) {
          window.localStorage.setItem("wg_premium_plan_key", key);
        }
        const badgeKey = userRes?.user?.badge_subscription_key;
        if (badgeKey) {
          window.localStorage.setItem("wg_badge_plan_key", badgeKey);
        } else {
          window.localStorage.removeItem("wg_badge_plan_key");
        }
      } catch (e) { }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      getUserDetails();
    } else {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    initLivePushRegistration({ token });
    initLivePushForegroundListener({
      onLiveStreamNotification: ({ title, body, channelName }) => {
        Toast("success", `${title}${body ? ` - ${body}` : ""}`);
        if (!channelName) return;
        if (Notification?.permission === "granted") {
          const n = new Notification(title, { body });
          n.onclick = () => {
            window.focus();
            navigate(`/live-stream/${channelName}?role=audience`);
          };
        }
      },
      onGenericNotification: ({ title, body, data }) => {
        Toast("success", `${title}${body ? ` - ${body}` : ""}`);
        if (Notification?.permission === "granted") {
          const n = new Notification(title, { body });
          n.onclick = () => {
            window.focus();
            const explicitRoute = data?.route;
            if (explicitRoute) {
              navigate(explicitRoute);
              return;
            }
            // Fallback route for module-item notifications.
            if (data?.moduletype && data?.item_id) {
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
              const routeModule = moduleToRoute[String(data.moduletype)] || "mondo-market";
              navigate(`/post/${routeModule}/${data.item_id}`);
            }
          };
        }
      },
    });
  }, [token]);

  // Handle redirect back from Stripe globally
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const success = queryParams.get("success");
    const sessionId = queryParams.get("session_id");
    const returnPathRaw = queryParams.get("return_path");
    const safeReturnPath = (() => {
      if (!returnPathRaw) return null;
      try {
        const decoded = decodeURIComponent(returnPathRaw);
        return decoded.startsWith("/") ? decoded : null;
      } catch (e) {
        return null;
      }
    })();

    // Do NOT default to banner — that applied banner flags on badge checkouts when plan_id was missing.
    const planId = queryParams.get("plan_id") || null;

    if (success === "true" && sessionId && token) {
      const handleVerify = async () => {
        try {
          const verifyResult = await dispatch(verifyPayment({
            token,
            payload: {
              sessionId,
              ...(planId ? { plan_id: planId } : {}),
            },
          })).unwrap();

          if (verifyResult?.success && verifyResult?.result?.status === 'paid') {
            Toast("success", "Subscription activated successfully!");
            const appliedPlan =
              verifyResult?.result?.plan_id ||
              planId ||
              "";
            try {
              if (String(appliedPlan).toLowerCase().includes("badge")) {
                // Gold badges require admin verification approval before displaying icon or unlocking features
                if (!String(appliedPlan).toLowerCase().includes("gold")) {
                  window.localStorage.setItem("wg_badge_plan_key", appliedPlan);
                }
              } else if (
                String(appliedPlan).includes("premium") ||
                PREMIUM_KEYS.includes(appliedPlan)
              ) {
                window.localStorage.setItem("wg_premium_plan_key", appliedPlan);
              }
            } catch (e) { }
            // Refresh profile so badge / premium flags update in Redux + profile UI
            await getUserDetails();

            // If user filled a Gold Business Verification form prior to payment, submit it to DB now that payment is verified!
            try {
              const pendingAppStr = window.localStorage.getItem("pending_gold_badge_app");
              if (pendingAppStr) {
                const pendingPayload = JSON.parse(pendingAppStr);
                const submitRes = await submitGoldBadgeApplication({ token, payload: pendingPayload });
                if (submitRes?.statusCode === 200 || submitRes?.success) {
                  Toast("success", "Gold Business Verification application submitted for admin review!");
                  window.localStorage.removeItem("pending_gold_badge_app");
                }
              }
            } catch (e) {
              console.error("Auto-submit Gold Badge application error:", e);
            }
          } else {
            Toast("error", verifyResult?.message || "Payment verification failed");
          }
        } catch (error) {
          console.error(error);
          Toast("error", error?.message || "An error occurred during verification");
        } finally {
          // Clear URL params
          window.history.replaceState({}, document.title, window.location.pathname);
          // Return to the page where checkout was initiated.
          if (safeReturnPath && safeReturnPath !== window.location.pathname) {
            navigate(safeReturnPath);
          }
        }
      };
      handleVerify();
    } else if (queryParams.get("cancel") === "true") {
      Toast("warning", "Subscription cancelled.");
      window.history.replaceState({}, document.title, window.location.pathname);
      if (safeReturnPath && safeReturnPath !== window.location.pathname) {
        navigate(safeReturnPath);
      }
    }
  }, [token, dispatch]);

  if (isLoading) {
    return (
      <div className={`${theme.mode === "dark" && "dark"}`}>
        {" "}
        <Spinner size="xl" className="h-[100vh]" />
      </div>
    );
  }

  return (
    <div
      className={`full overflow-x-hidden ${
        theme.mode === "dark" && "dark"
      }  dark:bg-dark_bg_4 bg-white dark:text-dark_text_1`}
    >
      {token ? (
        <>
          <Sidebar />
          <div className={`routes-container ${!theme.isSideBarOpen && "w-full"}`}>
            <Navbar />
            <div className="main-content">
              <Router />
            </div>
          </div>
        </>
      ) : (
        <AuthNavigator />
      )}
      <ProfileSettingsModal
        isOpen={showPremiumModal}
        onClose={() => dispatch(setPremiumModal(false))}
      />
      <BadgeSubscriptionModal
        isOpen={showBadgeModal}
        onClose={() => dispatch(setBadgeModal(false))}
      />
    </div>
  );
}

export default App;
