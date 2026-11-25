//GroupOrders.test.tsx

import { createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockFetch, testBaseUrl, type FetchCall, type FetchReply } from "../testUtils/testStore";
import { decodeFilterSortRequest, type MenuState } from "../testUtils/studentContractsTestStore";
import {
    createGroupOrdersStore,
    groupOrderLookups,
    groupOrderRow,
    lookupsFor,
    renderGroupOrdersOnRoute,
} from "../testUtils/groupOrdersTestStore";
import GroupOrders from "./GroupOrders";

const base = `${testBaseUrl}/grouporders`;

const rows = { allRowsCount: 1, offset: 0, rows: [groupOrderRow()] };

// the lookups answer for the requested year, every other request gets the rows
function serve(
    rowsReply: (call: FetchCall) => FetchReply | Promise<FetchReply> = () => ({ status: 200, body: rows })
): FetchCall[] {
    return mockFetch((call) => {
        if (call.url.includes("/formlookups")) return { status: 200, body: lookupsFor(call.url) };
        return rowsReply(call);
    });
}

function renderList(url = "/groupOrders", menu: MenuState = "withRight") {
    const store = createGroupOrdersStore(menu);
    renderGroupOrdersOnRoute(<GroupOrders />, store, "/groupOrders", url);
    return store;
}

function rowsRequests(calls: FetchCall[]) {
    return calls.filter((c) => c.url.includes("/grouporders/rowsdata")).map((c) => decodeFilterSortRequest(c.url));
}

function lastRowsRequest(calls: FetchCall[]) {
    const requests = rowsRequests(calls);
    return requests[requests.length - 1];
}

function filterValue(calls: FetchCall[], fieldName: string) {
    return lastRowsRequest(calls).filterFields.find((f) => f.fieldName === fieldName)?.value;
}

function lookupsUrls(calls: FetchCall[]) {
    return calls.filter((c) => c.url.includes("/formlookups")).map((c) => c.url);
}

const location = () => screen.getByTestId("location").textContent ?? "";
const yearSelect = () => screen.getByLabelText("სასწავლო წელი");
const groupSelect = () => screen.getByLabelText("ჯგუფი");
const optionsOf = (select: HTMLElement) =>
    Array.from((select as HTMLSelectElement).options).map((o) => [o.value, o.textContent]);
const findOrderLink = () => screen.findByRole("link", { name: "მოსწავლეების დამატება" });

async function cellsOf(linkName: string) {
    const link = await screen.findByRole("link", { name: linkName });
    return within(link.closest("tr")!)
        .getAllByRole("cell")
        .slice(1)
        .map((c) => c.textContent);
}

describe("GroupOrders", () => {
    it("lists the current academic year's orders by default", async () => {
        const calls = serve();
        renderList();

        await findOrderLink();
        expect(lastRowsRequest(calls).filterFields).toEqual([{ fieldName: "academicYearId", value: "11" }]);
        expect(yearSelect()).toHaveValue("11");
        //opened from the menu: the address stays without a filter
        expect(location()).toBe("/groupOrders");
    });

    // D217: without a sort the server lists the newest orders first
    it("sends no sort by default", async () => {
        const calls = serve();
        renderList();

        await findOrderLink();
        expect(rowsRequests(calls).map((r) => r.sortByFields)).toEqual(rowsRequests(calls).map(() => []));
    });

    it("shows the number, the type, the date, the groups, the status, the issue date and the year in order", async () => {
        serve();
        renderList();

        expect(await cellsOf("მოსწავლეების დამატება")).toEqual([
            "26.15",
            "მოსწავლეების დამატება",
            "01.12.2026",
            "1201",
            "",
            "",
            "24.11.2026",
            "2026-2027",
        ]);
    });

    it("titles the columns", async () => {
        serve();
        renderList();

        const link = await findOrderLink();
        const headers = within(link.closest("table")!)
            .getAllByRole("columnheader")
            .map((h) => h.textContent?.trim());
        expect(headers).toEqual([
            "N",
            "ნომერი",
            "ტიპი",
            "თარიღი",
            "ჯგუფი",
            "სამიზნე ჯგუფი",
            "სტატუსი",
            "გამოცემის თარიღი",
            "სასწ. წელი",
        ]);
    });

    // the initial order has no number, so the type is the link
    it("opens the order from its type", async () => {
        serve();
        renderList();

        expect(await findOrderLink()).toHaveAttribute("href", "/groupOrderEdit/21");
    });

    it("shows an initial order without a number, a paused create order and a transfer's target group", async () => {
        serve(() => ({
            status: 200,
            body: {
                allRowsCount: 3,
                offset: 0,
                rows: [
                    groupOrderRow({ id: 1, orderType: 0, number: null, issueDate: null, orderDate: "2026-09-02T00:00:00" }),
                    groupOrderRow({ id: 2, orderType: 1, number: "26.16", isPaused: true, groupId: null, groupCode: "1305" }),
                    groupOrderRow({ id: 3, orderType: 5, number: "26.17", targetGroupId: 6, targetGroupCode: "1202" }),
                ],
            },
        }));
        renderList();

        expect(await cellsOf("საწყისი მდგომარეობა")).toEqual([
            "",
            "საწყისი მდგომარეობა",
            "02.09.2026",
            "1201",
            "",
            "",
            "",
            "2026-2027",
        ]);
        expect(await cellsOf("ჯგუფის შექმნა")).toEqual([
            "26.16",
            "ჯგუფის შექმნა",
            "01.12.2026",
            "1305",
            "",
            "დაპაუზებული",
            "24.11.2026",
            "2026-2027",
        ]);
        expect(await cellsOf("გადაყვანა")).toEqual([
            "26.17",
            "გადაყვანა",
            "01.12.2026",
            "1201",
            "1202",
            "",
            "24.11.2026",
            "2026-2027",
        ]);
        expect(screen.getByRole("link", { name: "საწყისი მდგომარეობა" })).toHaveAttribute("href", "/groupOrderEdit/1");
    });

    // part 20: the year chosen in the top menu is the default
    it("lists the orders and the groups of the year chosen in the top menu", async () => {
        localStorage.setItem("selectedAcademicYearId", "10");
        const calls = serve();
        renderList();

        await findOrderLink();
        expect(filterValue(calls, "academicYearId")).toBe("10");
        expect(yearSelect()).toHaveValue("10");
        await waitFor(() => expect(optionsOf(groupSelect())).toEqual([["", "ყველა"], ["3", "901"]]));
    });

    // the lookups without a year give the years and the default; the groups come with the year
    it("lists the year's groups for the group filter", async () => {
        const calls = serve();
        renderList();

        await waitFor(() =>
            expect(optionsOf(groupSelect())).toEqual([
                ["", "ყველა"],
                ["5", "1201"],
                ["6", "1202"],
            ])
        );
        expect(lookupsUrls(calls)).toEqual([`${base}/formlookups`, `${base}/formlookups?academicYearId=11`]);
    });

    it("lists the years with a choice of all of them", async () => {
        serve();
        renderList();

        await findOrderLink();
        expect(optionsOf(yearSelect())).toEqual([
            ["", "ყველა"],
            ["10", "2025-2026"],
            ["11", "2026-2027"],
        ]);
    });

    it("filters by a group and keeps it in the address", async () => {
        const calls = serve();
        renderList();
        await waitFor(() => expect(optionsOf(groupSelect())).toHaveLength(3));

        fireEvent.change(groupSelect(), { target: { value: "6" } });

        await waitFor(() => expect(filterValue(calls, "groupId")).toBe("6"));
        expect(location()).toContain("groupId=6");
        //the default year is written into the address with the filter
        expect(location()).toContain("academicYearId=11");
        expect(groupSelect()).toHaveValue("6");
    });

    // a group belongs to a year
    it("clears the group when the year changes", async () => {
        const calls = serve();
        renderList("/groupOrders?academicYearId=11&orderType=&groupId=5&dateFrom=&dateTo=&isPaused=");
        await waitFor(() => expect(filterValue(calls, "groupId")).toBe("5"));

        fireEvent.change(yearSelect(), { target: { value: "10" } });

        await waitFor(() => expect(filterValue(calls, "academicYearId")).toBe("10"));
        expect(filterValue(calls, "groupId")).toBeUndefined();
        expect(location()).toContain("groupId=&");
        await waitFor(() => expect(optionsOf(groupSelect())).toEqual([["", "ყველა"], ["3", "901"]]));
    });

    it("lists the orders of all years without a group filter", async () => {
        const calls = serve();
        renderList();
        await findOrderLink();

        fireEvent.change(yearSelect(), { target: { value: "" } });

        await waitFor(() => expect(lastRowsRequest(calls).filterFields).toEqual([]));
        expect(location()).toContain("academicYearId=&");
        expect(groupSelect()).toBeDisabled();
        expect(optionsOf(groupSelect())).toEqual([["", "ყველა"]]);
    });

    // returning from the order form: the chosen "all years" does not turn back into the default year
    it("keeps all years taken from the address", async () => {
        const calls = serve();
        renderList("/groupOrders?academicYearId=&orderType=&groupId=&dateFrom=&dateTo=&isPaused=");

        await findOrderLink();
        expect(lastRowsRequest(calls).filterFields).toEqual([]);
        expect(yearSelect()).toHaveValue("");
        expect(lookupsUrls(calls)).toEqual([`${base}/formlookups`]);
    });

    it("lists all years when there is no current academic year", async () => {
        const calls = mockFetch((call) => {
            if (call.url.includes("/formlookups"))
                return { status: 200, body: { ...lookupsFor(call.url), currentAcademicYearId: null } };
            return { status: 200, body: rows };
        });
        renderList();

        await findOrderLink();
        expect(lastRowsRequest(calls).filterFields).toEqual([]);
        expect(groupSelect()).toBeDisabled();
        expect(lookupsUrls(calls)).toEqual([`${base}/formlookups`]);
    });

    it("filters by the type", async () => {
        const calls = serve();
        renderList();
        await findOrderLink();

        const options = optionsOf(screen.getByLabelText("ტიპი"));
        expect(options).toHaveLength(12);
        expect(options.slice(0, 3)).toEqual([
            ["", "ყველა"],
            ["0", "საწყისი მდგომარეობა"],
            ["1", "ჯგუფის შექმნა"],
        ]);
        expect(options[11]).toEqual(["10", "კვირის საათების შეცვლა"]);

        fireEvent.change(screen.getByLabelText("ტიპი"), { target: { value: "0" } });

        await waitFor(() => expect(filterValue(calls, "orderType")).toBe("0"));
        expect(location()).toContain("orderType=0");
    });

    it("filters by the paused status", async () => {
        const calls = serve();
        renderList();
        await findOrderLink();
        expect(optionsOf(screen.getByLabelText("სტატუსი"))).toEqual([
            ["", "ყველა"],
            ["true", "დაპაუზებული"],
            ["false", "დაპაუზებულის გარეშე"],
        ]);

        fireEvent.change(screen.getByLabelText("სტატუსი"), { target: { value: "true" } });
        await waitFor(() => expect(filterValue(calls, "isPaused")).toBe("true"));

        fireEvent.change(screen.getByLabelText("სტატუსი"), { target: { value: "false" } });
        await waitFor(() => expect(filterValue(calls, "isPaused")).toBe("false"));
    });

    // D216: the order date (a), both ends included
    it("filters by the typed dates", async () => {
        const calls = serve();
        renderList();
        await findOrderLink();

        fireEvent.change(screen.getByLabelText("თარიღიდან"), { target: { value: "2026-09-01" } });
        await waitFor(() => expect(filterValue(calls, "dateFrom")).toBe("2026-09-01"));
        fireEvent.change(screen.getByLabelText("თარიღამდე"), { target: { value: "2026-09-30" } });
        await waitFor(() => expect(filterValue(calls, "dateTo")).toBe("2026-09-30"));
        expect(filterValue(calls, "dateFrom")).toBe("2026-09-01");
    });

    it("warns about a reversed range and loads nothing for it", async () => {
        const calls = serve();
        renderList("/groupOrders?academicYearId=11&orderType=&groupId=&dateFrom=2026-09-30&dateTo=2026-09-01&isPaused=");

        expect(await screen.findByText("დაწყების თარიღი დასრულების თარიღზე გვიან არის")).toBeInTheDocument();
        expect(rowsRequests(calls)).toHaveLength(0);
    });

    // a range turned around after the rows were shown: the old rows must not stay
    it("hides the shown rows when the range becomes reversed", async () => {
        serve();
        renderList("/groupOrders?academicYearId=11&orderType=&groupId=&dateFrom=&dateTo=2026-09-30&isPaused=");
        await findOrderLink();

        fireEvent.change(screen.getByLabelText("თარიღიდან"), { target: { value: "2026-12-31" } });

        expect(await screen.findByText("დაწყების თარიღი დასრულების თარიღზე გვიან არის")).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "მოსწავლეების დამატება" })).not.toBeInTheDocument();
    });

    // returning from the order form: the filter is in the address
    it("takes the filter from the address", async () => {
        const calls = serve();
        renderList("/groupOrders?academicYearId=10&orderType=7&groupId=3&dateFrom=2026-09-01&dateTo=2026-09-30&isPaused=false");

        await findOrderLink();
        expect(lastRowsRequest(calls).filterFields).toEqual([
            { fieldName: "academicYearId", value: "10" },
            { fieldName: "orderType", value: "7" },
            { fieldName: "groupId", value: "3" },
            { fieldName: "dateFrom", value: "2026-09-01" },
            { fieldName: "dateTo", value: "2026-09-30" },
            { fieldName: "isPaused", value: "false" },
        ]);
        expect(yearSelect()).toHaveValue("10");
        expect(screen.getByLabelText("ტიპი")).toHaveValue("7");
        expect(screen.getByLabelText("სტატუსი")).toHaveValue("false");
        expect(screen.getByLabelText("თარიღიდან")).toHaveValue("01.09.2026");
        await waitFor(() => expect(groupSelect()).toHaveValue("3"));
    });

    // the filter replaces the address, so "back" leaves the list instead of stepping through the filters
    it("replaces the history entry when the filter changes", async () => {
        serve();
        renderGroupOrdersOnRoute(<GroupOrders />, createGroupOrdersStore(), "/groupOrders", "/groupOrderEdit/21", "/groupOrders");
        await findOrderLink();

        fireEvent.change(screen.getByLabelText("ტიპი"), { target: { value: "3" } });
        await waitFor(() => expect(location()).toContain("orderType=3"));
        fireEvent.click(screen.getByRole("button", { name: "test back" }));

        await waitFor(() => expect(location()).toBe("/groupOrderEdit/21"));
    });

    it("sorts by the number on the server, up and then down", async () => {
        const calls = serve();
        renderList();
        const table = (await findOrderLink()).closest("table")!;

        fireEvent.click(within(table).getByText("ნომერი"));
        await waitFor(() =>
            expect(lastRowsRequest(calls).sortByFields).toEqual([{ fieldName: "number", ascending: true }])
        );
        fireEvent.click(within(table).getByText("ნომერი"));
        await waitFor(() =>
            expect(lastRowsRequest(calls).sortByFields).toEqual([{ fieldName: "number", ascending: false }])
        );
        //the filter stays
        expect(filterValue(calls, "academicYearId")).toBe("11");
    });

    // the column names are the backend's sort fields (EGroupOrderSortField); the server refuses any other
    it("sorts every column by a field the server knows", async () => {
        const calls = serve();
        renderList();
        const table = (await findOrderLink()).closest("table")!;
        const columns: [string, string][] = [
            ["ტიპი", "orderType"],
            ["თარიღი", "orderDate"],
            ["ჯგუფი", "groupCode"],
            ["სამიზნე ჯგუფი", "targetGroupCode"],
            ["სტატუსი", "isPaused"],
            ["გამოცემის თარიღი", "issueDate"],
            ["სასწ. წელი", "academicYearName"],
        ];

        for (const [caption, fieldName] of columns) {
            fireEvent.click(within(table).getByText(caption));
            await waitFor(() =>
                expect(lastRowsRequest(calls).sortByFields).toEqual([{ fieldName, ascending: true }])
            );
        }
    });

    // the initial order (0) is made by the switch to orders only (D196)
    it("offers a new order of every type but the initial one", async () => {
        serve();
        renderList();
        await findOrderLink();

        fireEvent.click(screen.getByRole("button", { name: "ახალი ბრძანება" }));

        const first = await screen.findByRole("link", { name: "ჯგუფის შექმნა" });
        const items = Array.from(first.parentElement!.querySelectorAll("a")).map((a) => [
            a.textContent,
            a.getAttribute("href"),
        ]);
        expect(items).toEqual([
            ["ჯგუფის შექმნა", "/groupOrderEdit?orderType=1"],
            ["მასწავლებლის შეცვლა", "/groupOrderEdit?orderType=2"],
            ["მოსწავლეების დამატება", "/groupOrderEdit?orderType=3"],
            ["მოსწავლეების გაყვანა", "/groupOrderEdit?orderType=4"],
            ["გადაყვანა", "/groupOrderEdit?orderType=5"],
            ["განრიგის შეცვლა", "/groupOrderEdit?orderType=6"],
            ["ჯგუფის დახურვა", "/groupOrderEdit?orderType=7"],
            ["მოსწავლის საფასურის შეცვლა", "/groupOrderEdit?orderType=8"],
            ["მასწავლებლის სქემის შეცვლა", "/groupOrderEdit?orderType=9"],
            ["კვირის საათების შეცვლა", "/groupOrderEdit?orderType=10"],
        ]);
    });

    it("opens the editor of the chosen type", async () => {
        serve();
        renderList();
        await findOrderLink();

        fireEvent.click(screen.getByRole("button", { name: "ახალი ბრძანება" }));
        fireEvent.click(await screen.findByRole("link", { name: "ჯგუფის დახურვა" }));

        expect(await screen.findByText("new page")).toBeInTheDocument();
        expect(location()).toBe("/groupOrderEdit?orderType=7");
    });

    // the grid's own button would open the editor without a type
    it("has no new order button without a type", async () => {
        serve();
        renderList();
        await findOrderLink();

        expect(screen.queryByRole("link", { name: /^\s*ახალი\s*$/ })).not.toBeInTheDocument();
    });

    // the list follows the filter at once; the browser must not submit the filter form
    it("keeps the browser from submitting the filter", async () => {
        serve();
        renderList();
        const form = (await screen.findByLabelText("ტიპი")).closest("form")!;

        const submit = createEvent.submit(form);
        fireEvent(form, submit);

        expect(submit.defaultPrevented).toBe(true);
    });

    it("waits while the lookups load", async () => {
        mockFetch((call) =>
            call.url.includes("/formlookups") ? new Promise<FetchReply>(() => {}) : { status: 200, body: rows }
        );
        renderList();

        expect(await screen.findByText("მიმდინარეობს ჩატვირთვა...")).toBeInTheDocument();
        expect(screen.queryByText("ჩატვირთვის პრობლემა")).not.toBeInTheDocument();
    });

    // the rows wait for the default year, which comes with the lookups
    it("loads no rows before the lookups", async () => {
        const calls = mockFetch((call) =>
            call.url.includes("/formlookups") ? new Promise<FetchReply>(() => {}) : { status: 200, body: rows }
        );
        renderList();

        await screen.findByText("მიმდინარეობს ჩატვირთვა...");
        await waitFor(() => expect(lookupsUrls(calls)).toHaveLength(1));
        expect(rowsRequests(calls)).toHaveLength(0);
    });

    it("tells a role without the right and loads nothing", async () => {
        serve();
        const store = renderList("/groupOrders", "withoutRight");

        expect(await screen.findByText("ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(store.getState().groupOrdersApi.queries).toEqual({});
    });

    it("waits while the menu is loading", () => {
        serve();
        renderList("/groupOrders", "loading");

        expect(screen.getByText("მიმდინარეობს ჩატვირთვა...")).toBeInTheDocument();
    });

    it("tells when the lookups fail to load", async () => {
        mockFetch(() => ({ status: 400, body: { title: "Boom", detail: "server down", status: 400 } }));
        renderList();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
        expect(screen.getAllByText("server down").length).toBeGreaterThan(0);
    });

    it("tells when the year's groups fail to load", async () => {
        mockFetch((call) => {
            if (call.url.endsWith("/formlookups")) return { status: 200, body: groupOrderLookups };
            if (call.url.includes("/formlookups"))
                return { status: 400, body: { title: "Boom", detail: "groups down", status: 400 } };
            return { status: 200, body: rows };
        });
        renderList();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
        expect(screen.getByText("groups down")).toBeInTheDocument();
    });
});
