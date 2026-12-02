import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

export const toggleFollow = createAsyncThunk(
    "follower/toggle",
    async ({ token, payload }, { rejectWithValue }) => {
        try {
            const { data } = await client.post("/follower/toggle", payload, {
                headers: { Authorization: `Bearer ${token}` },
            });
            return data;
        } catch (error) {
            return rejectWithValue(error?.response?.data || error);
        }
    }
);

export const getFollowers = createAsyncThunk(
    "follower/getFollowers",
    async ({ userId, token, page = 1, limit = 10 }, { rejectWithValue }) => {
        try {
            const { data } = await client.get(`/follower/followers/${userId}?page=${page}&limit=${limit}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            return data;
        } catch (error) {
            return rejectWithValue(error?.response?.data || error);
        }
    }
);

const followerSlice = createSlice({
    name: "follower",
    initialState: {
        isLoading: false,
        error: null,
        followers: [],
        totalFollowers: 0,
        totalFollowing: 0,
        currentPage: 1,
        limit: 10,
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(toggleFollow.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(toggleFollow.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(toggleFollow.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(getFollowers.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getFollowers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.followers = action.payload.followers || [];
                state.following = action.payload.following || []; // capture following too
                state.totalFollowers = action.payload.totalFollowers || 0;
                state.totalFollowing = action.payload.totalFollowing || 0;
                state.currentPage = action.payload.page || 1;
                state.limit = action.payload.limit || 10;
            })
            .addCase(getFollowers.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    },
});

export default followerSlice.reducer;
