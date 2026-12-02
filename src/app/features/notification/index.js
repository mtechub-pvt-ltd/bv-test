import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

export const getAllNotificationsByUser = createAsyncThunk(
    "notification/getAllNotificationsByUser",
    async ({ userId, token }, { rejectWithValue }) => {
        try {
            const { data } = await client.get(`/notification/getAllNotificationsByUser/${userId}`, {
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

export const createNotification = createAsyncThunk(
    "notification/createNotification",
    async ({ payload }) => {
        // Backend-only notification flow:
        // keep this thunk as a no-op for compatibility so existing dispatch
        // calls don't hit the API and don't break the UI.
        return {
            statusCode: 200,
            message: "Frontend notification create disabled; backend handles notifications.",
            data: payload || null,
        };
    }
);

export const readNotification = createAsyncThunk(
    "notification/readNotification",
    async ({ token, notification_id }, { rejectWithValue }) => {
        try {
            const { data } = await client.put(
                `/notification/readNotification`,
                { notification_id },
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

export const getUnreadNotifications = createAsyncThunk(
    "notification/getUnreadNotifications",
    async ({ userId, token, page = 1, limit = 10 }, { rejectWithValue }) => {
        try {
            const { data } = await client.get(`/notification/unread`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                params: { user_id: userId, page, limit },
            });

            return data;
        } catch (error) {
            return rejectWithValue(error?.response?.data || error);
        }
    }
);

export const markAllAsRead = createAsyncThunk(
    "notification/markAllAsRead",
    async ({ userId, token }, { rejectWithValue }) => {
        try {
            const { data } = await client.put(
                `/notification/markAllAsRead`,
                { user_id: userId },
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

const notificationSlice = createSlice({
    name: "notification",

    initialState: {
        isLoading: false,
        notifications: [],
        unreadNotifications: [],
        totalNotifications: 0,
        totalUnreadNotifications: 0,
        error: null,
    },

    reducers: {},

    extraReducers: (builder) => {
        builder
            .addCase(getAllNotificationsByUser.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getAllNotificationsByUser.fulfilled, (state, action) => {
                state.isLoading = false;
                state.notifications = action?.payload?.AllNotifications || [];
                state.totalNotifications = action?.payload?.totalNotifications || 0;
            })
            .addCase(getAllNotificationsByUser.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action?.payload;
            })
            .addCase(getUnreadNotifications.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getUnreadNotifications.fulfilled, (state, action) => {
                state.isLoading = false;
                state.unreadNotifications = action?.payload?.AllNotifications || [];
                state.totalUnreadNotifications = action?.payload?.totalNotifications || 0;
            })
            .addCase(getUnreadNotifications.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action?.payload;
            })
            .addCase(readNotification.fulfilled, (state, action) => {
                const readId = action?.payload?.readNotification?.notification_id;
                if (!readId) return;
                state.notifications = state.notifications.map((item) =>
                    item.notification_id === readId ? { ...item, is_read: true } : item
                );
                state.unreadNotifications = state.unreadNotifications.filter(
                    (item) => item.notification_id !== readId
                );
                state.totalUnreadNotifications = Math.max(0, state.totalUnreadNotifications - 1);
                state.totalNotifications = Math.max(0, state.totalNotifications - 1);
            })
            .addCase(markAllAsRead.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(markAllAsRead.fulfilled, (state, action) => {
                state.isLoading = false;
                state.notifications = state.notifications.map((item) => ({ ...item, is_read: true }));
                state.unreadNotifications = [];
                state.totalUnreadNotifications = 0;
            })
            .addCase(markAllAsRead.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action?.payload;
            });
    },
});

export default notificationSlice.reducer;
