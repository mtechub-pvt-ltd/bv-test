import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { client } from "../../../configs/client.js";

/** Normalize `/top/getAllTopItem` payload into a flat list of top items. */
export const normalizeMondoTopItemsList = (data) => {
  const raw =
    data?.AllItems ??
    data?.allItems ??
    data?.topitem ??
    data?.topItem ??
    data?.data?.AllItems ??
    data?.data?.allItems ??
    (Array.isArray(data?.data) ? data.data : null) ??
    (Array.isArray(data) ? data : null);

  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
};

const getMondoItemCategoryId = (item) => {
  const post = item?.original_post || item;
  return (
    post?.item_category ??
    post?.main_category_id ??
    post?.category_id ??
    item?.item_category ??
    item?.main_category_id ??
    item?.category_id ??
    null
  );
};

/** Pick the top Mondo item for a main category (never fall back to another category's top). */
export const pickMondoTopItemForCategory = (items, categoryId) => {
  const list = Array.isArray(items) ? items : normalizeMondoTopItemsList(items);
  if (!list.length || categoryId == null) return null;

  const categoryKey = String(categoryId);
  const match = list.find((item) => {
    const catId = getMondoItemCategoryId(item);
    return catId != null && String(catId) === categoryKey;
  });

  return match || null;
};

export const getMondoMarketCategories = createAsyncThunk(
  "/itemCategory/getAllItemCategories",
  async ({ token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/itemCategory/getAllItemCategories`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page: 1,
          limit: 1000,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getMondoMarketSubCategories = createAsyncThunk(
  "/itemSubCategory/get-all",
  async ({ token, categoryId, include_items = 0, filters = {} } = {}, { rejectWithValue }) => {
    try {
      // Build params supporting both older `categoryId` arg and new flexible `filters` object
      const params = {
        limit: 100,
        ...filters,
      };

      // keep backward compat: if categoryId provided, set main_category_id
      if (categoryId) params.main_category_id = categoryId;

      if (include_items) {
        params.include_items = 1;
        params.item_limit = params.item_limit || 100;
      }

      const { data } = await client.get(`/itemSubCategory/get-all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params,
      });


      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getVideoSubCategoryByCategory = createAsyncThunk(
  "video/sub_category/getAllByCategory",
  async ({ token, id, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(
        `/video/sub_category/getAllByCategory?category_id=${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getMondoByCategory = createAsyncThunk(
  "item/getAllItemByCategory",
  async ({ token, id, region, userId, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/item/getAllItemByCategory/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page,
          limit,
          region: region,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getMondoByUser = createAsyncThunk(
  "item/getAllItemByUser",
  async ({ token, id, region, userId }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/item/getAllItemByUser/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page: 1,
          limit: 1000,
          region: region,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const bookMarkItem = createAsyncThunk(
  "item/saveItem",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/saveItem`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const likeUnlikeMondoMarketItem = createAsyncThunk(
  "item/toggleLikeItem",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const body = {
        item_id: payload?.item_id || payload?.mondon_market_id,
        user_id: payload?.user_id,
      };
      const { data } = await client.post(`/mondonMarket/likeUnlike`, body, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getMondoMarketLikes = createAsyncThunk(
  "/mondonMarket/likes",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/mondonMarket/likes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getMondoMarketComments = createAsyncThunk(
  "/mondonMarket/getComments",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const id = payload?.item_id || payload?.mondon_market_id;
      const { data } = await client.get(`/mondonMarket/comments/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Map backend response to UI-friendly shape recursively to preserve replies
      // keep every field the API sends (is_deleted, is_edited, like_count, module ...) and add the aliases the UI reads
      const mapComment = (c) => ({
        ...c,
        id: c.commentId || c.id || c.comment_id,
        commentId: c.commentId || c.id || c.comment_id,
        comment_id: c.commentId || c.id || c.comment_id,
        comment: c.comment || c.text,
        text: c.comment || c.text,
        user_id: c.userId || c.user_id,
        userId: c.userId || c.user_id,
        username: c.username || c.userName || c.user_name || "User",
        user_name: c.username || c.userName || c.user_name || "User",
        user_image: c.userImage || c.user_image || c.avatar,
        userImage: c.userImage || c.user_image || c.avatar,
        avatar: c.userImage || c.user_image || c.avatar,
        time: c.commentcreatedat || c.commentCreatedAt || c.createdAt || c.created_at || c.date,
        commentcreatedat: c.commentcreatedat || c.commentCreatedAt || c.createdAt || c.created_at || c.date,
        parent_comment_id: c.parentCommentId || c.parent_comment_id || null,
        parentCommentId: c.parentCommentId || c.parent_comment_id || null,
        replies: Array.isArray(c.replies) ? c.replies.map(mapComment) : [],
      });

      const rawComments = data?.AllComments || data?.AllComents || data?.comments || [];
      const comments = rawComments.map(mapComment);

      return { statusCode: data?.statusCode, totalComments: data?.totalComments || comments.length, comments, AllComments: comments };
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const removeBookMarkItem = createAsyncThunk(
  "item/unSaveItem",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/unSaveItem`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const sendOffer = createAsyncThunk(
  "item/sendOffer",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/sendOffer`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const searchMondoItem = createAsyncThunk(
  "item/searchItems",
  async ({ token, searchQuery, userId }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/item/searchItems`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          name: searchQuery,
          query: searchQuery,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const updateMondoMarketItem = createAsyncThunk(
  "item/updateItem",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.put(`/item/updateItem`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const addMondoMarketItem = createAsyncThunk(
  "item/sellItem",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/sellItem`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const toggleAlert = createAsyncThunk(
  "item/toggleAlert",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/toggleAlert`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const checkAlert = createAsyncThunk(
  "item/checkAlert",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/item/checkAlert`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const addComment = createAsyncThunk(
  "mondonMarket/addComment",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const body = {
        item_id: payload?.item_id || payload?.mondon_market_id,
        mondon_market_id: payload?.item_id || payload?.mondon_market_id,
        user_id: payload?.user_id,
        comment: payload?.comment,
        parent_comment_id: payload?.parent_comment_id || payload?.parentCommentId || null,
      };

      const { data } = await client.post(`/mondonMarket/comment`, body, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Try to map returned comment (if available) to the UI shape
      let comment = null;
      if (data?.data && (data.data.commentId || data.data.commentid || data.data.id)) {
        // the API returns the saved comment in `data`
        const c = data.data;
        comment = {
          comment_id: c.commentId || c.commentid || c.id,
          text: c.comment || c.text,
          user_id: c.userId || c.userid || payload?.user_id,
          user_name: c.username || payload?.username || "",
          user_image: c.userImage || c.userimage || c.user_image || "",
        };
      } else if (data?.comment) {
        const c = data.comment;
        comment = {
          comment_id: c.commentId || c.id,
          text: c.comment || c.text,
          user_id: c.userId || payload?.user_id,
          user_name: c.username || c.userName || payload?.username,
          user_image: c.userImage || c.user_image || "",
        };
      } else if (data?.AllComments && data.AllComments.length) {
        const c = data.AllComments[data.AllComments.length - 1];
        comment = {
          comment_id: c.commentId || c.id,
          text: c.comment,
          user_id: c.userId,
          user_name: c.username,
          user_image: c.userImage,
        };
      } else {
        // Fallback: the server did not echo the comment back. There is NO real id yet, so
        // callers must not edit/delete this entry until the list is refetched.
        comment = {
          comment_id: null,
          text: payload?.comment,
          user_id: payload?.user_id,
          user_name: payload?.username || "",
          user_image: "",
        };
      }

      return { statusCode: data?.statusCode ?? 201, message: data?.message, comment };
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

const mondoMarketSlice = createSlice({
  name: "mondomarket",

  initialState: {
    isLoading: false,
    isFetching: true,
    isMondoFetching: true,
    isSearching: false,
    error: null,
    categories: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(getMondoMarketCategories.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getMondoMarketCategories.fulfilled, (state, action) => {
        state.isFetching = false;
        state.categories = action?.payload;
      })
      .addCase(getMondoMarketCategories.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action?.payload;
      })
      .addCase(getMondoByCategory.pending, (state) => {
        state.isMondoFetching = true;
      })
      .addCase(getMondoByCategory.fulfilled, (state, action) => {
        state.isMondoFetching = false;
      })
      .addCase(getMondoByCategory.rejected, (state, action) => {
        state.isMondoFetching = false;
        state.error = action?.payload;
      })
      .addCase(sendOffer.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(sendOffer.fulfilled, (state, action) => {
        state.isLoading = false;
      })
      .addCase(sendOffer.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      })
      .addCase(searchMondoItem.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchMondoItem.fulfilled, (state, action) => {
        state.isSearching = false;
      })
      .addCase(searchMondoItem.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action?.payload;
      })
      .addCase(toggleAlert.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(toggleAlert.fulfilled, (state, action) => {
        state.isLoading = false;
      }).addCase(toggleAlert.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      })
      .addCase(addComment.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addComment.fulfilled, (state, action) => {
        state.isLoading = false;
      })
      .addCase(addComment.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      })
      .addCase(likeUnlikeMondoMarketItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(likeUnlikeMondoMarketItem.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(likeUnlikeMondoMarketItem.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      });
  },
});

export const getComments = getMondoMarketComments;

export default mondoMarketSlice.reducer;
