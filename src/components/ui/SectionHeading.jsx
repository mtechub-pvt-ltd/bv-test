import React from "react";

const SectionHeading = ({ title, icon, textColorClass = "", iconSize = 64 }) => {
  const renderIcon = (iconNode) => {
    if (!iconNode) return null;
    if (React.isValidElement(iconNode)) {
      const existing = iconNode.props.className || "";
      return React.cloneElement(iconNode, {
        className: `${existing} ${textColorClass}`.trim(),
        width: iconSize,
        height: iconSize,
      });
    }
    return iconNode;
  };

  return (
    <div className="dashboard-section-heading">
      {renderIcon(icon)}
      <div className="heading-text">{title}</div>
    </div>
  );
};

export default SectionHeading;
