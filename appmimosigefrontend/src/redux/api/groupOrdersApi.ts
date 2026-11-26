//groupOrdersApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { jwtBaseQuery } from "../../appcarcass/redux/api/jwtBaseQuery";
import {
    setAlertApiLoadError,
    setAlertApiMutationError,
} from "../../appcarcass/redux/slices/alertSlice";
import { buildErrorMessage } from "../../appcarcass/redux/types/errorTypes";
import type { IFilterSortRequest } from "../../appcarcass/grid/GridViewTypes";
import { encodeFilterSortRequest } from "../../studentContracts/filterSortRequestEncoding";
import { fileResponseHandler } from "../../salary/downloadFile";
import type {
    IGroupOrder,
    IGroupOrderFormLookups,
    IGroupOrderFormLookupsArgs,
    IGroupOrderPrint,
    IGroupOrderRequest,
    IGroupOrdersMode,
    IGroupOrdersRowsData,
    ISwitchToGroupEditing,
    ISwitchToGroupOrders,
} from "../types/groupOrdersTypes";

//ჯგუფების ბრძანებები (GROUP_ORDERS.md): endpoint-ები მენიუს პუნქტ "ბრძანებების" უფლებას ამოწმებს (D184)
const baseUrl = "/grouporders";
//რეჟიმის ვიზარდები (D194, D195): მენიუს პუნქტი "ბრძანებების რეჟიმი", მხოლოდ ადმინისტრატორისთვის
const modeUrl = `${baseUrl}/mode`;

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

//ცნობარების query string: მხოლოდ მითითებული პარამეტრები, მათი რიგით
export function formLookupsQuery(args: IGroupOrderFormLookupsArgs): string {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(args))
        if (value !== undefined) params.append(name, String(value));
    const query = params.toString();
    return query === "" ? "" : `?${query}`;
}

export const groupOrdersApi = createApi({
    reducerPath: "groupOrdersApi",
    baseQuery: jwtBaseQuery,
    tagTypes: ["GroupOrders", "GroupOrder", "GroupOrdersMode"],
    endpoints: (builder) => ({
        getGroupOrdersRowsData: builder.query<IGroupOrdersRowsData, IFilterSortRequest>({
            query: (filterSortRequest) => ({
                url: `${baseUrl}/rowsdata?filterSortRequest=${encodeFilterSortRequest(
                    filterSortRequest
                )}`,
            }),
            providesTags: ["GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        //ჯგუფების სია და მათი მდგომარეობა ბრძანებებზეა დამოკიდებული, ამიტომ ბრძანების შენახვისას თავიდან იტვირთება
        getGroupOrderFormLookups: builder.query<
            IGroupOrderFormLookups,
            IGroupOrderFormLookupsArgs
        >({
            query: (args) => ({ url: `${baseUrl}/formlookups${formLookupsQuery(args)}` }),
            providesTags: ["GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        //რედაქტორის ცნობარები: იგივე endpoint-ი, მაგრამ შეცდომა ApiLoad-ში არ იწერება და რედაქტორი მას თარიღთან
        //აჩვენებს. მაგალითად, შესაცვლელი ბრძანების თარიღის გადატანისას უფრო ადრეული ბრძანება შეიძლება აღარ
        //ესადაგებოდეს (409, ნომრით)
        getGroupOrderEditLookups: builder.query<
            IGroupOrderFormLookups,
            IGroupOrderFormLookupsArgs
        >({
            query: (args) => ({ url: `${baseUrl}/formlookups${formLookupsQuery(args)}` }),
            providesTags: ["GroupOrders"],
        }),
        getGroupOrdersMode: builder.query<IGroupOrdersMode, void>({
            query: () => ({ url: modeUrl }),
            providesTags: ["GroupOrdersMode"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        getGroupOrder: builder.query<IGroupOrder, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}` }),
            //დახურული ბრძანება ქეშში არ რჩება: ხელახლა გახსნისას ფორმა ქეშის ძველი მონაცემით არ უნდა შეივსოს
            keepUnusedDataFor: 0,
            providesTags: (_result, _error, orderId) => [
                { type: "GroupOrder", id: orderId },
            ],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        //ბეჭდვის ძველი მნიშვნელობები სხვა ბრძანებებზეა დამოკიდებული, ამიტომ ესეც ყოველ გახსნაზე იტვირთება
        getGroupOrderPrint: builder.query<IGroupOrderPrint, number>({
            query: (orderId) => ({ url: `${baseUrl}/${orderId}/print` }),
            keepUnusedDataFor: 0,
            providesTags: (_result, _error, orderId) => [
                { type: "GroupOrder", id: orderId },
            ],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportLoadError(dispatch, queryFulfilled),
        }),
        //პასუხი ახალი ბრძანების id-ია
        createGroupOrder: builder.mutation<number, IGroupOrderRequest>({
            query: (request) => ({
                url: baseUrl,
                method: "POST",
                body: request,
            }),
            invalidatesTags: ["GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        updateGroupOrder: builder.mutation<
            void,
            { orderId: number; request: IGroupOrderRequest }
        >({
            query: ({ orderId, request }) => ({
                url: `${baseUrl}/${orderId}`,
                method: "PUT",
                body: request,
            }),
            invalidatesTags: (_result, _error, { orderId }) => [
                "GroupOrders",
                { type: "GroupOrder", id: orderId },
            ],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        deleteGroupOrder: builder.mutation<void, number>({
            query: (orderId) => ({
                url: `${baseUrl}/${orderId}`,
                method: "DELETE",
            }),
            invalidatesTags: ["GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        //ვიზარდი 1: dry-run მხოლოდ ამოწმებს. ნამდვილი გაშვება რეჟიმს და ბრძანებებს ცვლის; შეცდომისას (მაგ. სხვამ
        //ამასობაში გადართო, D221) რეჟიმი მაინც თავიდან იტვირთება
        switchToGroupOrders: builder.mutation<ISwitchToGroupOrders, boolean>({
            query: (dryRun) => ({
                url: `${modeUrl}/toorders?dryRun=${dryRun}`,
                method: "POST",
            }),
            invalidatesTags: (_result, _error, dryRun) =>
                dryRun ? [] : ["GroupOrdersMode", "GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        //ვიზარდი 2: ყველა ბრძანება ფაილში ინახება და იშლება (D195)
        switchToGroupEditing: builder.mutation<ISwitchToGroupEditing, void>({
            query: () => ({ url: `${modeUrl}/togroups`, method: "POST" }),
            invalidatesTags: ["GroupOrdersMode", "GroupOrders"],
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
        //ვიზარდი 2-ის ფაილი ბრაუზერში ჩამოიტვირთება (endpoint-ს ავტორიზაცია სჭირდება, ამიტომ ჩვეულებრივი ბმული არ
        //გამოდგება); პასუხი ფაილის სახელია
        downloadGroupOrdersExportFile: builder.mutation<string, string>({
            query: (fileName) => ({
                url: `${modeUrl}/files/${encodeURIComponent(fileName)}`,
                responseHandler: fileResponseHandler(fileName),
            }),
            onQueryStarted: (_, { dispatch, queryFulfilled }) =>
                reportMutationError(dispatch, queryFulfilled),
        }),
    }),
});

export const {
    useLazyGetGroupOrdersRowsDataQuery,
    useGetGroupOrderFormLookupsQuery,
    useGetGroupOrderEditLookupsQuery,
    useGetGroupOrdersModeQuery,
    useGetGroupOrderQuery,
    useGetGroupOrderPrintQuery,
    useCreateGroupOrderMutation,
    useUpdateGroupOrderMutation,
    useDeleteGroupOrderMutation,
    useSwitchToGroupOrdersMutation,
    useSwitchToGroupEditingMutation,
    useDownloadGroupOrdersExportFileMutation,
} = groupOrdersApi;
