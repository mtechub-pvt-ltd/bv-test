import React from "react";
import AppInput from "../form/AppInput";
import EmojiPicker from "../form/EmojiPicker";
import { IoSendOutline } from "react-icons/io5";

const EmojiInput = ({
  value,
  onChange,
  onSubmit,
  onEmojiSelect,
  placeholder,
  className,
  isActive,
  readOnly,
  ariaLabel,
  maxLength,
  disabled = false,
  sendLabel,
  multiline = true,
  onKeyDown: callerOnKeyDown,
}) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (onSubmit && !disabled) onSubmit();
      return;
    }
    if (callerOnKeyDown) callerOnKeyDown(e);
  };

  return (
    <AppInput
      placeholder={placeholder}
      rounded="rounded-xl"
      value={value}
      onChange={onChange}
      icon={IoSendOutline}
      onIconClick={onSubmit}
      iconAriaLabel={sendLabel || "Send"}
      iconDisabled={disabled}
      onKeyDown={handleKeyDown}
      multiline={multiline}
      rows={1}
      isActive={isActive}
      className={className}
      readOnly={readOnly || disabled}
      aria-label={ariaLabel}
      maxLength={maxLength}
      styles="px-2"
      extra={
        <div className="pl-2 flex items-center">
          <EmojiPicker onSelect={onEmojiSelect} />
        </div>
      }
    />
  );
};

export default EmojiInput;
