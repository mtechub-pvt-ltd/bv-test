import React from "react";
import AppModal from "react-modal";
// Ensure react-modal knows the app root for accessibility and proper mounting
try {
  AppModal.setAppElement && AppModal.setAppElement("#root");
} catch (e) {
  // ignore if running in non-browser env during build
}
import { IoClose } from "react-icons/io5";
import { useSelector } from "react-redux";

const Modal = ({ title, onClose, isOpen, size = "sm", children, hideHeader = false, footer = null }) => {
  const theme = useSelector((state) => state.theme.mode);

  const customStyles = {
    content: {
      top: "50%",
      left: "50%",
      right: "auto",
      bottom: "auto",
      marginRight: "-50%",
      transform: "translate(-50%, -50%)",
      border: "none",
      background: "transparent",
      padding: 0,
      overflow: "visible",
    },
    overlay: {
      backgroundColor:
        theme === "dark" ? "rgba(2, 6, 23, 0.72)" : "rgba(15, 23, 42, 0.5)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      zIndex: 10000,
    },
  };

  return (
    <AppModal
      isOpen={isOpen}
      onRequestClose={onClose}
      style={customStyles}
      className={`modal-root ${theme === "dark" ? "dark" : ""} fixed h-auto max-h-[98vh] w-[95%] flex flex-col ${
        size === "xs"
          ? "md:w-[30%] max-w-[420px]"
          : size === "sm"
          ? "md:w-[38%] max-w-[640px]"
          : size === "md"
          ? "md:w-[60%]"
          : size === "badge"
          ? "md:w-[75%] max-w-[920px]"
          : size === "lg"
          ? "md:w-[97%] md:h-[99vh]"
          : "md:w-[38%] max-w-[640px]"
      } overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] outline-none dark:border-white/10 dark:bg-dark_bg_4 dark:text-dark_text_1`}
    >
      {!hideHeader && (
        <div className="bg-gradient-to-r from-yellow-500 via-amber-400 to-orange-400 px-5 py-4 text-slate-900 dark:from-yellow-400 dark:via-amber-300 dark:to-orange-300 dark:text-slate-900">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-[1.05rem] font-semibold text-slate-900 dark:text-slate-900">{title}</h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 bg-white/80 text-lg text-slate-900 transition hover:bg-white hover:text-red-500"
            >
              <IoClose />
            </button>
          </div>
        </div>
      )}
      <div className={`flex-1 min-h-0 max-h-[80vh] overflow-y-auto overflow-x-hidden bg-slate-50/80 ${hideHeader ? "p-0" : "p-4 md:p-5"} pb-6 dark:bg-dark_bg_3/70`}>{children}</div>

      {footer ? (
        <div className="flex-shrink-0 border-t border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-dark_bg_4">{footer}</div>
      ) : null}
    </AppModal>
  );
};

export default Modal;
