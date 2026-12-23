//weekDaysOrdersApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { jwtBaseQuery } from "../../appcarcass/redux/api/jwtBaseQuery";
import {
    setAlertApiLoadError,
    setAlertApiMutationError,
} from "../../appcarcass/redux/slices/alertSlice";
import { buildErrorMessage } from "../../appcarcass/redux/types/errorTypes";
import type {
    IWeekDaysOrder,
    IWeekDaysOrderPrint,
    IWeekDaysOrderRequest,
} from "../types/weekDaysOrdersTypes";

const baseUrl = "/weekdaysorders";

//ჩატვირთვის შეცდომები ApiLoad-ში, ცვლილების შეცდომები ApiMutation-ში იწერება (AlertMessages აჩვენებს)
async function reportLoadError(
    dispatch: (action: unknown) => unknown,
    queryFulfilled: Promise<unknown>
) {
    try {
        await queryFulfilled;
    } catch (error) {
        dispatch(setAlertApiLoadError(buildErrorMessage(error)));
    }
}

async function reportMutationError(
    dispatch: (action: unknown) => unknown,
    queryFulfilled: Promise<unknown>
) {
    try {
        await queryFulfilled;
    } catch (error) {
        dispatch(setAlertApiMutationError(buildErrorMessage(error)));
    }
}

//კვირის დღეების ბრძანებები (AppMimosiGe#16). ყოველი ცვლილების შემდეგ სია და ბრძანება თავიდან იტვირთება: ახალი ბრძანება
//სხვის ჩაკეტვასაც ცვლის. წაშლა მხოლოდ სიას ტვირთავს: ღია გვერდის წაშლილი ბრძანება 404-ს დააბრუნებდა
export const weekDaysOrdersApi = createApi({
    reducerPath: "weekDaysOrdersApi",
    baseQuery: jwtBaseQuery,
    tagTypes: ["WeekDaysOrders", "WeekDaysOrder"],
    endpoints: (builder) => ({
        getWeekDaysOrders: builder.query<IWeekDaysOrder[], void>({
            query: () => ({ url: baseUrl }),
            providesTags: ["WeekDaysOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getWeekDaysOrder: builder.query<IWeekDaysOrder, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}` }),
            providesTags: ["WeekDaysOrder"],
            //დახურული ბრძანება ქეშში არ რჩება: ხელახლა გახსნისას ფორმა ქეშის ძველი მონაცემით არ უნდა შეივსოს
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getWeekDaysOrderPrint: builder.query<IWeekDaysOrderPrint, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}/print` }),
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        createWeekDaysOrder: builder.mutation<number, IWeekDaysOrderRequest>({
            query: (request) => ({ url: baseUrl, method: "POST", body: request }),
            invalidatesTags: ["WeekDaysOrders", "WeekDaysOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        updateWeekDaysOrder: builder.mutation<void, { orderId: number; request: IWeekDaysOrderRequest }>({
            query: ({ orderId, request }) => ({ url: `${baseUrl}/${orderId}`, method: "PUT", body: request }),
            invalidatesTags: ["WeekDaysOrders", "WeekDaysOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        deleteWeekDaysOrder: builder.mutation<void, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}`, method: "DELETE" }),
            invalidatesTags: ["WeekDaysOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
    }),
});

export const {
    useGetWeekDaysOrdersQuery,
    useGetWeekDaysOrderQuery,
    useGetWeekDaysOrderPrintQuery,
    useCreateWeekDaysOrderMutation,
    useUpdateWeekDaysOrderMutation,
    useDeleteWeekDaysOrderMutation,
} = weekDaysOrdersApi;
