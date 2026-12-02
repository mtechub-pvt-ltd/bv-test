import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { client } from "../../../configs/client.js";

export const createCheckoutSession = createAsyncThunk(
    "payments/createCheckoutSession",
    async ({ token, payload }, { rejectWithValue }) => {
        try {
            const { data } = await client.post(`/payments/create-checkout-session`, payload, {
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

export const verifyPayment = createAsyncThunk(
    "payments/verifyPayment",
    async ({ token, payload }, { rejectWithValue }) => {
        try {
            const { data } = await client.post(`/payments/verify-checkout-session`, payload, {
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

const paymentsSlice = createSlice({
    name: "payments",
    initialState: {
        isLoading: false,
        session: null,
        error: null,
    },
    reducers: {
        resetPaymentState: (state) => {
            state.isLoading = false;
            state.session = null;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(createCheckoutSession.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(createCheckoutSession.fulfilled, (state, action) => {
                state.isLoading = false;
                state.session = action.payload.result;
            })
            .addCase(createCheckoutSession.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(verifyPayment.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(verifyPayment.fulfilled, (state, action) => {
                state.isLoading = false;
            })
            .addCase(verifyPayment.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    },
});

export const { resetPaymentState } = paymentsSlice.actions;
export default paymentsSlice.reducer;
