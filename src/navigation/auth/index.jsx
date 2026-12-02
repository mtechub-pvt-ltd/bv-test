import React from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import Login from "../../views/Auth/Login";
import ForgotPassword from "../../views/Auth/ForgotPassword";
import VerifyEmail from "../../views/Auth/VerifyEmail";
import ResetPassword from "../../views/Auth/ResetPassword";
import Register from "../../views/Auth/Register";

const AuthNavigator = () => {
  const location = useLocation();

  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/sign-up" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* Catch-all for unauthenticated users accessing restricted paths */}
      <Route
        path="*"
        element={
          <Navigate
            to={`/?returnUrl=${encodeURIComponent(
              location.pathname + location.search
            )}`}
            replace
          />
        }
      />
    </Routes>
  );
};

export default AuthNavigator;
