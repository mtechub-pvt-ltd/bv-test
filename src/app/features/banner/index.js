import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

export const getBannersByModule = createAsyncThunk(
    "banner/getByModule",
    async ({ token, module, id, tier }, { rejectWithValue }) => {
        try {
            if (!module) return rejectWithValue("Missing module name");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            const { data } = await client.get(`/banner/getByModule`, {
                headers,
                params: {
                    module,
                    id,
                    tier,
                    page: 1,
                    limit: 50,
                },
            });
            return data;
        } catch (error) {
            return rejectWithValue(error?.response?.data || error);
        }
    }
);

export const createBanner = createAsyncThunk(
    "banner/createBanner",
    async ({ token, payload }, { rejectWithValue }) => {
        try {
            const { data } = await client.post(`/banner/createBanner`, payload, {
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

const bannerSlice = createSlice({
    name: "banner",
    initialState: {
        isLoading: false,
        bannersByModule: {}, // Keyed by `${module}_${id}` or simply `${module}`
        error: null,
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getBannersByModule.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getBannersByModule.fulfilled, (state, action) => {
                state.isLoading = false;
                const { module, id, tier } = action.meta.arg;
                const tierKey = tier || action.payload?.tier || "default";
                const key = id ? `${module}_${tierKey}_${id}` : `${module}_${tierKey}`;
                state.bannersByModule[key] = action.payload?.banners || [];
            })
            .addCase(getBannersByModule.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(createBanner.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(createBanner.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(createBanner.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    },
});

export default bannerSlice.reducer;
