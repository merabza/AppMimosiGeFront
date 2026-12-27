//salaryDayOrdersApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { jwtBaseQuery } from "../../appcarcass/redux/api/jwtBaseQuery";
import {
    setAlertApiLoadError,
    setAlertApiMutationError,
} from "../../appcarcass/redux/slices/alertSlice";
import { buildErrorMessage } from "../../appcarcass/redux/types/errorTypes";
import type {
    ISalaryDayOrder,
    ISalaryDayOrderPrint,
    ISalaryDayOrderRequest,
} from "../types/salaryDayOrdersTypes";

const baseUrl = "/salarydayorders";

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

//ხელფასის დარიცხვის რიცხვის ბრძანებები (AppMimosiGe#15). ყოველი ცვლილების შემდეგ სია და ბრძანება
//თავიდან იტვირთება. წაშლა ბრძანებას არ ტვირთავს: ღია გვერდის წაშლილი ბრძანება 404-ს დააბრუნებდა
export const salaryDayOrdersApi = createApi({
    reducerPath: "salaryDayOrdersApi",
    baseQuery: jwtBaseQuery,
    tagTypes: ["SalaryDayOrders", "SalaryDayOrder"],
    endpoints: (builder) => ({
        getSalaryDayOrders: builder.query<ISalaryDayOrder[], void>({
            query: () => ({ url: baseUrl }),
            providesTags: ["SalaryDayOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getSalaryDayOrder: builder.query<ISalaryDayOrder, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}` }),
            providesTags: ["SalaryDayOrder"],
            //დახურული ბრძანება ქეშში არ რჩება: ხელახლა გახსნისას ფორმა ქეშის ძველი მონაცემით არ უნდა შეივსოს
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getSalaryDayOrderPrint: builder.query<ISalaryDayOrderPrint, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}/print` }),
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        createSalaryDayOrder: builder.mutation<number, ISalaryDayOrderRequest>({
            query: (request) => ({ url: baseUrl, method: "POST", body: request }),
            invalidatesTags: ["SalaryDayOrders", "SalaryDayOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        updateSalaryDayOrder: builder.mutation<void, { orderId: number; request: ISalaryDayOrderRequest }>({
            query: ({ orderId, request }) => ({ url: `${baseUrl}/${orderId}`, method: "PUT", body: request }),
            invalidatesTags: ["SalaryDayOrders", "SalaryDayOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        deleteSalaryDayOrder: builder.mutation<void, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}`, method: "DELETE" }),
            invalidatesTags: ["SalaryDayOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
    }),
});

export const {
    useGetSalaryDayOrdersQuery,
    useGetSalaryDayOrderQuery,
    useGetSalaryDayOrderPrintQuery,
    useCreateSalaryDayOrderMutation,
    useUpdateSalaryDayOrderMutation,
    useDeleteSalaryDayOrderMutation,
} = salaryDayOrdersApi;
