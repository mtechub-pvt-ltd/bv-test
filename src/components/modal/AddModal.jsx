import React, { useRef } from "react";
import Modal from "./Modal";
import Button from "../form/Button";
import { IoClose } from "react-icons/io5";
import { useSelector } from "react-redux";

const AddModal = ({ title, isOpen, onClose, size = "sm", children, actions = [], legacy = true, isLoading = false }) => {
  const { bgColor } = useSelector((state) => state.theme);
  // Render header with title and theme-colored circular close button, body container and footer with right-aligned action(s)
  const containerRef = useRef(null);

  const triggerChildFormSubmit = () => {
    if (isLoading) return;
    try {
      const el = containerRef.current;
      if (!el) return;
      const form = el.querySelector("form");
      if (form) {
        if (typeof form.requestSubmit === "function") {
          form.requestSubmit();
        } else {
          const submitBtn = form.querySelector("button[type=submit]");
          if (submitBtn) submitBtn.click();
          else form.submit();
        }
      }
    } catch (e) {
      console.error("AddModal: submit error", e);
    }
  };

  const renderFooter = () => {
    const validActions = (actions || []).filter((a) => a && (a.title || a.onClick || a.icon));

    // If no explicit actions provided, render a default Add button that triggers the child's form submit
    if (validActions.length === 0 && legacy) {
      return (
        <div className="flex justify-end gap-2">
          <Button
            title={title || "Add"}
            onClick={triggerChildFormSubmit}
            isLoading={isLoading}
            className={`!text-white !font-semibold hover:!opacity-90 !shadow-md ${bgColor}`}
          />
        </div>
      );
    }

    if (validActions.length === 0) return null;

    // single action => right aligned theme button
    if (validActions.length === 1) {
      const a = validActions[0];
      if (legacy) {
        return (
          <div className="flex justify-end gap-2">
            <Button
              title={a.title}
              onClick={a.onClick}
              isLoading={isLoading}
              className={`!text-white !font-semibold hover:!opacity-90 !shadow-md ${bgColor}`}
            />
          </div>
        );
      }

      return (
        <div className="flex justify-end">
          <Button title={a.title} onClick={a.onClick} icon={a.icon} lastIcon={a.lastIcon} isLoading={isLoading} />
        </div>
      );
    }

    // two actions: left small neutral, right primary
    const left = validActions[0];
    const right = validActions[1];
    if (legacy) {
      return (
        <div className="flex justify-end items-center gap-3">
          <button
            type="button"
            onClick={left.onClick}
            disabled={isLoading}
            className={`px-4 py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 font-medium ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {left.title}
          </button>
          <Button
            title={right.title}
            onClick={right.onClick}
            isLoading={isLoading}
            className={`!text-white !font-semibold hover:!opacity-90 !shadow-md ${bgColor}`}
          />
        </div>
      );
    }

    return (
      <div className="flex justify-end items-center gap-3">
        <button type="button" onClick={left.onClick} disabled={isLoading} className={`px-4 py-2 rounded-md border bg-white text-gray-700 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
          {left.title}
        </button>
        <Button title={right.title} onClick={right.onClick} icon={right.icon} lastIcon={right.lastIcon} isLoading={isLoading} />
      </div>
    );
  };

  const enhancedChildren = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && typeof child.type !== 'string') {
      return React.cloneElement(child, { hideSubmitButton: true });
    }
    return child;
  });

  // determine footer content and pass it to Modal so it stays outside the scrollable area
  const footerContent = renderFooter();

  return (
    <Modal title="" isOpen={isOpen} onClose={onClose} size={size} hideHeader footer={footerContent}>
      <div className="relative" ref={containerRef}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-4 py-4 dark:border-white/10 dark:bg-dark_bg_3">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-slate-500 dark:text-slate-400">Action</p>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-dark_text_1">{title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="close"
            className={`flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-lg text-slate-700 transition hover:opacity-95 dark:border-white/10 dark:bg-dark_bg_4 dark:text-dark_text_1 ${bgColor}`}
          >
            <IoClose />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-dark_bg_3 md:p-6">
          <div className="w-full max-w-full">{enhancedChildren}</div>
        </div>
      </div>
    </Modal>
  );
};

export default AddModal;
