//groupOrdersApi.test.ts

import { waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockFetch, testBaseUrl } from "../../testUtils/testStore";
import { decodeFilterSortRequest } from "../../testUtils/studentContractsTestStore";
import {
    createGroupOrdersStore,
    groupOrderLookups,
    type GroupOrdersStore,
} from "../../testUtils/groupOrdersTestStore";
import { formLookupsQuery, groupOrdersApi } from "./groupOrdersApi";
import type { IGroupOrderRequest } from "../types/groupOrdersTypes";

const base = `${testBaseUrl}/grouporders`;

const request: IGroupOrderRequest = {
    orderType: 3,
    orderDate: "2026-12-01",
    groupId: 5,
    targetGroupId: null,
    academicYearId: null,
    groupCode: null,
    courseId: null,
    groupSizeId: null,
    studentStatusId: null,
    voidDate: null,
    teachers: [],
    students: [
        {
            id: 0,
            studentContractId: 10,
            fourWeekHours: null,
            fourWeekFee: 300,
            oneHourFee: 25,
            hoursCoefficient: 1,
            note: "from December",
            startDate: null,
            endDate: null,
        },
    ],
    dayTimePlaces: [],
};

const serverError = {
    status: 409,
    body: { title: "OrderNoLongerFits", detail: "order 26.3 no longer fits", status: 409 },
};

const emptyRows = { allRowsCount: 0, offset: 0, rows: [] };

const listRequest = { offset: 0, rowsCount: 10, filterFields: [], sortByFields: [] };

const create = (store: GroupOrdersStore) =>
    store.dispatch(groupOrdersApi.endpoints.createGroupOrder.initiate(request));
const update = (store: GroupOrdersStore) =>
    store.dispatch(groupOrdersApi.endpoints.updateGroupOrder.initiate({ orderId: 21, request }));
const remove = (store: GroupOrdersStore) =>
    store.dispatch(groupOrdersApi.endpoints.deleteGroupOrder.initiate(21));

describe("formLookupsQuery", () => {
    it("is empty without parameters", () => {
        expect(formLookupsQuery({})).toBe("");
    });

    it("writes every given parameter in its order", () => {
        expect(
            formLookupsQuery({
                academicYearId: 11,
                orderDate: "2026-12-01",
                grpId: 5,
                targetGrpId: 6,
                studentStatusId: 2,
                courseId: 3,
                groupSizeId: 4,
                orderId: 21,
            })
        ).toBe(
            "?academicYearId=11&orderDate=2026-12-01&grpId=5&targetGrpId=6&studentStatusId=2&courseId=3" +
                "&groupSizeId=4&orderId=21"
        );
    });

    it("leaves the missing parameters out", () => {
        expect(formLookupsQuery({ academicYearId: undefined, grpId: 5, orderDate: "2026-12-01" })).toBe(
            "?grpId=5&orderDate=2026-12-01"
        );
    });
});

describe("groupOrdersApi", () => {
    it("sends the grid request encoded in the rowsdata query", async () => {
        const calls = mockFetch(() => ({ status: 200, body: emptyRows }));
        const store = createGroupOrdersStore();
        const filterSortRequest = {
            offset: 10,
            rowsCount: 10,
            filterFields: [
                { fieldName: "academicYearId", value: "11" },
                { fieldName: "isPaused", value: "true" },
            ],
            sortByFields: [{ fieldName: "number", ascending: false }],
        };

        const result = await store.dispatch(
            groupOrdersApi.endpoints.getGroupOrdersRowsData.initiate(filterSortRequest)
        );

        expect(calls[0].method).toBe("GET");
        expect(calls[0].url.startsWith(`${base}/rowsdata?`)).toBe(true);
        expect(calls[0].authorization).toBe("Bearer token");
        expect(decodeFilterSortRequest(calls[0].url)).toEqual(filterSortRequest);
        expect(result.data).toEqual(emptyRows);
    });

    it("loads the lookups without parameters", async () => {
        const calls = mockFetch(() => ({ status: 200, body: groupOrderLookups }));
        const store = createGroupOrdersStore();

        const result = await store.dispatch(groupOrdersApi.endpoints.getGroupOrderFormLookups.initiate({}));

        expect(calls[0].url).toBe(`${base}/formlookups`);
        expect(result.data).toEqual(groupOrderLookups);
    });

    it("loads the lookups of a group on the order date", async () => {
        const calls = mockFetch(() => ({ status: 200, body: groupOrderLookups }));
        const store = createGroupOrdersStore();

        await store.dispatch(
            groupOrdersApi.endpoints.getGroupOrderFormLookups.initiate({
                academicYearId: 11,
                orderDate: "2026-12-01",
                grpId: 5,
                orderId: 21,
            })
        );

        expect(calls[0].url).toBe(`${base}/formlookups?academicYearId=11&orderDate=2026-12-01&grpId=5&orderId=21`);
    });

    it("loads the editor's lookups from the same endpoint", async () => {
        const calls = mockFetch(() => ({ status: 200, body: groupOrderLookups }));
        const store = createGroupOrdersStore();

        const result = await store.dispatch(
            groupOrdersApi.endpoints.getGroupOrderEditLookups.initiate({
                academicYearId: 11,
                orderDate: "2026-12-01",
                grpId: 5,
                targetGrpId: 6,
            })
        );

        expect(calls[0].url).toBe(`${base}/formlookups?academicYearId=11&orderDate=2026-12-01&grpId=5&targetGrpId=6`);
        expect(calls[0].authorization).toBe("Bearer token");
        expect(result.data).toEqual(groupOrderLookups);
    });

    // the editor shows the error next to the order date: a moved date may make an earlier order no longer fit
    it("leaves a failed load of the editor's lookups out of the alerts", async () => {
        mockFetch(() => serverError);
        const store = createGroupOrdersStore();

        const result = await store.dispatch(groupOrdersApi.endpoints.getGroupOrderEditLookups.initiate({ grpId: 5 }));

        expect(result.error).toMatchObject({ status: 409, data: serverError.body });
        expect(store.getState().alertState.alert.ApiLoad).toBeUndefined();
        expect(store.getState().alertState.alert.ApiMutation).toBeUndefined();
    });

    it.each([
        ["create", create],
        ["update", update],
        ["delete", remove],
    ])("reloads the editor's lookups after a %s", async (_name, change) => {
        const calls = mockFetch((call) => ({
            status: 200,
            body: call.method === "GET" ? groupOrderLookups : 31,
        }));
        const store = createGroupOrdersStore();
        const lookups = store.dispatch(groupOrdersApi.endpoints.getGroupOrderEditLookups.initiate({ grpId: 5 }));
        await lookups;

        await change(store);

        await waitFor(() => expect(calls.filter((c) => c.url.includes("/formlookups"))).toHaveLength(2));
        lookups.unsubscribe();
    });

    it("loads the mode", async () => {
        const mode = { isOrdersMode: true, transitionDate: "2026-11-25T00:00:00", switchedByUserName: "admin", switchedAt: "2026-11-25T10:00:00" };
        const calls = mockFetch(() => ({ status: 200, body: mode }));
        const store = createGroupOrdersStore();

        const result = await store.dispatch(groupOrdersApi.endpoints.getGroupOrdersMode.initiate());

        expect(calls[0].url).toBe(`${base}/mode`);
        expect(result.data).toEqual(mode);
    });

    it("loads one order by id", async () => {
        const calls = mockFetch(() => ({ status: 200, body: { id: 21 } }));
        const store = createGroupOrdersStore();

        const result = await store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));

        expect(calls[0].url).toBe(`${base}/21`);
        expect(result.data).toEqual({ id: 21 });
    });

    it("loads the print of an order", async () => {
        const calls = mockFetch(() => ({ status: 200, body: { id: 21, number: "26.15" } }));
        const store = createGroupOrdersStore();

        const result = await store.dispatch(groupOrdersApi.endpoints.getGroupOrderPrint.initiate(21));

        expect(calls[0].url).toBe(`${base}/21/print`);
        expect(result.data).toEqual({ id: 21, number: "26.15" });
    });

    // a closed order is dropped from the cache, so opening it again always loads it from the server
    it.each([
        ["order", `${base}/21`, (store: GroupOrdersStore) => store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21))],
        [
            "print",
            `${base}/21/print`,
            (store: GroupOrdersStore) => store.dispatch(groupOrdersApi.endpoints.getGroupOrderPrint.initiate(21)),
        ],
    ])("loads the %s again when it is opened after being closed", async (_name, url, open) => {
        const calls = mockFetch(() => ({ status: 200, body: { id: 21 } }));
        const store = createGroupOrdersStore();
        const first = open(store);
        await first;

        first.unsubscribe();
        await waitFor(() => expect(Object.keys(store.getState().groupOrdersApi.queries)).toEqual([]));
        await open(store);

        expect(calls.map((c) => c.url)).toEqual([url, url]);
    });

    it("creates, updates and deletes with the right methods and bodies", async () => {
        const calls = mockFetch((call) => ({
            status: 200,
            body: call.method === "POST" ? 31 : undefined,
        }));
        const store = createGroupOrdersStore();

        const created = await create(store);
        await update(store);
        await remove(store);

        expect(created.data).toBe(31);
        expect(calls.map((c) => [c.method, c.url])).toEqual([
            ["POST", base],
            ["PUT", `${base}/21`],
            ["DELETE", `${base}/21`],
        ]);
        expect(calls[0].body).toEqual(request);
        expect(calls[1].body).toEqual(request);
        expect(calls[2].body).toBeUndefined();
    });

    it("writes failed loads into the ApiLoad alerts", async () => {
        mockFetch(() => serverError);
        const store = createGroupOrdersStore();

        await store.dispatch(groupOrdersApi.endpoints.getGroupOrdersRowsData.initiate(listRequest));
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrderFormLookups.initiate({}));
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrdersMode.initiate());
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrderPrint.initiate(21));

        // setAlertApiLoadError appends every failure
        expect(store.getState().alertState.alert.ApiLoad).toHaveLength(5);
        expect(store.getState().alertState.alert.ApiLoad?.[0]).toEqual({
            errorCode: "OrderNoLongerFits",
            errorMessage: "order 26.3 no longer fits",
        });
        expect(store.getState().alertState.alert.ApiMutation).toBeUndefined();
    });

    // the alerts keep an error code once, so each change is checked on its own
    it.each([
        ["create", create],
        ["update", update],
        ["delete", remove],
    ])("writes a failed %s into the ApiMutation alerts", async (_name, change) => {
        mockFetch(() => serverError);
        const store = createGroupOrdersStore();

        await change(store);

        expect(store.getState().alertState.alert.ApiMutation).toEqual([
            { errorCode: "OrderNoLongerFits", errorMessage: "order 26.3 no longer fits" },
        ]);
        expect(store.getState().alertState.alert.ApiLoad).toBeUndefined();
    });

    it("writes nothing into the alerts when the requests succeed", async () => {
        mockFetch((call) => ({
            status: 200,
            body: call.method === "GET" ? { id: 21 } : 31,
        }));
        const store = createGroupOrdersStore();

        await store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));
        await create(store);

        expect(store.getState().alertState.alert.ApiLoad).toBeUndefined();
        expect(store.getState().alertState.alert.ApiMutation).toBeUndefined();
    });

    it("is registered in the store under its own key", () => {
        expect(groupOrdersApi.reducerPath).toBe("groupOrdersApi");
    });

    it.each([
        ["create", create],
        ["update", update],
        ["delete", remove],
    ])("reloads the list and the lookups after a %s", async (_name, change) => {
        const calls = mockFetch((call) => ({
            status: 200,
            body: call.method !== "GET" ? 31 : call.url.includes("/formlookups") ? groupOrderLookups : emptyRows,
        }));
        const store = createGroupOrdersStore();
        const list = store.dispatch(groupOrdersApi.endpoints.getGroupOrdersRowsData.initiate(listRequest));
        const lookups = store.dispatch(
            groupOrdersApi.endpoints.getGroupOrderFormLookups.initiate({ academicYearId: 11 })
        );
        await list;
        await lookups;

        await change(store);

        await waitFor(() => expect(calls.filter((c) => c.url.includes("/rowsdata"))).toHaveLength(2));
        await waitFor(() => expect(calls.filter((c) => c.url.includes("/formlookups"))).toHaveLength(2));
        list.unsubscribe();
        lookups.unsubscribe();
    });

    it("reloads an open order and its print after the order is updated", async () => {
        const calls = mockFetch((call) => ({ status: 200, body: call.method === "GET" ? { id: 21 } : undefined }));
        const store = createGroupOrdersStore();
        const order = store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));
        const print = store.dispatch(groupOrdersApi.endpoints.getGroupOrderPrint.initiate(21));
        await order;
        await print;

        await update(store);

        const loads = (url: string) => calls.filter((c) => c.method === "GET" && c.url === url);
        await waitFor(() => expect(loads(`${base}/21`)).toHaveLength(2));
        await waitFor(() => expect(loads(`${base}/21/print`)).toHaveLength(2));
        order.unsubscribe();
        print.unsubscribe();
    });

    it("does not reload an open order after another order is updated", async () => {
        const calls = mockFetch((call) => ({ status: 200, body: call.method === "GET" ? { id: 21 } : undefined }));
        const store = createGroupOrdersStore();
        const order = store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));
        await order;

        await store.dispatch(groupOrdersApi.endpoints.updateGroupOrder.initiate({ orderId: 22, request }));
        //a later request shows that no reload was started in between
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrdersMode.initiate());

        expect(calls.filter((c) => c.url === `${base}/21`)).toHaveLength(1);
        order.unsubscribe();
    });

    it("does not reload the mode after a change", async () => {
        const calls = mockFetch((call) => ({
            status: 200,
            body: call.method === "GET" ? { isOrdersMode: true } : 31,
        }));
        const store = createGroupOrdersStore();
        const mode = store.dispatch(groupOrdersApi.endpoints.getGroupOrdersMode.initiate());
        await mode;

        await create(store);
        //a later request shows that no reload was started in between
        await store.dispatch(groupOrdersApi.endpoints.getGroupOrder.initiate(21));

        expect(calls.filter((c) => c.url.endsWith("/mode"))).toHaveLength(1);
        mode.unsubscribe();
    });
});
