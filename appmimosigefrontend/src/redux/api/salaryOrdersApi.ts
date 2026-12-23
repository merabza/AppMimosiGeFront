//salaryOrdersApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { jwtBaseQuery } from "../../appcarcass/redux/api/jwtBaseQuery";
import {
    setAlertApiLoadError,
    setAlertApiMutationError,
} from "../../appcarcass/redux/slices/alertSlice";
import { buildErrorMessage } from "../../appcarcass/redux/types/errorTypes";
import type {
    ISalaryOrder,
    ISalaryOrderFormLookups,
    ISalaryOrderPrint,
    ISalaryOrderRequest,
    ISalaryOrderRow,
} from "../types/salaryOrdersTypes";

const baseUrl = "/salaryorders";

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

//ხელფასის ბრძანებები (D223–D230). ყოველი ცვლილების შემდეგ სია, ცნობარები (დანიშვნების სია მოხსნისთვის) და
//ბრძანება თავიდან იტვირთება. წაშლა ბრძანებას არ ტვირთავს: ღია გვერდის წაშლილი ბრძანება 404-ს დააბრუნებდა
export const salaryOrdersApi = createApi({
    reducerPath: "salaryOrdersApi",
    baseQuery: jwtBaseQuery,
    tagTypes: ["SalaryOrders", "SalaryOrder"],
    endpoints: (builder) => ({
        getSalaryOrders: builder.query<ISalaryOrderRow[], void>({
            query: () => ({ url: baseUrl }),
            providesTags: ["SalaryOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getSalaryOrderFormLookups: builder.query<ISalaryOrderFormLookups, void>({
            query: () => ({ url: `${baseUrl}/formlookups` }),
            providesTags: ["SalaryOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getSalaryOrder: builder.query<ISalaryOrder, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}` }),
            providesTags: ["SalaryOrder"],
            //დახურული ბრძანება ქეშში არ რჩება: ხელახლა გახსნისას ფორმა ქეშის ძველი მონაცემით არ უნდა შეივსოს
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getSalaryOrderPrint: builder.query<ISalaryOrderPrint, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}/print` }),
            keepUnusedDataFor: 0,
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        createSalaryOrder: builder.mutation<number, ISalaryOrderRequest>({
            query: (request) => ({ url: baseUrl, method: "POST", body: request }),
            invalidatesTags: ["SalaryOrders", "SalaryOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        updateSalaryOrder: builder.mutation<void, { orderId: number; request: ISalaryOrderRequest }>({
            query: ({ orderId, request }) => ({ url: `${baseUrl}/${orderId}`, method: "PUT", body: request }),
            invalidatesTags: ["SalaryOrders", "SalaryOrder"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        deleteSalaryOrder: builder.mutation<void, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}`, method: "DELETE" }),
            invalidatesTags: ["SalaryOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
    }),
});

export const {
    useGetSalaryOrdersQuery,
    useGetSalaryOrderFormLookupsQuery,
    useGetSalaryOrderQuery,
    useGetSalaryOrderPrintQuery,
    useCreateSalaryOrderMutation,
    useUpdateSalaryOrderMutation,
    useDeleteSalaryOrderMutation,
} = salaryOrdersApi;
