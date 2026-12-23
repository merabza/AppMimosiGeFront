//WeekDaysOrders.test.tsx

import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl } from "../testUtils/testStore";
import {
    createWeekDaysOrdersStore,
    orderDays,
    renderWeekDaysOrdersOnRoute,
    weekDaysOrderData,
} from "../testUtils/weekDaysOrdersTestStore";
import WeekDaysOrders from "./WeekDaysOrders";

afterEach(() => {
    vi.restoreAllMocks();
});

function renderList(menu: MenuState = "withRight") {
    const store = createWeekDaysOrdersStore(menu);
    store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "ძველი შეცდომა" }]));
    renderWeekDaysOrdersOnRoute(<WeekDaysOrders />, store, "/weekDaysOrders", "/weekDaysOrders");
    return store;
}

describe("WeekDaysOrders", () => {
    it("lists the orders with their rest days and the lock", async () => {
        const calls = mockFetch(() => ({
            status: 200,
            body: [
                weekDaysOrderData(),
                weekDaysOrderData({
                    id: 3,
                    number: "26.3",
                    effectiveDate: "2026-09-01T00:00:00",
                    days: orderDays.map((day) => ({ ...day, isOfficial: day.weekDayId > 5, isOwn: day.weekDayId === 1 })),
                    isLocked: true,
                }),
            ],
        }));
        renderList();

        const rows = within(await screen.findByRole("table")).getAllByRole("row");
        expect(rows.map((r) => Array.from(r.querySelectorAll("th,td")).map((c) => c.textContent))).toEqual([
            ["№", "გამოცემის თარიღი", "ამოქმედების თარიღი", "ოფიციალური დასვენება", "ჩვენი დასვენება", "შენიშვნა"],
            ["26.12", "10.12.2026", "01.01.2027", "კვირა", "შაბათი, კვირა", ""],
            ["26.3", "10.12.2026", "01.09.2026", "შაბათი, კვირა", "ორშაბათი", "ხელფასი გაცემულია, აღარ იცვლება"],
        ]);
        expect(screen.getByRole("link", { name: "26.12" })).toHaveAttribute("href", "/weekDaysOrderEdit/12");
        expect(screen.getByRole("link", { name: /ახალი ბრძანება/ })).toHaveAttribute("href", "/weekDaysOrderEdit");
        expect(calls.map((c) => c.url)).toEqual([`${testBaseUrl}/weekdaysorders`]);
    });

    it("tells what applies without any order", async () => {
        mockFetch(() => ({ status: 200, body: [] }));
        renderList();

        expect(await screen.findByText("ბრძანებები არ არის: ცენტრში მხოლოდ კვირა ისვენებს")).toBeInTheDocument();
    });

    it("forgets the error of another page", async () => {
        mockFetch(() => ({ status: 200, body: [] }));
        const store = renderList();

        await waitFor(() => expect(JSON.stringify(store.getState().alertState)).not.toContain("ძველი შეცდომა"));
    });

    it("does not load without the right or while the menu loads", async () => {
        const calls = mockFetch(() => ({ status: 200, body: [] }));
        renderList("loading");
        renderList("withoutRight");

        expect(await screen.findByText("კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        mockFetch(() => ({ status: 500, body: { title: "Boom", detail: "server failed", status: 500 } }));
        renderList();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
