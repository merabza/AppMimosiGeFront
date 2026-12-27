//salaryDayOrdersApi.test.ts

import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockFetch, testBaseUrl } from "../../testUtils/testStore";
import {
    createSalaryOrdersStore,
    salaryDayOrderData,
    salaryDayOrderPrintData,
    type SalaryOrdersStore,
} from "../../testUtils/salaryOrdersTestStore";
import { salaryDayOrdersApi } from "./salaryDayOrdersApi";

const base = `${testBaseUrl}/salarydayorders`;
const endpoints = salaryDayOrdersApi.endpoints;

const request = {
    orderDate: "2026-12-01",
    salaryDay: 5,
    monthKind: 1,
    officialNonWorkingWeekDayIds: [6, 7],
    ownNonWorkingWeekDayIds: [],
};

const serverError = { status: 409, body: { title: "Taken", detail: "taken date", status: 409 } };

afterEach(() => {
    vi.restoreAllMocks();
});

// every load and every change, as the pages run them
const loads: [string, (store: SalaryOrdersStore) => unknown][] = [
    ["the list", (store) => store.dispatch(endpoints.getSalaryDayOrders.initiate())],
    ["one order", (store) => store.dispatch(endpoints.getSalaryDayOrder.initiate(7))],
    ["the print data", (store) => store.dispatch(endpoints.getSalaryDayOrderPrint.initiate(7))],
];
const changes: [string, (store: SalaryOrdersStore) => unknown, string, string, unknown][] = [
    ["create", (store) => store.dispatch(endpoints.createSalaryDayOrder.initiate(request)), "POST", base, request],
    [
        "update",
        (store) => store.dispatch(endpoints.updateSalaryDayOrder.initiate({ orderId: 7, request })),
        "PUT",
        `${base}/7`,
        request,
    ],
    ["delete", (store) => store.dispatch(endpoints.deleteSalaryDayOrder.initiate(7)), "DELETE", `${base}/7`, undefined],
];

// opens the list and the order, runs the change and returns the addresses loaded again
async function reloadedAfter(change: (store: SalaryOrdersStore) => unknown) {
    const calls = mockFetch((call) => ({
        status: 200,
        body: call.url === base && call.method === "GET" ? [salaryDayOrderData()] : salaryDayOrderData(),
    }));
    const store = createSalaryOrdersStore();
    await store.dispatch(endpoints.getSalaryDayOrders.initiate());
    await store.dispatch(endpoints.getSalaryDayOrder.initiate(7));
    calls.length = 0;

    await change(store);
    // a reload starts together with the end of the change
    await Promise.all(store.dispatch(salaryDayOrdersApi.util.getRunningQueriesThunk()));

    return calls.filter((c) => c.method === "GET").map((c) => c.url);
}

describe("salaryDayOrdersApi", () => {
    it("loads the list, one order and its print data with the token", async () => {
        const calls = mockFetch((call) => {
            if (call.url === base) return { status: 200, body: [salaryDayOrderData()] };
            return { status: 200, body: call.url.endsWith("/print") ? salaryDayOrderPrintData() : salaryDayOrderData() };
        });
        const store = createSalaryOrdersStore();

        const list = await store.dispatch(endpoints.getSalaryDayOrders.initiate());
        const order = await store.dispatch(endpoints.getSalaryDayOrder.initiate(7));
        const print = await store.dispatch(endpoints.getSalaryDayOrderPrint.initiate(7));

        expect(calls.map((c) => [c.method, c.url, c.authorization])).toEqual([
            ["GET", base, "Bearer token"],
            ["GET", `${base}/7`, "Bearer token"],
            ["GET", `${base}/7/print`, "Bearer token"],
        ]);
        expect(list.data).toEqual([salaryDayOrderData()]);
        expect(order.data).toEqual(salaryDayOrderData());
        expect(print.data).toEqual(salaryDayOrderPrintData());
    });

    it.each(loads)("writes an error of loading %s to the load alert", async (_, run) => {
        mockFetch(() => serverError);
        const store = createSalaryOrdersStore();

        await run(store);

        await waitFor(() => expect(store.getState().alertState.alert.ApiLoad).toHaveLength(1));
        expect(store.getState().alertState.alert.ApiMutation).toBeUndefined();
    });

    it.each(changes)("%s sends its request", async (_, run, method, url, body) => {
        const calls = mockFetch(() => ({ status: 200, body: 7 }));

        await run(createSalaryOrdersStore());

        expect(calls.map((c) => [c.method, c.url, c.body])).toEqual([[method, url, body]]);
    });

    it.each(changes)("%s writes a server error to the mutation alert", async (_, run) => {
        mockFetch(() => serverError);
        const store = createSalaryOrdersStore();

        await run(store);

        await waitFor(() => expect(store.getState().alertState.alert.ApiMutation).toHaveLength(1));
        expect(store.getState().alertState.alert.ApiLoad).toBeUndefined();
    });

    it.each(changes.slice(0, 2))("%s reloads the list and the open order", async (_, run) => {
        expect((await reloadedAfter(run)).sort()).toEqual([base, `${base}/7`]);
    });

    // the deleted order would answer 404
    it("delete reloads only the list", async () => {
        expect(await reloadedAfter(changes[2][1])).toEqual([base]);
    });

    // an order opened again must not fill the form with old data
    it.each(loads.slice(1))("does not keep %s after its page is closed", async (_, run) => {
        const calls = mockFetch(() => ({ status: 200, body: salaryDayOrderData() }));
        const store = createSalaryOrdersStore();
        const opened = run(store) as Promise<unknown> & { unsubscribe: () => void };
        await opened;

        opened.unsubscribe();
        await waitFor(() => expect(store.getState().salaryDayOrdersApi.queries).toEqual({}));
        await run(store);

        expect(calls).toHaveLength(2);
    });
});
