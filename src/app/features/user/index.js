import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { client } from "../../../configs/client.js";

export const getUserProfileData = createAsyncThunk(
  "user/getUser",
  async ({ userId, token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/user/getUser/${userId}`, {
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

export const updateUserProfile = createAsyncThunk(
  "user/updateProfile",
  async ({ payload, token }, { rejectWithValue }) => {
    try {
      const { data } = await client.post("/user/updateUserProfile", payload, {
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

export const likeUserProfile = createAsyncThunk(
  "user/likeProfile",
  async ({ payload, token }, { rejectWithValue }) => {
    try {
      const { data } = await client.post("/user/likeUserProfile", payload, {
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

export const getProfileLikesCount = createAsyncThunk(
  "user/getLikesCount",
  async ({ userId, token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/user/getProfileLikesCount/${userId}`, {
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

export const getProfileLikes = createAsyncThunk(
  "user/getLikesList",
  async ({ userId, token }, { rejectWithValue }) => {
    try {
      const { data } = await client.get(`/user/getProfileLikes/${userId}`, {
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

const userSlice = createSlice({
  name: "user",

  initialState: {
    isLoading: false,
    isFetching: false,
    error: null,
    user: null,
    showPremiumModal: false,
    showBadgeModal: false,
  },

  reducers: {
    setPremiumModal: (state, action) => {
      state.showPremiumModal = action.payload;
    },
    setBadgeModal: (state, action) => {
      state.showBadgeModal = action.payload;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(getUserProfileData.pending, (state) => {
        state.isFetching = true;
      })
      .addCase(getUserProfileData.fulfilled, (state, action) => {
        state.isFetching = false;
        state.user = action?.payload?.user;
      })
      .addCase(getUserProfileData.rejected, (state, action) => {
        state.isFetching = false;
        state.error = action?.payload;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        const next = action?.payload?.newUser || action?.payload?.user;
        if (next) {
          state.user = { ...(state.user || {}), ...next };
        }
      });
  },
});

export const { setPremiumModal, setBadgeModal } = userSlice.actions;

export default userSlice.reducer;
