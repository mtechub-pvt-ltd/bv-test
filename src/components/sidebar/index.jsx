import React, { useEffect } from "react";

import SidebarLayout from "../../layouts/sidebar/index.jsx";
import { useDispatch, useSelector } from "react-redux";
import { CgClose } from "react-icons/cg";
import { toggleSideBar } from "../../app/features/theme";

const Sidebar = () => {
  const isSideBarOpen = useSelector((state) => state.theme.isSideBarOpen);
  const dispatch = useDispatch();

  const handleToggleSidebar = () => {
    dispatch(toggleSideBar());
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024 && isSideBarOpen) {
        dispatch(toggleSideBar());
      }
      if (window.innerWidth >= 1024 && !isSideBarOpen) {
        dispatch(toggleSideBar());
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [isSideBarOpen, dispatch]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    const isOverlay = window.matchMedia("(max-width:1023px)").matches;

    if (isSideBarOpen && isOverlay) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = prevBodyOverflow || "";
      document.documentElement.style.overflow = prevHtmlOverflow || "";
    }

    return () => {
      document.body.style.overflow = prevBodyOverflow || "";
      document.documentElement.style.overflow = prevHtmlOverflow || "";
    };
  }, [isSideBarOpen]);

  return (
    <>
      {isSideBarOpen && (
        <div
          className="fixed inset-0 bg-black opacity-50 z-40 lg:hidden cursor-pointer"
          onClick={handleToggleSidebar}
        ></div>
      )}
      <div
        className={`sidebar ${
          isSideBarOpen
            ? "visible absolute lg:relative z-50 md:w-[320px] sm:w-[300px] w-[85%] lg:w-[19.5vw] lg:min-w-[285px]"
            : "hidden"
        }`}
      >
        <div className="row mb-0 flex-between">
          <div className="flex-center gap-2">
            {/* Sidebar logo hidden per request */}
          </div>
          {/* <CgClose
            onClick={handleToggleSidebar}
            size={40}
            className="cursor-pointer close-icon"
          /> */}
        </div>
        <SidebarLayout />
      </div>
    </>
  );
};

export default Sidebar;
