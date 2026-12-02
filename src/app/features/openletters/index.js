import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { client } from "../../../configs/client.js";

export const getLetterCategories = createAsyncThunk(
  "discCategory/getAllDiscCategories",
  async ({ token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/discCategory/getAllDiscCategories`, {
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

export const getLetterSubByCategory = createAsyncThunk(
  "discSubCategory/get-all",
  async ({ token, id, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(
        `discSubCategory/get-all?category_id=${id}`,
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

export const getLetterByCategory = createAsyncThunk(
  "letter/getAllLetterByCategory",
  async ({ token, id, userId, page = 1, limit = 100}, { rejectWithValue }) => {
    try {
      const { data } = await client.get(
        `/letter/getAllLetterByCategory/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            page,
            limit,
            ...(userId ? { user_id: userId } : {}),
          },
        }
      );

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getLetterByUser = createAsyncThunk(
  "letter/getAllLetterByUser",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/getAllLetterByUser/${id}`, {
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

export const addLetter = createAsyncThunk(
  "letter/createLetter",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/letter/createLetter`, payload, {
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

export const searchLetters = createAsyncThunk(
  "letter/searchLetters",
  async ({ token, searchQuery, userId }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/searchLetters`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          name: searchQuery,
          ...(userId ? { user_id: userId } : {}),
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const addSignature = createAsyncThunk(
  "signature/createSignature",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(
        `/signature/createSignature`,
        payload,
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

export const getOpenLettersLikes = createAsyncThunk(
  "letter/getAllLikesByLetter",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/getAllLikesByLetter/${id}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const getOpenLettersComments = createAsyncThunk(
  "letter/getAllCommentsByLetter",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/getAllCommentsByLetter/${id}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

export const addCommentOnOpenLetters = createAsyncThunk(
  "letter/sendComment",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/letter/sendComment`, payload, {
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

export const likeUnlikeLetter = createAsyncThunk(
  "letter/likeUnlikeLetter",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/letter/likeUnlikeLetter`, payload, {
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

export const reportLetter = createAsyncThunk(
  "letter/reportLetter",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post(`/letter/reportLetter`, payload, {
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

export const getSpecificLetter = createAsyncThunk(
  "letter/getSpecificLetter",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/getSpecificLetter/${id}`, {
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

export const getAllLetters = createAsyncThunk(
  "letter/getAllLetter",
  async ({ token, page = 1, limit = 10 }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/letter/getAllLetter`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: { page, limit },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

const openLetterSlice = createSlice({
  name: "openletter",

  initialState: {
    isLoading: false,
    isFetching: true,
    isLetterFetching: true,
    isSearching: false,
    error: null,
    categories: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(getLetterCategories.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getLetterCategories.fulfilled, (state, action) => {
        state.isFetching = false;
        state.categories = action?.payload;
      })
      .addCase(getLetterCategories.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action?.payload;
      })
      .addCase(getLetterByCategory.pending, (state) => {
        state.isLetterFetching = true;
      })
      .addCase(getLetterByCategory.fulfilled, (state, action) => {
        state.isLetterFetching = false;
      })
      .addCase(getLetterByCategory.rejected, (state, action) => {
        state.isLetterFetching = false;
        state.error = action?.payload;
      })

      .addCase(searchLetters.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchLetters.fulfilled, (state, action) => {
        state.isSearching = false;
      })
      .addCase(searchLetters.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action?.payload;
      });
  },
});

export default openLetterSlice.reducer;
