import React, { Fragment, useEffect, useRef, useState } from "react";
import AppLogo from "../ui/AppLogo";
import { useDispatch, useSelector } from "react-redux";
import { setThemeColor, toggleSideBar, toggleTheme } from "../../app/features/theme";
import { FaBars, FaEye, FaEyeSlash, FaRegMoon } from "react-icons/fa";
import { FaCrown } from "react-icons/fa6";
import { MdOutlineLightMode } from "react-icons/md";
import { CiSettings } from "react-icons/ci";
import { IoNotificationsOutline, IoChatboxOutline } from "react-icons/io5";
import socketService from "../../services/socketService";
import Modal from "../modal/Modal";
import ColorCard from "../theme/ColorCard";
import NotificationDropdown from "./NotificationDropdown";
import { getAllNotificationsByUser } from "../../app/features/notification";
import { setPremiumModal } from "../../app/features/user";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { useNavigate } from "react-router-dom";
import AppInput from "../form/AppInput";
import ErrorMessage from "../form/ErrorMessage";
import * as Yup from "yup";
import Form from "../form/Form";
import { Toast } from "../theme/Toast";
import Button from "../form/Button";
import { logoutUser } from "../../app/features/auth";
import { colors } from "../../configs/colors";
import LanguagePicker from "../language/LanguagePicker";
import { useTranslation } from "../../utils/useTranslation";
import { client } from "../../configs/client";
import { getBadgeTier } from "../../utils/badgePlans";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";

const Navbar = () => {
  //** States */
  const [showSetting, setShowSetting] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [isActiveDropDown, setIsActiveDropDown] = useState(false);
  const [isOldPassword, setIsOldPassword] = useState(true);
  const [isPassword, setIsPassword] = useState(true);
  const [isConfirmPassword, setIsConfirmPassword] = useState(true);
  const [changeLoading, setChangeLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const notificationRef = useRef(null);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const { t } = useTranslation();

  //** Redux */
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.theme);
  const { user, isLoading } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { totalNotifications, totalUnreadNotifications } = useSelector((state) => state.notification);

  //** Methods */

  const handleToggleTheme = () => {
    dispatch(toggleTheme());
  };

  const handleThemeColor = (color) => {
    dispatch(setThemeColor(color));
  };

  const handleToggleDropDown = () => {
    setIsActiveDropDown((prev) => !prev);
  };

  const handleClickOutside = (event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setIsActiveDropDown(false);
    }
    if (notificationRef.current && !notificationRef.current.contains(event.target)) {
      setShowNotifications(false);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate("/");
  };

  const handleChangePassword = async (data, { resetForm }) => {
    setChangeLoading(true);
    try {
      const payload = {
        id: user?.id,
        role: "user",
        currentPassword: data.oldPassword,
        newPassword: data.newPassword,
      };
      const { data: res } = await client.post(`/user/changePassword`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      Toast("success", res?.message || t("passwordUpdated"));
      resetForm();
      setPasswordModal(false);
    } catch (error) {
      Toast("error", error?.response?.data?.message || error?.message || t("errorUpdatingPassword"));
    } finally {
      setChangeLoading(false);
    }
  };

  const handleToggleSidebar = () => {
    dispatch(toggleSideBar());
  };

  useEffect(() => {
    if (token && user?.id) {
      dispatch(getAllNotificationsByUser({ userId: user.id, token }));

      const fetchUnreadChatCount = async () => {
        try {
          const { data } = await client.get("/api/v1/chat/unread-count", {
            headers: { Authorization: `Bearer ${token}` }
          });
          setUnreadChatCount(data?.data?.totalUnread || 0);
        } catch (err) {
          console.error("Failed to fetch unread chat count:", err);
        }
      };

      fetchUnreadChatCount();

      // Setup Socket for Navbar notifications
      socketService.connect(user.id);

      const handleSocketUpdate = () => {
        fetchUnreadChatCount();
      };

      socketService.on("receive_message", handleSocketUpdate);
      socketService.on("messages_read", handleSocketUpdate);
      socketService.on("unread_count_refreshed", handleSocketUpdate);

      return () => {
        socketService.off("receive_message");
        socketService.off("messages_read");
        socketService.off("unread_count_refreshed");
      };
    }
  }, [dispatch, token, user?.id]);

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const validationSchema = Yup.object().shape({
    oldPassword: Yup.string().required(t("oldPasswordRequired")),
    newPassword: Yup.string()
      .required(t("passwordRequired"))
      .min(8, t("passwordMinLength"))
      .max(20, t("passwordMaxLength"))
      .matches(/[a-zA-Z]/, t("passwordLetterRequired"))
      .matches(/[0-9]/, t("passwordNumberRequired"))
      .matches(/[\W_]/, t("passwordSpecialCharRequired")),
    confirmNewPassword: Yup.string()
      .required(t("confirmPasswordRequired"))
      .oneOf([Yup.ref("newPassword"), null], t("passwordsMustMatch")),
  });

  return (
    <div className="navbar">
      <div className="flex-center gap-2">
        <FaBars
          size={20}
          className={`${!theme.isSideBarOpen ? "block" : "hidden"}`}
          onClick={handleToggleSidebar}
        />
        {theme.mode === "light" ? (
          <FaRegMoon
            onClick={handleToggleTheme}
            className="text-light_text_1"
            size={20}
          />
        ) : (
          <MdOutlineLightMode
            onClick={handleToggleTheme}
            color="white"
            size={20}
          />
        )}
      </div>

      <div className="navbar-logo mobile-logo">
        <AppLogo alt="Wotcha Gotcha logo" className="navbar-logo-img" />
      </div>

      <div className="navbar-logo desktop-logo">
        <AppLogo alt="Wotcha Gotcha logo" className="navbar-logo-img" />
      </div>

      <div className="flex-center gap-2 relative">
        <div className="language-icon">
          <LanguagePicker />
        </div>

        <div className="relative" ref={notificationRef}>
          <div
            className="cursor-pointer hover:opacity-70 relative p-1 transition-all duration-200"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <IoNotificationsOutline size={28} className="text-black dark:text-white" />
            {totalUnreadNotifications > 0 && (
              <span className={`absolute -top-1 -right-1 w-5 h-5 flex-center text-[10px] font-bold text-white dark:text-yellow-500 ${theme.bgColor} dark:bg-white rounded-full border-2 border-white dark:border-black`}>
                {totalUnreadNotifications > 999 ? Math.ceil(totalUnreadNotifications / 1000) + 'k' : totalUnreadNotifications}
              </span>
            )}
          </div>
          <NotificationDropdown isOpen={showNotifications} onClose={() => setShowNotifications(false)} />
        </div>

        <div
          className="cursor-pointer hover:opacity-70 flex items-center gap-1.5 transition-all duration-200"
          onClick={() => navigate("/chat")}
        >
          <div className="relative p-1">
            <IoChatboxOutline size={26} className="text-black dark:text-white" />
            {unreadChatCount > 0 && (
              <span className={`absolute -top-1 -right-1 w-5 h-5 flex-center text-[10px] font-bold text-white dark:text-yellow-500 ${theme.bgColor} dark:bg-white rounded-full border-2 border-white dark:border-black`}>
                {unreadChatCount > 9 ? "9+" : unreadChatCount}
              </span>
            )}
          </div>
        </div>

        {/* <CiSettings
          size={30}
          className="hover:opacity-60 settings-icon"
          onClick={() => setShowSetting(true)}
        /> */}

        <div className="relative">
          <div
            className="flex-center gap-2 cursor-pointer"
            onClick={handleToggleDropDown}
            aria-haspopup="true"
            aria-expanded={isActiveDropDown}
          >
            {(() => {
              const badgeTier = getBadgeTier(user);
              const isPremium = isUserPremium(user);
              const avatarRingClass = badgeTier
                ? getBadgeRingClass(badgeTier)
                : isPremium
                ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                : "";

              return (
                <div className="relative flex items-center gap-2">
                  <div className="relative">
                    <div className={`avatar ${theme.bgColor} overflow-hidden flex items-center justify-center ${avatarRingClass}`}>
                      {user?.image ? (
                        <img src={user?.image} className="w-full h-full object-cover" alt="avatar" />
                      ) : (
                        <span className="text-black dark:text-white">{user?.username?.charAt(0)?.toUpperCase()}</span>
                      )}
                    </div>
                    {isPremium && (
                      <div className="absolute -bottom-1 -right-1 bg-white dark:bg-dark_bg_1 rounded-full p-[2px] shadow-sm">
                        <FaCrown className="text-yellow-500 w-3 h-3" title={t("premiumUser")} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 className="avatar-text truncate max-w-[120px] sm:max-w-[160px]">
                      {user?.username}
                    </h1>
                    {badgeTier && <BadgeIcon tier={badgeTier} size="sm" />}
                  </div>
                </div>
              );
            })()}
          </div>

          <div
            ref={dropdownRef}
            className={`dropdown-menu ${isActiveDropDown ? "block" : "hidden"}`}
            role="menu"
          >
            <p
              className="dropdown-item"
              onClick={() => {
                navigate("/profile");
                setIsActiveDropDown(false);
              }}
            >
              {t("profile")}
            </p>
            <p
              className="dropdown-item"
              onClick={() => {
                dispatch(setPremiumModal(true));
                setIsActiveDropDown(false);
              }}
            >
              {t("settings")}
            </p>
            {Boolean(getBadgeTier(user)) && (
              <p
                className="dropdown-item"
                onClick={() => {
                  navigate("/profile/analytics");
                  setIsActiveDropDown(false);
                }}
              >
                {t("creatorAnalytics") || "Analytics"}
              </p>
            )}
            <p
              className="dropdown-item"
              onClick={() => {
                setPasswordModal(true);
                setIsActiveDropDown(false);
              }}
            >
              {t("changePassword")}
            </p>
            <p className="dropdown-item" onClick={handleLogout}>
              {t("logout")}
            </p>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showSetting}
        onClose={() => setShowSetting(false)}
        title={t("settings")}
      >
        <h1 className="sub-heading">{t("themeColors")}</h1>
        <div className="theme-color">
          {colors.map((color, i) => (
            <ColorCard
              key={i}
              color={color.color}
              onClick={() => handleThemeColor(color.value)}
            />
          ))}
        </div>
      </Modal>

      <Modal
        isOpen={passwordModal}
        onClose={() => setPasswordModal(false)}
        title={t("changePassword")}
      >
        <Form
          initialValues={{
            oldPassword: "",
            newPassword: "",
            confirmNewPassword: "",
          }}
          validationSchema={validationSchema}
          onSubmit={handleChangePassword}
        >
          {({ values, handleChange, handleSubmit }) => (
            <div className="flex flex-col gap-5">
              <AppInput
                type={isOldPassword ? "password" : "text"}
                label={t("oldPassword")}
                placeholder="********"
                icon={isOldPassword ? FaEye : FaEyeSlash}
                onIconClick={() => setIsOldPassword((prev) => !prev)}
                name="oldPassword"
                onChange={handleChange("oldPassword")}
                value={values["oldPassword"]}
              />
              <ErrorMessage name="oldPassword" />
              <AppInput
                type={isPassword ? "password" : "text"}
                label={t("newPassword")}
                placeholder="********"
                icon={isPassword ? FaEye : FaEyeSlash}
                onIconClick={() => setIsPassword((prev) => !prev)}
                name="newPassword"
                onChange={handleChange("newPassword")}
                value={values["newPassword"]}
              />
              <ErrorMessage name="newPassword" />
              <AppInput
                label={t("confirmNewPassword")}
                placeholder="********"
                icon={isConfirmPassword ? FaEye : FaEyeSlash}
                onIconClick={() => setIsConfirmPassword((prev) => !prev)}
                type={isConfirmPassword ? "password" : "text"}
                name="confirmNewPassword"
                onChange={handleChange("confirmNewPassword")}
                value={values["confirmNewPassword"]}
              />
              <ErrorMessage name="confirmNewPassword" />
              <div className="flex-end">
                <Button
                  title={t("update")}
                  onClick={handleSubmit}
                  isLoading={changeLoading || isLoading}
                />
              </div>
            </div>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default Navbar;
