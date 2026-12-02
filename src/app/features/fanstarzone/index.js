import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { client } from "../../../configs/client.js";

export const getFanStarCategories = createAsyncThunk(
  "/fanStar/category/getAll",
  async ({ token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/fanStar/category/getAll`, {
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

export const getFanStarSubCategoriesByCategory = createAsyncThunk(
  "fanStar/sub_category/getAllByCategory",
  async ({ token, id, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(
        `/fanstar/sub_category/getAllByCategory?category_id=${id}`,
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

export const getFanStarByCategory = createAsyncThunk(
  "fanStar/getByCategory",
  async ({ token, id, userId, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/fanStar/getByCategory/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page,
          limit,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getFanStarByUser = createAsyncThunk(
  "fanStar/getByUserId",
  async ({ token, id, userId }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/fanStar/getByUserId/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page: 1,
          limit: 1000,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const addFanStar = createAsyncThunk(
  "/fanstar/create",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/fanstar/create`, payload, {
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

export const updateFanStar = createAsyncThunk(
  "/fanstar/update",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.put(`/fanstar/update`, payload, {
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

export const getFanStarLikes = createAsyncThunk(
  "/fanstar/all-likes",
  async ({ token, id, type }, { rejectWithValue }) => {
    try {
      const params = {};
      if (type) params.type = type;

      const { data } = await client.get(`/fanstar/all-likes/${id}`, {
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

export const likeUnlikeFanStar = createAsyncThunk(
  "/fanstar/toggleLikeVideo",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/fanstar/toggleLikeVideo`, payload, {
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

export const getFanStarComments = createAsyncThunk(
  "/fanstar/getComments",
  async ({ token, id, type }, { rejectWithValue }) => {
    try {
      const params = {
        page: 1,
        limit: 100000,
      };
      if (type) params.type = type;

      const { data } = await client.get(`/fanstar/getComments/${id}`, {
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

export const addCommentOnFanStar = createAsyncThunk(
  "/fanstar/addComment",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/fanstar/addComment`, payload, {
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

export const searchFanStar = createAsyncThunk(
  "fanstar/searchByTitle?query",
  async ({ token, searchQuery, userId }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/fanStar/searchByTitle`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          query: searchQuery,
          page: 1,
          limit: 10000,
          user_id: userId || null,
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

const fanStarZoneSlice = createSlice({
  name: "fanStar",

  initialState: {
    isLoading: false,
    isFetching: true,
    isVideoFetching: true,
    isSearching: false,
    error: null,
    categories: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(getFanStarCategories.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getFanStarCategories.fulfilled, (state, action) => {
        state.isFetching = false;
        state.categories = action?.payload;
      })
      .addCase(getFanStarCategories.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action?.payload;
      })
      .addCase(getFanStarByCategory.pending, (state) => {
        state.isVideoFetching = true;
      })
      .addCase(getFanStarByCategory.fulfilled, (state, action) => {
        state.isVideoFetching = false;
      })
      .addCase(getFanStarByCategory.rejected, (state, action) => {
        state.isVideoFetching = false;
        state.error = action?.payload;
      })
      .addCase(likeUnlikeFanStar.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(likeUnlikeFanStar.fulfilled, (state, action) => {
        state.isLoading = false;
      })
      .addCase(likeUnlikeFanStar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      })
      .addCase(addCommentOnFanStar.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addCommentOnFanStar.fulfilled, (state, action) => {
        state.isLoading = false;
      })
      .addCase(addCommentOnFanStar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action?.payload;
      })
      .addCase(searchFanStar.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchFanStar.fulfilled, (state, action) => {
        state.isSearching = false;
      })
      .addCase(searchFanStar.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action?.payload;
      });
  },
});

export default fanStarZoneSlice.reducer;
