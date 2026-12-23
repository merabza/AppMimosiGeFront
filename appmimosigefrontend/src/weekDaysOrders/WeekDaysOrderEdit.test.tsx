//WeekDaysOrderEdit.test.tsx

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import type { IWeekDaysOrder } from "../redux/types/weekDaysOrdersTypes";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, type FetchCall, type FetchReply } from "../testUtils/testStore";
import {
    createWeekDaysOrdersStore,
    orderDays,
    renderWeekDaysOrdersOnRoute,
    weekDaysOrderData,
} from "../testUtils/weekDaysOrdersTestStore";
import WeekDaysOrderEdit from "./WeekDaysOrderEdit";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(order: IWeekDaysOrder = weekDaysOrderData(), change: FetchReply = { status: 200, body: 12 }) {
    return mockFetch((call) => (call.method === "GET" ? { status: 200, body: order } : change));
}

function renderEditor(url: string, menu: MenuState = "withRight") {
    renderWeekDaysOrdersOnRoute(
        <WeekDaysOrderEdit />,
        createWeekDaysOrdersStore(menu),
        url === "/weekDaysOrderEdit" ? "/weekDaysOrderEdit" : "/weekDaysOrderEdit/:orderId",
        "/weekDaysOrders",
        url
    );
}

const changes = (calls: FetchCall[]) =>
    calls.filter((c) => c.method !== "GET").map((c) => [c.method, c.url.split("/api/v1")[1], c.body]);
const location = () => screen.getByTestId("location").textContent;
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const button = (name: RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

const spinner = (name: RegExp) => button(name).querySelector(".spinner-border");
const pending = () => new Promise<FetchReply>(() => {});
const rejected: FetchReply = { status: 409, body: { title: "Rejected", detail: "უარი", status: 409 } };

function typeDate(value: string) {
    fireEvent.change(field("ამოქმედების თარიღი"), { target: { value } });
    fireEvent.blur(field("ამოქმედების თარიღი"));
}

describe("WeekDaysOrderEdit", () => {
    it("creates an order with the marked days and opens it", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit");

        expect(await screen.findByText("ახალი კვირის დღეების ბრძანება")).toBeInTheDocument();
        expect(screen.getAllByRole("checkbox")).toHaveLength(14);
        expect(field("კვირა: ოფიციალური დასვენება")).toBeChecked();
        expect(field("შაბათი: ჩვენი დასვენება")).not.toBeChecked();
        expect(button(/შექმნა/)).toBeDisabled();
        typeDate("01.01.2027");
        fireEvent.click(field("შაბათი: ჩვენი დასვენება"));
        fireEvent.click(button(/შექმნა/));

        await waitFor(() => expect(location()).toBe("/weekDaysOrderEdit/12"));
        expect(changes(calls)).toEqual([
            ["POST", "/weekdaysorders", { effectiveDate: "2027-01-01", days: orderDays }],
        ]);
    });

    it("needs a working day", async () => {
        serve();
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        const warning = "ცენტრისთვის კვირის ერთი დღე მაინც სამუშაო უნდა იყოს";
        expect(screen.queryByText(warning)).not.toBeInTheDocument();

        for (const day of ["ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი"])
            fireEvent.click(field(`${day}: ჩვენი დასვენება`));

        expect(screen.getByText(warning)).toBeInTheDocument();
        expect(button(/შენახვა/)).toBeDisabled();
    });

    it("saves the changes of an order", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        expect(field("ამოქმედების თარიღი").value).toBe("01.01.2027");
        expect(screen.getByRole("link", { name: /ბეჭდვის ფორმა/ })).toHaveAttribute("href", "/weekDaysOrderPrint/12");

        fireEvent.click(field("შაბათი: ოფიციალური დასვენება"));
        fireEvent.click(button(/შენახვა/));

        await waitFor(() => expect(changes(calls)).toHaveLength(1));
        expect(changes(calls)[0]).toEqual([
            "PUT",
            "/weekdaysorders/12",
            { effectiveDate: "2027-01-01", days: orderDays.map((d) => (d.weekDayId === 6 ? { ...d, isOfficial: true } : d)) },
        ]);
    });

    it("shows a rejected change and keeps what was typed", async () => {
        const detail = "ამ თარიღიდან კვირის დღეების სხვა ბრძანება უკვე მოქმედებს";
        serve(weekDaysOrderData(), { status: 409, body: { title: "EffectiveDateIsUsed", detail, status: 409 } });
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");

        typeDate("01.02.2027");
        fireEvent.click(button(/შენახვა/));

        expect(await screen.findByText(new RegExp(detail))).toBeInTheDocument();
        expect(field("ამოქმედების თარიღი").value).toBe("01.02.2027");

        //შეცვლილ ფორმას წინა შეცდომა აღარ ეხება
        typeDate("01.03.2027");
        await waitFor(() => expect(screen.queryByText(new RegExp(detail))).not.toBeInTheDocument());
    });

    it("deletes after a confirmation and returns to the list", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");

        fireEvent.click(button(/წაშლა/));
        expect(changes(calls)).toEqual([]);
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(location()).toBe("/weekDaysOrders"));
        expect(changes(calls)).toEqual([["DELETE", "/weekdaysorders/12", undefined]]);
        //წაშლილი ბრძანება თავიდან აღარ იტვირთება: 404 სიის ადგილას ჩატვირთვის შეცდომას აჩვენებდა
        expect(calls.filter((c) => c.method === "GET" && c.url.endsWith("/weekdaysorders/12"))).toHaveLength(1);
    });

    it("only shows a locked order", async () => {
        serve(weekDaysOrderData({ isLocked: true }));
        renderEditor("/weekDaysOrderEdit/12");

        expect(await screen.findByText(/ხელფასი უკვე გაცემულია/)).toBeInTheDocument();
        expect(field("ამოქმედების თარიღი")).toBeDisabled();
        expect(field("კვირა: ჩვენი დასვენება")).toBeDisabled();
        expect(screen.queryByRole("button", { name: /შენახვა|წაშლა/ })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: /ბეჭდვის ფორმა/ })).toBeInTheDocument();
    });

    it("closes to the list", async () => {
        serve();
        renderEditor("/weekDaysOrderEdit");
        await screen.findByText("ახალი კვირის დღეების ბრძანება");

        fireEvent.click(button(/დახურვა/));

        expect(location()).toBe("/weekDaysOrders");
    });

    it("heads the two marks of the days", async () => {
        serve();
        renderEditor("/weekDaysOrderEdit");
        await screen.findByText("ახალი კვირის დღეების ბრძანება");

        expect(Array.from(screen.getAllByRole("row")[0].children).map((th) => th.textContent)).toEqual([
            "კვირის დღე",
            "ოფიციალური დასვენება",
            "ჩვენი დასვენება",
        ]);
    });

    it("loads nothing for a new order", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit");
        await screen.findByText("ახალი კვირის დღეების ბრძანება");

        expect(calls).toHaveLength(0);
    });

    it("does not go back to the empty form after creating an order", async () => {
        serve();
        renderWeekDaysOrdersOnRoute(
            <WeekDaysOrderEdit />,
            createWeekDaysOrdersStore(),
            "/weekDaysOrderEdit",
            "/weekDaysOrders",
            "/weekDaysOrderEdit"
        );
        await screen.findByText("ახალი კვირის დღეების ბრძანება");
        typeDate("01.01.2027");
        fireEvent.click(button(/შექმნა/));
        await waitFor(() => expect(location()).toBe("/weekDaysOrderEdit/12"));

        fireEvent.click(button(/test back/));

        expect(location()).toBe("/weekDaysOrders");
    });

    it("keeps the browser from submitting the form itself", async () => {
        serve();
        renderEditor("/weekDaysOrderEdit");
        await screen.findByText("ახალი კვირის დღეების ბრძანება");

        expect(fireEvent.submit(button(/შექმნა/).closest("form")!)).toBe(false);
    });

    it("shows the saving as running", async () => {
        mockFetch((call) => (call.method === "GET" ? { status: 200, body: weekDaysOrderData() } : pending()));
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        expect(spinner(/შენახვა/)).toBeNull();

        fireEvent.click(button(/შენახვა/));

        await waitFor(() => expect(spinner(/შენახვა/)).not.toBeNull());
        expect(button(/შენახვა/)).toBeDisabled();
        expect(spinner(/წაშლა/)).toBeNull();
    });

    it("shows the deletion as running", async () => {
        mockFetch((call) => (call.method === "GET" ? { status: 200, body: weekDaysOrderData() } : pending()));
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        expect(spinner(/წაშლა/)).toBeNull();

        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(document.querySelectorAll(".btn-danger .spinner-border")).toHaveLength(1));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(button(/წაშლა/)).toBeDisabled();
    });

    it("keeps the order when the deletion is not confirmed", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "არა" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        expect(changes(calls)).toEqual([]);
        expect(location()).toBe("/weekDaysOrderEdit/12");
    });

    it("shows a refused deletion, which the next one clears", async () => {
        let deletions = 0;
        mockFetch((call) => {
            if (call.method === "GET") return { status: 200, body: weekDaysOrderData() };
            deletions += 1;
            return deletions === 1 ? rejected : pending();
        });
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));
        expect(await screen.findByText(/უარი/)).toBeInTheDocument();
        expect(location()).toBe("/weekDaysOrderEdit/12");
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

        fireEvent.click(button(/წაშლა/));
        fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(screen.queryByText(/უარი/)).not.toBeInTheDocument());
    });

    it("clears the error of the previous save when saving again", async () => {
        let saves = 0;
        mockFetch((call) => {
            if (call.method === "GET") return { status: 200, body: weekDaysOrderData() };
            saves += 1;
            return saves === 1 ? rejected : pending();
        });
        renderEditor("/weekDaysOrderEdit/12");
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        fireEvent.click(button(/შენახვა/));
        expect(await screen.findByText(/უარი/)).toBeInTheDocument();

        fireEvent.click(button(/შენახვა/));

        await waitFor(() => expect(screen.queryByText(/უარი/)).not.toBeInTheDocument());
    });

    it("opens without the error of another page", async () => {
        serve();
        const store = createWeekDaysOrdersStore();
        store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "ძველი შეცდომა" }]));
        renderWeekDaysOrdersOnRoute(<WeekDaysOrderEdit />, store, "/weekDaysOrderEdit", "/weekDaysOrderEdit");

        await screen.findByText("ახალი კვირის დღეების ბრძანება");

        await waitFor(() => expect(screen.queryByText(/ძველი შეცდომა/)).not.toBeInTheDocument());
    });

    it("fills the form anew when the address moves to another order", async () => {
        let answer13: (reply: FetchReply) => void = () => undefined;
        mockFetch((call) => {
            if (call.method !== "GET") return rejected;
            if (call.url.endsWith("/12")) return { status: 200, body: weekDaysOrderData() };
            return new Promise<FetchReply>((resolve) => (answer13 = resolve));
        });
        renderWeekDaysOrdersOnRoute(
            <WeekDaysOrderEdit />,
            createWeekDaysOrdersStore(),
            "/weekDaysOrderEdit/:orderId",
            "/weekDaysOrderEdit/13",
            "/weekDaysOrderEdit/12"
        );
        await screen.findByText("კვირის დღეების ბრძანება № 26.12");
        typeDate("01.02.2027");
        fireEvent.click(button(/შენახვა/));
        await screen.findByText(/უარი/);

        fireEvent.click(button(/test back/));

        //სანამ მეორე ბრძანება იტვირთება, პირველის ფორმა აღარ ჩანს
        await waitFor(() => expect(screen.queryByLabelText("ამოქმედების თარიღი")).not.toBeInTheDocument());
        answer13({
            status: 200,
            body: weekDaysOrderData({ id: 13, number: "26.13", effectiveDate: "2027-03-01T00:00:00" }),
        });
        expect(await screen.findByText("კვირის დღეების ბრძანება № 26.13")).toBeInTheDocument();
        expect(field("ამოქმედების თარიღი").value).toBe("01.03.2027");
        expect(screen.queryByText(/უარი/)).not.toBeInTheDocument();
    });

    it("does not open without the right", async () => {
        const calls = serve();
        renderEditor("/weekDaysOrderEdit/12", "withoutRight");

        expect(await screen.findByText("კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        mockFetch(() => ({ status: 404, body: { title: "NotFound", detail: "არ არის", status: 404 } }));
        renderEditor("/weekDaysOrderEdit/12");

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
