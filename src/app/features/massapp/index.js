import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

// Categories
export const getAllAppCategories = createAsyncThunk(
  "massApp/getAllAppCategories",
  async ({ token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get("/app/getAllAppCategories", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

// Apps by Category
export const getAllAppsBycategory = createAsyncThunk(
  "massApp/getAllAppsBycategory",
  async ({ token, id, params }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/massApp/getAllAppsBycategory/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page: 1,
          limit: 1000,
          ...params,
        },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

// Search Apps
export const searchApps = createAsyncThunk(
  "massApp/searchApps",
  async ({ token, searchWord }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/massApp/searchApps?searchWord=${searchWord}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

// Create Mass App
export const createMassApp = createAsyncThunk(
  "massApp/createMassApp",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post("/massApp/createMassApp", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

// Drag App (Update Type)
export const dragApp = createAsyncThunk(
  "massApp/dragApp",
  async ({ token, payload }, { rejectWithValue }) => {
    try {
      const { data } = await client.post("/massApp/dragApp", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

// Remove App
export const removeMassApp = createAsyncThunk(
  "massApp/removeMassApp",
  async ({ token, id }, { rejectWithValue }) => {
    try {
      const { data } = await client.delete(`/massApp/removeMassApp/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data || error);
    }
  }
);

const massAppSlice = createSlice({
  name: "massapp",
  initialState: {
    isLoading: false,
    isFetching: true,
    isSearching: false,
    categories: null,
    apps: [],
    error: null,
  },
  reducers: {
    clearApps: (state) => {
      state.apps = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Categories
      .addCase(getAllAppCategories.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getAllAppCategories.fulfilled, (state, action) => {
        state.isFetching = false;
        state.categories = action.payload;
      })
      .addCase(getAllAppCategories.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action.payload;
      })
      // Apps
      .addCase(getAllAppsBycategory.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getAllAppsBycategory.fulfilled, (state, action) => {
        state.isFetching = false;
        state.apps = action.payload?.AllMassApps || [];
      })
      .addCase(getAllAppsBycategory.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action.payload;
      })
      // Search
      .addCase(searchApps.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchApps.fulfilled, (state, action) => {
        state.isSearching = false;
        state.apps = action.payload?.Apps || [];
      })
      .addCase(searchApps.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action.payload;
      });
  },
});

export const { clearApps } = massAppSlice.actions;
export default massAppSlice.reducer;
