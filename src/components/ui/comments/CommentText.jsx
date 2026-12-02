import React from "react";
import { splitMentions } from "./commentHelpers";

/**
 * Renders comment text and highlights @mentions.
 * Built from React nodes only (never injects HTML), so user text can't run script.
 */
const CommentText = ({ text, className = "" }) => (
  <span className={className}>
    {splitMentions(text).map((part, i) =>
      part.type === "mention" ? (
        <span key={i} className="font-medium text-blue-700 dark:text-blue-300">
          {part.value}
        </span>
      ) : (
        <React.Fragment key={i}>{part.value}</React.Fragment>
      )
    )}
  </span>
);

export default React.memo(CommentText);
