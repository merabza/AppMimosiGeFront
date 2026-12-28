//SalaryOrders.test.tsx

import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl } from "../testUtils/testStore";
import {
    createSalaryOrdersStore,
    renderSalaryOrdersOnRoute,
    salaryDayOrderData,
    salaryOrderRow,
} from "../testUtils/salaryOrdersTestStore";
import SalaryOrders from "./SalaryOrders";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(orders: unknown[], dayOrders: unknown[] = []) {
    return mockFetch((call) => ({ status: 200, body: call.url.endsWith("/salarydayorders") ? dayOrders : orders }));
}

function renderList(menu: MenuState = "withRight") {
    const store = createSalaryOrdersStore(menu);
    renderSalaryOrdersOnRoute(<SalaryOrders />, store, "/salaryOrders", "/salaryOrders");
    return store;
}

describe("SalaryOrders", () => {
    it("lists the orders with their notes", async () => {
        const calls = serve([
                salaryOrderRow({
                    id: 14,
                    orderType: 2,
                    number: "27.1",
                    issueDate: "2027-01-02T00:00:00",
                    orderDate: "2027-02-01T00:00:00",
                    assignmentOrderId: 12,
                    assignmentNumber: "26.12",
                }),
                salaryOrderRow({ removalOrderId: 14, removalNumber: "27.1", removalDate: "2027-02-01T00:00:00" }),
                salaryOrderRow({
                    id: 3,
                    number: "26.3",
                    salaryPartTypeName: null,
                    grossAmount: null,
                    netAmount: null,
                    isLocked: true,
                }),
            ]);
        renderList();

        const rows = within((await screen.findAllByRole("table"))[0]).getAllByRole("row");
        expect(rows.map((r) => Array.from(r.querySelectorAll("th,td")).map((c) => c.textContent))).toEqual([
            [
                "№",
                "სახე",
                "გამოცემის თარიღი",
                "თარიღი",
                "თანამშრომელი",
                "ხელფასის სახე",
                "დარიცხული",
                "ხელზე ასაღები",
                "შენიშვნა",
            ],
            [
                "27.1",
                "მოხსნა",
                "02.01.2027",
                "01.02.2027",
                "Alpha Ann / T3.01",
                "დირექტორის ხელფასი",
                "1250.00",
                "980.00",
                "მოხსნილია დანიშვნა № 26.12",
            ],
            [
                "26.12",
                "დანიშვნა",
                "10.12.2026",
                "01.12.2026",
                "Alpha Ann / T3.01",
                "დირექტორის ხელფასი",
                "1250.00",
                "980.00",
                "მოხსნილია 01.02.2027-დან (№ 27.1)",
            ],
            [
                "26.3",
                "დანიშვნა",
                "10.12.2026",
                "01.12.2026",
                "Alpha Ann / T3.01",
                "",
                "",
                "",
                "ხელფასი გაცემულია, აღარ იცვლება",
            ],
        ]);
        expect(screen.getByRole("link", { name: "27.1" })).toHaveAttribute("href", "/salaryOrderEdit/14");
        expect(calls.map((c) => c.url)).toEqual([
            `${testBaseUrl}/salaryorders`,
            `${testBaseUrl}/salarydayorders`,
        ]);
    });

    it("links the new assignment and removal editors", async () => {
        mockFetch(() => ({ status: 200, body: [] }));
        renderList();

        expect(await screen.findByRole("link", { name: /ახალი დანიშვნა/ })).toHaveAttribute(
            "href",
            "/salaryOrderEdit?orderType=1"
        );
        expect(screen.getByRole("link", { name: /ახალი მოხსნა/ })).toHaveAttribute(
            "href",
            "/salaryOrderEdit?orderType=2"
        );
        expect(screen.getByRole("link", { name: /სწავლის საფასური/ })).toHaveAttribute(
            "href",
            "/salaryOrderEdit?orderType=3"
        );
        expect(screen.getByRole("link", { name: /დაუბეგრავი მინიმუმი/ })).toHaveAttribute(
            "href",
            "/salaryOrderEdit?orderType=4"
        );
        expect(screen.getByRole("link", { name: /მინიმუმის გაუქმება/ })).toHaveAttribute(
            "href",
            "/salaryOrderEdit?orderType=5"
        );
        expect(screen.getByText("ბრძანებები არ არის")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /ახალი დარიცხვის რიცხვი/ })).toHaveAttribute(
            "href",
            "/salaryDayOrderEdit"
        );
        expect(await screen.findByText("დარიცხვის რიცხვი ჯერ არ არის დამტკიცებული")).toBeInTheDocument();
    });

    it("lists the salary day orders under them", async () => {
        serve([], [salaryDayOrderData({ id: 9, number: "27.2", isLocked: false }), salaryDayOrderData({ isLocked: true })]);
        renderList();

        await screen.findByRole("link", { name: "26.7" });
        const section = screen.getByRole("region", { name: "ხელფასის დარიცხვის რიცხვი" });
        const rows = within(section).getAllByRole("row");
        const row = ["20.11.2026", "01.12.2026", "5", "წინა თვე", "შაბათი, კვირა", "კვირა"];
        expect(rows.map((r) => Array.from(r.querySelectorAll("th,td")).map((c) => c.textContent))).toEqual([
            [
                "№",
                "გამოცემის თარიღი",
                "მოქმედების დაწყება",
                "რიცხვი",
                "ხელფასის თვე",
                "ოფიციალურად არასამუშაო",
                "ჩვენი არასამუშაო",
                "შენიშვნა",
            ],
            ["27.2", ...row, ""],
            ["26.7", ...row, "ხელფასი გაცემულია, აღარ იცვლება"],
        ]);
        expect(screen.getByRole("link", { name: "26.7" })).toHaveAttribute("href", "/salaryDayOrderEdit/7");
    });

    // an error left by an order's editor is not shown here
    it("clears an old mutation error when it opens", async () => {
        serve([]);
        const store = createSalaryOrdersStore();
        store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "old error" }]));

        renderSalaryOrdersOnRoute(<SalaryOrders />, store, "/salaryOrders", "/salaryOrders");

        await waitFor(() => expect(store.getState().alertState.alert.ApiMutation ?? []).toEqual([]));
    });

    it("does not load without the right", async () => {
        const calls = mockFetch(() => ({ status: 200, body: [] }));
        const store = renderList("withoutRight");

        expect(await screen.findByText("ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(store.getState().salaryOrdersApi.queries).toEqual({});
        expect(calls).toHaveLength(0);
    });

    it("waits while the menu loads", () => {
        const calls = mockFetch(() => ({ status: 200, body: [] }));
        const store = renderList("loading");

        expect(screen.queryByText("ხელფასის ბრძანებები")).not.toBeInTheDocument();
        expect(store.getState().salaryOrdersApi.queries).toEqual({});
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        mockFetch(() => ({ status: 500, body: { title: "Boom", detail: "server failed", status: 500 } }));
        renderList();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
