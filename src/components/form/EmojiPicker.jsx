import React, { useState, useRef, useEffect } from "react";
import Picker from "@emoji-mart/react";
import emojiData from "@emoji-mart/data";
import { FaRegSmile } from "react-icons/fa";

const EmojiPicker = ({ onSelect, iconClass = "" }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const getPopoverCoords = () => {
    if (!buttonRef.current) {
      return { top: 0, left: 12, width: 352, transform: "none", maxHeight: 420 };
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const screenWidth = typeof window !== "undefined" ? window.innerWidth : 375;
    const screenHeight = typeof window !== "undefined" ? window.innerHeight : 667;
    const pickerWidth = Math.min(352, screenWidth - 24);

    let left = rect.left;
    if (left + pickerWidth > screenWidth - 12) {
      left = Math.max(12, screenWidth - pickerWidth - 12);
    }
    left = Math.max(12, left);

    const spaceAbove = rect.top;
    const spaceBelow = screenHeight - rect.bottom;
    const showAbove = spaceAbove >= 380 || spaceAbove >= spaceBelow;

    if (showAbove) {
      return {
        top: Math.max(12, rect.top - 8),
        left,
        width: pickerWidth,
        transform: "translateY(-100%)",
        maxHeight: Math.min(420, rect.top - 16),
      };
    } else {
      return {
        top: rect.bottom + 8,
        left,
        width: pickerWidth,
        transform: "none",
        maxHeight: Math.min(420, screenHeight - rect.bottom - 16),
      };
    }
  };

  const coords = open ? getPopoverCoords() : null;

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="emoji"
        onClick={(e) => { e.stopPropagation(); setOpen((s) => !s); }}
        className="p-1 bg-transparent flex items-center justify-center text-gray-400 dark:text-gray-300 hover:text-yellow-400 transition-colors"
      >
        <FaRegSmile className={iconClass || "text-lg sm:text-xl"} />
      </button>

      {open && coords && (
        <div
          className="fixed z-[10000] p-1 bg-white dark:bg-black rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700"
          style={{
            top: coords.top,
            left: coords.left,
            width: coords.width,
            maxWidth: "calc(100vw - 24px)",
            transform: coords.transform,
            maxHeight: coords.maxHeight,
            overflow: "auto",
          }}
        >
          <Picker
            data={emojiData}
            dynamicWidth={true}
            onEmojiSelect={(emoji) => {
              onSelect && onSelect(emoji?.native || emoji?.colons || "");
              setOpen(false);
            }}
            theme={document.documentElement.classList.contains('dark') ? 'dark' : 'light'}
          />
        </div>
      )}
    </div>
  );
};

export default EmojiPicker;
