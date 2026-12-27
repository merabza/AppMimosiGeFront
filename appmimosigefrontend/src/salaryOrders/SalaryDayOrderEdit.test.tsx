//SalaryDayOrderEdit.test.tsx

import { createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ISalaryDayOrder } from "../redux/types/salaryDayOrdersTypes";
import { EAlertKind, setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, type FetchCall, type FetchReply } from "../testUtils/testStore";
import {
    createSalaryOrdersStore,
    renderSalaryOrdersOnRoute,
    salaryDayOrderData,
} from "../testUtils/salaryOrdersTestStore";
import SalaryDayOrderEdit from "./SalaryDayOrderEdit";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(order: ISalaryDayOrder = salaryDayOrderData(), change: FetchReply = { status: 200, body: 15 }) {
    return mockFetch((call) => (call.method === "GET" ? { status: 200, body: order } : change));
}

function renderEditor(url: string, menu: MenuState = "withRight") {
    const store = createSalaryOrdersStore(menu);
    renderSalaryOrdersOnRoute(
        <SalaryDayOrderEdit />,
        store,
        url.startsWith("/salaryDayOrderEdit/") ? "/salaryDayOrderEdit/:orderId" : "/salaryDayOrderEdit",
        "/salaryOrders",
        url
    );
    return store;
}

const changes = (calls: FetchCall[]) =>
    calls.filter((c) => c.method !== "GET").map((c) => [c.method, c.url.split("/api/v1")[1], c.body]);
const location = () => screen.getByTestId("location").textContent;
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const button = (name: RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const group = (name: string) => within(screen.getByRole("group", { name }));
const markedDays = (name: string) =>
    group(name)
        .getAllByRole("checkbox")
        .filter((box) => (box as HTMLInputElement).checked)
        .map((box) => (box as HTMLInputElement).labels![0].textContent);
const official = "ოფიციალურად არასამუშაო დღეები";
const own = "ჩვენი არასამუშაო დღეები";
const currentMonthMessage = "მიმდინარე თვით დარიცხვა არ შეიძლება";
const savedTitle = "ხელფასის დარიცხვის რიცხვის ბრძანება № 26.7";

function typeNew(salaryDay: string) {
    fireEvent.change(field("მოქმედების დაწყების თარიღი"), { target: { value: "2026-12-01" } });
    fireEvent.change(field("დარიცხვის რიცხვი"), { target: { value: salaryDay } });
}

describe("SalaryDayOrderEdit", () => {
    it("creates an order and opens it in place of the new form", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit");
        await screen.findByText("ახალი ხელფასის დარიცხვის რიცხვის ბრძანება");
        expect(calls).toHaveLength(0);
        expect(markedDays(official)).toEqual(["შაბათი", "კვირა"]);
        expect(markedDays(own)).toEqual([]);
        expect(button(/შექმნა/)).toBeDisabled();

        typeNew("5");
        fireEvent.click(group(official).getByLabelText("შაბათი"));
        fireEvent.click(group(own).getByLabelText("ორშაბათი"));
        fireEvent.click(button(/შექმნა/));

        await waitFor(() => expect(location()).toBe("/salaryDayOrderEdit/15"));
        expect(changes(calls)).toEqual([
            [
                "POST",
                "/salarydayorders",
                {
                    orderDate: "2026-12-01",
                    salaryDay: 5,
                    monthKind: 1,
                    officialNonWorkingWeekDayIds: [7],
                    ownNonWorkingWeekDayIds: [1],
                },
            ],
        ]);
        fireEvent.click(screen.getByRole("button", { name: "test back" }));
        await waitFor(() => expect(location()).toBe("/salaryOrders"));
    });

    // a day after the fifteenth chooses the current month, which cannot be charged yet
    it("refuses the current month until the previous one is chosen", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit");
        await screen.findByText("ახალი ხელფასის დარიცხვის რიცხვის ბრძანება");

        typeNew("20");

        expect(field("რომელი თვის ხელფასი")).toHaveValue("2");
        expect(screen.getByText(currentMonthMessage)).toBeInTheDocument();
        expect(button(/შექმნა/)).toBeDisabled();
        fireEvent.submit(button(/შექმნა/).closest("form")!);
        expect(changes(calls)).toEqual([]);

        fireEvent.change(field("რომელი თვის ხელფასი"), { target: { value: "1" } });
        expect(screen.queryByText(currentMonthMessage)).not.toBeInTheDocument();
        expect(button(/შექმნა/)).toBeEnabled();
    });

    it("needs one official working day", async () => {
        serve(salaryDayOrderData({ officialNonWorkingWeekDayIds: [2, 3, 4, 5, 6, 7] }));
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);

        fireEvent.click(group(official).getByLabelText("ორშაბათი"));

        expect(screen.getByText("ერთი დღე მაინც სამუშაო უნდა იყოს")).toBeInTheDocument();
        expect(button(/შენახვა/)).toBeDisabled();
    });

    it("shows and saves a stored order", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);
        expect(field("მოქმედების დაწყების თარიღი")).toHaveValue("01.12.2026");
        expect(markedDays(own)).toEqual(["კვირა"]);
        expect(screen.getByRole("link", { name: /ბეჭდვის ფორმა/ })).toHaveAttribute("href", "/salaryDayOrderPrint/7");

        fireEvent.change(field("დარიცხვის რიცხვი"), { target: { value: "10" } });
        fireEvent.click(button(/შენახვა/));

        await waitFor(() =>
            expect(changes(calls)).toEqual([
                [
                    "PUT",
                    "/salarydayorders/7",
                    {
                        orderDate: "2026-12-01",
                        salaryDay: 10,
                        monthKind: 1,
                        officialNonWorkingWeekDayIds: [6, 7],
                        ownNonWorkingWeekDayIds: [7],
                    },
                ],
            ])
        );
    });

    it("only shows a locked order", async () => {
        serve(salaryDayOrderData({ isLocked: true }));
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);

        expect(screen.getByText(/ხელფასი უკვე გაცემულია/)).toBeInTheDocument();
        expect(field("დარიცხვის რიცხვი")).toBeDisabled();
        expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /წაშლა/ })).not.toBeInTheDocument();
    });

    it("deletes after confirmation and returns to the list", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);

        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(location()).toBe("/salaryOrders"));
        expect(changes(calls)).toEqual([["DELETE", "/salarydayorders/7", undefined]]);
    });

    it("shows a server error of saving and of deleting and stays", async () => {
        serve(salaryDayOrderData(), { status: 409, body: { title: "Taken", detail: "taken date", status: 409 } });
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);

        fireEvent.click(button(/შენახვა/));
        expect(await screen.findByText(/taken date|Taken/)).toBeInTheDocument();
        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(await screen.findByText(/taken date|Taken/)).toBeInTheDocument();
        expect(location()).toBe("/salaryDayOrderEdit/7");
    });

    it("closes to the list", async () => {
        serve();
        renderEditor("/salaryDayOrderEdit");
        await screen.findByText("ახალი ხელფასის დარიცხვის რიცხვის ბრძანება");

        fireEvent.click(button(/დახურვა/));

        expect(location()).toBe("/salaryOrders");
    });

    it("deletes nothing when the question is answered with no and can ask again", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

        fireEvent.click(button(/წაშლა/));
        expect(await screen.findByText(/წაშალოთ ბრძანება № 26\.7\?/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "არა" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        fireEvent.click(button(/წაშლა/));

        expect(await screen.findByRole("dialog")).toBeInTheDocument();
        expect(changes(calls)).toEqual([]);
        expect(location()).toBe("/salaryDayOrderEdit/7");
    });

    it("offers no deletion or print form for a new order", async () => {
        serve();
        renderEditor("/salaryDayOrderEdit");
        await screen.findByText("ახალი ხელფასის დარიცხვის რიცხვის ბრძანება");

        expect(screen.queryByRole("button", { name: /წაშლა/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: /ბეჭდვის ფორმა/ })).not.toBeInTheDocument();
        expect(screen.queryByText(/ხელფასი უკვე გაცემულია/)).not.toBeInTheDocument();
    });

    it("keeps the browser from submitting the form", async () => {
        serve();
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);
        const form = button(/შენახვა/).closest("form")!;
        const submit = createEvent.submit(form);

        fireEvent(form, submit);

        expect(submit.defaultPrevented).toBe(true);
    });

    it("sends nothing when a locked order is submitted", async () => {
        const calls = serve(salaryDayOrderData({ isLocked: true }));
        renderEditor("/salaryDayOrderEdit/7");
        await screen.findByText(savedTitle);

        fireEvent.submit(field("დარიცხვის რიცხვი").closest("form")!);

        expect(changes(calls)).toEqual([]);
    });

    describe("while a change is running", () => {
        const spinner = (element: HTMLElement) => element.querySelector(".spinner-border");

        // the changes reply in turn; a missing reply never arrives
        function serveInTurn(...replies: FetchReply[]) {
            return mockFetch((call) => {
                if (call.method === "GET") return { status: 200, body: salaryDayOrderData() };
                return replies.shift() ?? new Promise<FetchReply>(() => undefined);
            });
        }

        const refused: FetchReply = { status: 409, body: { title: "Taken", detail: "refused", status: 409 } };

        it.each([
            ["creating", "/salaryDayOrderEdit", /შექმნა/],
            ["saving", "/salaryDayOrderEdit/7", /შენახვა/],
        ])("shows the spinner on the button while %s", async (_, url, name) => {
            serveInTurn();
            renderEditor(url);
            await screen.findByText(/ხელფასის დარიცხვის რიცხვის ბრძანება/);
            typeNew("5");
            expect(button(name)).toBeEnabled();
            expect(spinner(button(name))).toBeNull();

            fireEvent.click(button(name));

            await waitFor(() => expect(button(name)).toBeDisabled());
            expect(spinner(button(name))).not.toBeNull();
        });

        it("shows the spinner only on the delete button while deleting", async () => {
            serveInTurn();
            renderEditor("/salaryDayOrderEdit/7");
            await screen.findByText(savedTitle);
            expect(spinner(button(/წაშლა/))).toBeNull();

            fireEvent.click(button(/წაშლა/));
            fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

            expect(button(/წაშლა/)).toBeDisabled();
            expect(spinner(button(/წაშლა/))).not.toBeNull();
            expect(spinner(button(/შენახვა/))).toBeNull();
        });

        it("clears the old error when saving again", async () => {
            serveInTurn(refused);
            renderEditor("/salaryDayOrderEdit/7");
            await screen.findByText(savedTitle);
            fireEvent.click(button(/შენახვა/));
            await screen.findByText("refused");

            fireEvent.click(button(/შენახვა/));

            await waitFor(() => expect(screen.queryByText("refused")).not.toBeInTheDocument());
        });

        it("clears the old error when deleting again", async () => {
            serveInTurn(refused);
            renderEditor("/salaryDayOrderEdit/7");
            await screen.findByText(savedTitle);
            fireEvent.click(button(/შენახვა/));
            await screen.findByText("refused");

            fireEvent.click(button(/წაშლა/));
            fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

            await waitFor(() => expect(screen.queryByText("refused")).not.toBeInTheDocument());
        });
    });

    it("clears an old mutation error when it opens", async () => {
        serve();
        const store = createSalaryOrdersStore();
        store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "old error" }]));
        renderSalaryOrdersOnRoute(<SalaryDayOrderEdit />, store, "/salaryDayOrderEdit", "/salaryDayOrderEdit");

        await screen.findByText("ახალი ხელფასის დარიცხვის რიცხვის ბრძანება");

        await waitFor(() => expect(store.getState().alertState.alert[EAlertKind.ApiMutation] ?? []).toHaveLength(0));
    });

    // the form is filled once per order, but another order opened in the same editor is loaded
    it("fills the form again and drops the old error when another order is opened", async () => {
        mockFetch((call) => {
            if (call.method !== "GET") return { status: 409, body: { title: "Taken", detail: "refused", status: 409 } };
            return {
                status: 200,
                body: call.url.endsWith("/8")
                    ? salaryDayOrderData({ id: 8, number: "26.8", salaryDay: 9 })
                    : salaryDayOrderData(),
            };
        });
        render(
            <Provider store={createSalaryOrdersStore()}>
                <MemoryRouter initialEntries={["/salaryDayOrderEdit/7"]}>
                    <Routes>
                        <Route path="/salaryDayOrderEdit/:orderId" element={<SalaryDayOrderEdit />} />
                    </Routes>
                    <Link to="/salaryDayOrderEdit/8">next</Link>
                </MemoryRouter>
            </Provider>
        );
        await screen.findByText(savedTitle);
        fireEvent.change(field("დარიცხვის რიცხვი"), { target: { value: "3" } });
        fireEvent.click(button(/შენახვა/));
        await screen.findByText("refused");

        fireEvent.click(screen.getByText("next"));

        expect(await screen.findByText("ხელფასის დარიცხვის რიცხვის ბრძანება № 26.8")).toBeInTheDocument();
        expect(field("დარიცხვის რიცხვი")).toHaveValue(9);
        expect(screen.queryByText("refused")).not.toBeInTheDocument();
    });

    it("waits while the menu loads", () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit/7", "loading");

        expect(screen.getByText("მიმდინარეობს ჩატვირთვა...")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("does not load without the right", async () => {
        const calls = serve();
        renderEditor("/salaryDayOrderEdit/7", "withoutRight");

        expect(await screen.findByText("ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        mockFetch(() => ({ status: 404, body: { title: "NotFound", detail: "no order", status: 404 } }));
        renderEditor("/salaryDayOrderEdit/7");

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
