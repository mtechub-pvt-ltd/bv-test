import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import moment from "moment";
import { FaTrash, FaFlag, FaCrown } from "react-icons/fa";
import CommentList from "./CommentList";
import CommentText from "./comments/CommentText";
import CommentLikeButton from "./comments/CommentLikeButton";
import { hasMatchingCommentId, isRealCommentId, normalizeComment } from "./comments/commentHelpers";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import BadgeIcon, { getBadgeRingClass } from "./BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { editCommentApi, deleteCommentApi, detectCommentModule } from "../../services/comment/commentService";
import { useTranslation } from "../../utils/useTranslation";
import Modal from "../modal/Modal";
import ReportCommentModal from "../modal/ReportCommentModal";
import { Toast } from "../theme/Toast";
import EmojiInput from "./EmojiInput";


// One look for every action: 44px minimum target, visible keyboard focus, readable contrast.
const ACTION_BASE =
  "inline-flex items-center justify-center gap-1 min-h-11 min-w-11 px-2 rounded-md text-xs font-medium " +
  "transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 " +
  "disabled:opacity-50 disabled:cursor-not-allowed";
const ACTION_NEUTRAL = `${ACTION_BASE} text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white`;
const ACTION_EDIT = `${ACTION_BASE} text-blue-700 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200`;
const ACTION_DANGER = `${ACTION_BASE} text-red-700 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300`;

const Avatar = ({ src, alt, size = 36, badgeTier = null, isPremium = false }) => {
  const resolved = src ? resolveMediaUrl(src) : null;
  const displayName = alt && String(alt).trim() ? String(alt).trim() : "User";
  const initial = displayName.charAt(0).toUpperCase() || "U";
  const ring = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-2 ring-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.5)]"
    : "";

  if (!resolved) {
    return (
      <div
        aria-hidden
        className={`rounded-full bg-gray-200 dark:bg-dark_bg_4 flex items-center justify-center font-semibold shrink-0 ${ring}`}
        style={{ width: size, height: size }}
      >
        <span className="text-gray-700 dark:text-gray-200" style={{ fontSize: Math.floor(size / 2) }}>{initial}</span>
      </div>
    );
  }
  return (
    <img
      src={resolved}
      alt={displayName}
      loading="lazy"
      decoding="async"
      className={`rounded-full object-cover shrink-0 ${ring}`}
      style={{ width: size, height: size }}
    />
  );
};

/**
 * ONE comment row, used by every module, the post page and the fullscreen viewer.
 *
 * Accepts the raw comment through `commentObject` (preferred). The older split props
 * (id / username / comment / avatar / time / replies) still work.
 */
const CommentItem = ({
  id: idProp,
  username: usernameProp,
  comment: commentProp,
  avatar: avatarProp,
  time: timeProp,
  replies: repliesProp,
  onReply,
  commentObject = null,
  isNested = false,
  module = null,
  onCommentUpdated,
  onCommentDeleted,
  onProfileClick,
  highlightedCommentId = null,
  optimistic = false,
  highlightColor = "",
  as: Wrapper = "div",
}) => {
  const { t } = useTranslation();
  const currentUser = useSelector((state) => state.user?.user);
  const authState = useSelector((state) => state.auth);
  const token = authState?.token || currentUser?.token;

  const data = normalizeComment(commentObject || {});
  const id = idProp ?? data.id;
  const username = usernameProp ?? (commentObject ? data.name : "User");
  const avatar = avatarProp ?? data.avatar;
  const time = timeProp ?? data.time;
  const replies = repliesProp ?? data.replies;
  const initialText = commentObject ? data.text : commentProp || "";

  // Local state so the row reacts instantly to edit / delete
  const [isDeleted, setIsDeleted] = useState(data.isDeleted);
  const [isEdited, setIsEdited] = useState(data.isEdited);
  const [editedAt, setEditedAt] = useState(data.editedAt);
  const [currentText, setCurrentText] = useState(initialText);

  const [showReplies, setShowReplies] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(initialText);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reported, setReported] = useState(false);
  const [loginPrompt, setLoginPrompt] = useState("");

  // Keep in sync when the list is refetched
  useEffect(() => {
    const d = normalizeComment(commentObject || {});
    const text = commentObject ? d.text : commentProp || "";
    setIsDeleted(d.isDeleted);
    setIsEdited(d.isEdited);
    setEditedAt(d.editedAt);
    setCurrentText(text);
    if (d.isDeleted) {
      setShowDeleteConfirm(false);
      setIsEditing(false);
    }
  }, [commentProp, commentObject]);

  // Open the replies that contain the comment we were sent to (deep link / notification)
  useEffect(() => {
    if (highlightedCommentId && replies.length > 0 && hasMatchingCommentId(replies, highlightedCommentId)) {
      setShowReplies(true);
    }
  }, [highlightedCommentId, replies]);

  // The login prompt goes away on its own
  useEffect(() => {
    if (!loginPrompt) return undefined;
    const timer = setTimeout(() => setLoginPrompt(""), 7000);
    return () => clearTimeout(timer);
  }, [loginPrompt]);

  const realId = isRealCommentId(id);
  const isSelf =
    !!currentUser?.id && data.userId != null && String(data.userId) === String(currentUser.id);
  const resolvedModule = module || detectCommentModule(commentObject);

  const badgeTier =
    getBadgeTier(commentObject?.user) ||
    getBadgeTier(commentObject?.author) ||
    getBadgeTier(commentObject) ||
    (isSelf ? getBadgeTier(currentUser) : null);
  const isPremium =
    !badgeTier &&
    Boolean(
      commentObject?.is_premium ||
        commentObject?.premium ||
        isUserPremium(commentObject?.user) ||
        (isSelf && isUserPremium(currentUser))
    );

  const askToLogin = (message) => setLoginPrompt(message);

  const handleSaveEdit = async () => {
    const text = editText.trim();
    if (!text) {
      setErrorMsg(t("commentCannotBeEmpty"));
      return;
    }
    if (text === currentText) {
      setIsEditing(false);
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const res = await editCommentApi({ module: resolvedModule, commentId: id, comment: text, token });
      const savedEditedAt = res?.data?.edited_at || new Date().toISOString();
      setCurrentText(text);
      setIsEdited(true);
      setEditedAt(savedEditedAt);
      setIsEditing(false);
      Toast("success", t("commentUpdated"));
      onCommentUpdated?.({ id, comment: text, is_edited: true, edited_at: savedEditedAt });
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || t("tryAgain");
      setErrorMsg(message);
      Toast("error", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteCommentApi({ module: resolvedModule, commentId: id, token });
      // deleting a comment also deletes every reply under it (like YouTube)
      const deletedIds = res?.data?.deleted_ids?.length ? res.data.deleted_ids : [id];
      setShowDeleteConfirm(false);
      setIsRemoved(true);
      Toast("success", t(deletedIds.length > 1 ? "commentDeletedWithReplies" : "commentDeleted"));
      onCommentDeleted?.({ id, deleted_ids: deletedIds, is_deleted: true, soft: false });
    } catch (err) {
      // `id` lives outside the try block on purpose: the catch below needs it.
      const message = err?.response?.data?.message || err?.message || t("tryAgain");
      setShowDeleteConfirm(false);
      const lower = String(message).toLowerCase();
      if (lower.includes("already deleted")) {
        setIsDeleted(true);
        onCommentDeleted?.({ id, deleted_ids: [id], is_deleted: true, soft: true });
      } else if (lower.includes("not found")) {
        setIsRemoved(true);
        onCommentDeleted?.({ id, deleted_ids: [id], is_deleted: true, soft: false });
      } else {
        Toast("error", message);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  if (isRemoved) return null;

  const isHighlighted = Boolean(highlightedCommentId && String(id) === String(highlightedCommentId));
  const timeValue = time && moment.utc(time).isValid() ? moment.utc(time).local() : null;
  const editedTitle = editedAt && moment.utc(editedAt).isValid()
    ? `${t("editedOn")} ${moment.utc(editedAt).local().format("LLL")}`
    : t("commentEditedLabel");
  const showActions = !isDeleted && !isEditing && !optimistic;
  const handleProfile = onProfileClick && commentObject ? () => onProfileClick(commentObject) : undefined;

  return (
    <Wrapper
      id={id != null ? `comment-${id}` : undefined}
      aria-busy={optimistic || undefined}
      className={`flex items-start gap-3 py-2.5 px-0 rounded-xl scroll-mt-24 transition-colors duration-500 ${
        optimistic ? "opacity-70" : ""
      } ${isHighlighted ? "ring-2 ring-blue-500 bg-blue-50/80 dark:bg-blue-900/40 px-3" : highlightColor}`}
    >
      <div
        className={`flex-shrink-0 ${handleProfile ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}`}
        onClick={handleProfile}
      >
        <Avatar src={avatar} alt={username} size={36} badgeTier={badgeTier} isPremium={isPremium} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2">
          <div
            className={`text-sm font-semibold text-dark_bg_6 dark:text-white flex items-center gap-1 ${handleProfile ? "cursor-pointer hover:underline" : ""}`}
            onClick={handleProfile}
          >
            <span>{username}</span>
            {badgeTier && <BadgeIcon tier={badgeTier} />}
            {!badgeTier && isPremium && <FaCrown aria-label={t("premiumUser")} className="text-yellow-500 w-3 h-3 flex-shrink-0" />}
          </div>
          {timeValue && (
            <div className="text-xs text-gray-600 dark:text-gray-400 flex items-center">
              <time dateTime={timeValue.toISOString()} title={timeValue.format("LLL")}>
                {timeValue.fromNow()}
              </time>
              {isEdited && !isDeleted && (
                <span
                  className="text-[11px] italic ml-1.5 text-gray-600 dark:text-gray-400"
                  title={editedTitle}
                  aria-label={editedTitle}
                >
                  ({t("commentEditedLabel")})
                </span>
              )}
            </div>
          )}
          {optimistic && <span className="text-[11px] text-gray-600 dark:text-gray-400">{t("saving")}</span>}
        </div>

        {/* Text, placeholder or inline editor */}
        {isEditing ? (
          <div className="mt-2 w-full">
            <div className="flex items-center justify-between text-xs text-primary font-medium bg-primary/10 px-2.5 py-1 rounded-md w-fit mb-1.5">
              <span>{t("editingComment")}</span>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setErrorMsg("");
                  setEditText(currentText);
                }}
                disabled={isSubmitting}
                aria-label={t("cancelEditing")}
                title={t("cancelEditing")}
                className="inline-flex items-center justify-center min-h-11 min-w-11 -my-3 hover:text-red-600 cursor-pointer font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <EmojiInput
              placeholder={t("updateYourComment")}
              ariaLabel={t("editingComment")}
              sendLabel={isSubmitting ? t("saving") : t("save")}
              disabled={isSubmitting}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onSubmit={handleSaveEdit}
              onEmojiSelect={(em) => setEditText((c) => (c || "") + em)}
              isActive={editText?.trim()?.length > 0}
              className="w-full"
            />
            {isSubmitting && <p className="text-xs text-gray-600 dark:text-gray-400 mt-1" role="status">{t("saving")}</p>}
            {errorMsg && <p className="text-xs text-red-700 dark:text-red-400 mt-1" role="alert">{errorMsg}</p>}
          </div>
        ) : (
          <div
            className={`text-sm break-words whitespace-pre-line mt-1 ${
              isDeleted ? "italic text-gray-600 dark:text-gray-400" : "text-gray-800 dark:text-gray-200"
            }`}
          >
            {isDeleted ? t("commentWasDeleted") : <CommentText text={currentText} />}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex flex-wrap items-center gap-x-1 mt-0.5 -ml-2">
            <CommentLikeButton
              module={resolvedModule}
              commentId={id}
              initialCount={data.likeCount}
              initialLiked={data.isLiked}
              token={token}
              onRequireLogin={() => askToLogin(t("loginToLikeComments"))}
            />

            {onReply && !isNested && (
              <button
                type="button"
                disabled={!realId}
                aria-label={t("replyToComment")}
                onClick={() => (token ? onReply({ id, username }) : askToLogin(t("loginToReply")))}
                className={ACTION_NEUTRAL}
              >
                {t("reply")}
              </button>
            )}

            {isSelf && (
              <button
                type="button"
                disabled={!realId}
                onClick={() => {
                  setIsEditing(true);
                  setEditText(currentText);
                  setShowDeleteConfirm(false);
                  setErrorMsg("");
                }}
                className={ACTION_EDIT}
              >
                {t("edit")}
              </button>
            )}

            {isSelf && (
              <button
                type="button"
                disabled={!realId}
                onClick={() => {
                  setShowDeleteConfirm(true);
                  setErrorMsg("");
                }}
                className={ACTION_DANGER}
              >
                {t("delete")}
              </button>
            )}

            {!isSelf && (
              <button
                type="button"
                disabled={!realId || reported}
                onClick={() => (token ? setShowReportModal(true) : askToLogin(t("loginToReport")))}
                title={t("reportThisComment")}
                aria-label={t("reportThisComment")}
                className={ACTION_NEUTRAL}
              >
                <FaFlag aria-hidden="true" className="text-[10px]" />
                <span>{reported ? `${t("report")} ✓` : t("report")}</span>
              </button>
            )}

            {replies.length > 0 && (
              <button
                type="button"
                aria-expanded={showReplies}
                onClick={() => setShowReplies((prev) => !prev)}
                className={ACTION_NEUTRAL}
              >
                <span className="w-3 border-b border-gray-500 dark:border-gray-400 inline-block" aria-hidden="true" />
                {`${showReplies ? t("hide") : t("view")} ${replies.length} ${replies.length === 1 ? t("replyOne") : t("replyMany")}`}
              </button>
            )}
          </div>
        )}

        {/* A deleted comment can still have replies underneath */}
        {isDeleted && replies.length > 0 && (
          <button
            type="button"
            aria-expanded={showReplies}
            onClick={() => setShowReplies((prev) => !prev)}
            className={`${ACTION_NEUTRAL} -ml-2`}
          >
            <span className="w-3 border-b border-gray-500 dark:border-gray-400 inline-block" aria-hidden="true" />
            {`${showReplies ? t("hide") : t("view")} ${replies.length} ${replies.length === 1 ? t("replyOne") : t("replyMany")}`}
          </button>
        )}

        {/* Guest prompt */}
        {loginPrompt && (
          <div
            role="status"
            className="mt-1 inline-flex items-center gap-2 rounded-md bg-gray-100 dark:bg-dark_bg_3 px-3 py-2 text-xs text-gray-800 dark:text-gray-200"
          >
            <span>{loginPrompt}</span>
            <Link
              to="/login"
              className="inline-flex items-center min-h-8 px-2 rounded font-semibold text-blue-700 dark:text-blue-300 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {t("logIn")}
            </Link>
          </div>
        )}

        {/* Delete confirmation */}
        {showDeleteConfirm && (
          <Modal
            isOpen={showDeleteConfirm}
            onClose={() => !isDeleting && setShowDeleteConfirm(false)}
            title={t("deleteCommentTitle")}
            size="xs"
          >
            <div className="py-2 text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center mx-auto mb-3 text-lg">
                <FaTrash aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">{t("deleteCommentQuestion")}</h3>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-1.5 leading-relaxed">{t("deleteCommentNote")}</p>
              <div className="flex items-center justify-end gap-2.5 mt-5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="min-h-11 px-4 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark_bg_2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
                >
                  {t("cancel")}
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="min-h-11 px-4 text-sm font-medium rounded-lg bg-red-700 hover:bg-red-800 text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-60"
                >
                  {isDeleting ? t("deleting") : t("delete")}
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* Report */}
        {showReportModal && (
          <ReportCommentModal
            isOpen={showReportModal}
            onClose={() => setShowReportModal(false)}
            onSuccess={() => setReported(true)}
            commentId={id}
            reportedUserName={username}
            commentText={currentText}
            module={resolvedModule}
          />
        )}

        {/* Replies */}
        {replies.length > 0 && showReplies && (
          <div className="mt-2">
            <CommentList
              comments={replies}
              isNested={true}
              onReply={null}
              module={module}
              onCommentUpdated={onCommentUpdated}
              onCommentDeleted={onCommentDeleted}
              onProfileClick={onProfileClick}
              highlightedCommentId={highlightedCommentId}
            />
          </div>
        )}
      </div>
    </Wrapper>
  );
};

export default React.memo(CommentItem);
