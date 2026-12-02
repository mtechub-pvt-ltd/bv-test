export const getItemAnyId = (item) => {
  if (!item || typeof item !== "object") return item || null;
  return (
    item?.id ||
    item?.news_id ||
    item?.video_id ||
    item?.tour_id ||
    item?.pic_tour_id ||
    item?.pic_tours_id ||
    item?.gebc_id ||
    item?.qafi_id ||
    item?.sports_id ||
    item?.sport_id ||
    item?.letter_id ||
    item?.post_id ||
    item?.item_id ||
    item?.mondo_market_id ||
    item?.top_id ||
    item?.original_post?.id ||
    item?.original_post?.news_id ||
    item?.original_post?.video_id ||
    item?.original_post?.tour_id ||
    item?.original_post?.gebc_id ||
    item?.original_post?.qafi_id ||
    item?.original_post?.sports_id ||
    item?.original_post?.letter_id ||
    item?.original_post?.item_id ||
    null
  );
};

export const handleProfileNavigation = (targetUser, item, location, navigate, extraState = null) => {
  const uId =
    (typeof targetUser === "string" || typeof targetUser === "number")
      ? targetUser
      : (typeof targetUser === "object" ? targetUser?.id || targetUser?.user_id || targetUser?.userId : null) ||
        item?.user_id || item?.userid || item?.created_by || item?.author_id || item?.id;

  const currentItemId = getItemAnyId(item);

  if (currentItemId) {
    try {
      sessionStorage.setItem("fs_return_item", String(currentItemId));
      sessionStorage.setItem("fs_return_path", location.pathname + location.search);
    } catch (err) {}
  }

  const navState = {
    fromFullscreen: true,
    fullscreenItemId: currentItemId,
    returnPath: location.pathname + location.search,
    ...(extraState || {}),
  };

  const currentSearch = location.search ? location.search + "&" : "?";
  const targetUrl = `/profile/${uId}${currentSearch}fromFs=1&fsItem=${currentItemId || ""}&retPath=${encodeURIComponent(location.pathname + location.search)}`;

  if (uId) {
    navigate(targetUrl, { state: navState });
  }
};
