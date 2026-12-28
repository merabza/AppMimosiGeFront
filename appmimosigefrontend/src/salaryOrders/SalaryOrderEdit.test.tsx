//SalaryOrderEdit.test.tsx

import { createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import type { ISalaryOrder } from "../redux/types/salaryOrdersTypes";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, type FetchCall, type FetchReply } from "../testUtils/testStore";
import {
    createSalaryOrdersStore,
    renderSalaryOrdersOnRoute,
    salaryOrderData,
    salaryOrderLookups,
    tuitionOrderData,
} from "../testUtils/salaryOrdersTestStore";
import SalaryOrderEdit from "./SalaryOrderEdit";

afterEach(() => {
    vi.restoreAllMocks();
});

type ChangeReply = (call: FetchCall) => FetchReply | Promise<FetchReply>;

//GET-ები: ცნობარები და ბრძანება; ცვლილებები change-ით
function serve(order: ISalaryOrder = salaryOrderData(), change: ChangeReply = () => ({ status: 200, body: 15 })) {
    return mockFetch((call) => {
        if (call.method === "GET")
            return { status: 200, body: call.url.endsWith("/formlookups") ? salaryOrderLookups : order };
        return change(call);
    });
}

function renderEditor(url: string, menu: MenuState = "withRight") {
    const store = createSalaryOrdersStore(menu);
    renderSalaryOrdersOnRoute(
        <SalaryOrderEdit />,
        store,
        url.startsWith("/salaryOrderEdit/") ? "/salaryOrderEdit/:orderId" : "/salaryOrderEdit",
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
const optionValues = (label: string) =>
    Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.value);
const amounts = () =>
    ["დარიცხული", "თანხა", "საპენსიო 2%", "საშემოსავლო", "ხელზე ასაღები"].map((l) => field(l).value);
const markedDays = () =>
    within(screen.getByRole("group", { name: "სამუშაო დღეები" }))
        .getAllByRole("checkbox")
        .filter((box) => (box as HTMLInputElement).checked)
        .map((box) => (box as HTMLInputElement).labels![0].textContent);
const roundingNote = /შეყვანილი თანხა უწყისის დამრგვალებაზე გასწორდა/;

//blur-ს მნიშვნელობა არ გადაეცემა: სხვაგვარად React ბოლოს onChange-საც უშვებს და გამოთვლილ თანხას აკრეფილით ცვლის
function typeAmount(label: string, value: string) {
    fireEvent.change(field(label), { target: { value } });
    fireEvent.blur(field(label));
}

describe("SalaryOrderEdit", () => {
    describe("a new assignment", () => {
        it("offers the employees except individual entrepreneurs and waits for one before the amounts", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=1");

            expect(await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება")).toBeInTheDocument();
            expect(optionValues("თანამშრომელი")).toEqual(["", "1", "5"]);
            expect(optionValues("ხელფასის სახე")).toEqual(["", "2", "8"]);
            expect(field("დარიცხული")).toBeDisabled();
            expect(screen.getByText("ჯერ თანამშრომელი აირჩიეთ")).toBeInTheDocument();
            expect(button(/შექმნა/)).toBeDisabled();
            expect(screen.queryByRole("button", { name: /წაშლა/ })).not.toBeInTheDocument();
            expect(screen.queryByRole("link", { name: /ბეჭდვის ფორმა/ })).not.toBeInTheDocument();
            expect(calls.map((c) => c.url.split("/api/v1")[1])).toEqual(["/salaryorders/formlookups"]);
        });

        it("opens the amounts once an employee is chosen", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });

            expect(field("დარიცხული")).toBeEnabled();
            expect(screen.queryByText("ჯერ თანამშრომელი აირჩიეთ")).not.toBeInTheDocument();
            expect(screen.queryByText(roundingNote)).not.toBeInTheDocument();
        });

        //D225: საპენსიოში ჩართულს 1000 ხელზე ვერ ექნება: 1000 / 0.98 → N 1022
        it("fills every amount from the one typed and rounds it to the statement grid", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            typeAmount("ხელზე ასაღები", "1000");

            expect(amounts()).toEqual(["1277.50", "1022.00", "25.55", "250.39", "1001.56"]);
            expect(screen.getByText(roundingNote)).toBeInTheDocument();
        });

        it("does not mention the rounding when the amount is already on the grid", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            typeAmount("დარიცხული", "1250");

            expect(amounts()).toEqual(["1250.00", "1000.00", "25.00", "245.00", "980.00"]);
            expect(screen.queryByText(roundingNote)).not.toBeInTheDocument();
        });

        //„თანხა“ (საპენსიოს გარეშე) საპენსიოში ჩართულისთვის 2-ის ჯერადამდე მრგვალდება: 1001 → 1002
        it("fills every amount from the amount without pension", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });

            typeAmount("თანხა", "1001");

            expect(amounts()).toEqual(["1252.50", "1002.00", "25.05", "245.49", "981.96"]);
            expect(screen.getByText(roundingNote)).toBeInTheDocument();

            typeAmount("თანხა", "1000");

            expect(amounts()).toEqual(["1250.00", "1000.00", "25.00", "245.00", "980.00"]);
            expect(screen.queryByText(roundingNote)).not.toBeInTheDocument();
        });

        it("has no pension for an employee outside the pension scheme", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "5" } });
            typeAmount("დარიცხული", "1000");

            expect(field("საპენსიო 2%")).toBeDisabled();
            expect(amounts()).toEqual(["1000.00", "800.00", "0.00", "200.00", "800.00"]);
        });

        it("recalculates from the gross when another employee is chosen", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            typeAmount("დარიცხული", "1250");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "5" } });

            expect(amounts()).toEqual(["1250.00", "1000.00", "0.00", "250.00", "1000.00"]);
        });

        it("ignores an amount that cannot be computed", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });

            typeAmount("დარიცხული", "0");

            expect(amounts()).toEqual(["0", "", "", "", ""]);
            expect(button(/შექმნა/)).toBeDisabled();
        });

        it("creates the order with the gross and opens it in place of the new form", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");

            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            fireEvent.change(field("ხელფასის სახე"), { target: { value: "8" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2026-12-01" } });
            typeAmount("ხელზე ასაღები", "1000");
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(location()).toBe("/salaryOrderEdit/15"));
            expect(changes(calls)).toEqual([
                [
                    "POST",
                    "/salaryorders",
                    {
                        orderType: 1,
                        orderDate: "2026-12-01",
                        teacherContractId: 1,
                        salaryPartTypeId: 8,
                        grossAmount: 1277.5,
                        workingWeekDayIds: [1, 2, 3, 4, 5],
                        assignmentOrderId: null,
                    },
                ],
            ]);
            fireEvent.click(screen.getByRole("button", { name: "test back" }));
            await waitFor(() => expect(location()).toBe("/salaryOrders"));
        });

        //AppMimosiGe#16: შაბათ-კვირის გარდა ყველა დღე მონიშნულია, ოპერატორს შეუძლია შეცვალოს
        it("marks Monday to Friday and sends the days the operator leaves", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            expect(markedDays()).toEqual(["ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი"]);
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            fireEvent.change(field("ხელფასის სახე"), { target: { value: "8" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2026-12-01" } });
            typeAmount("დარიცხული", "1250");

            fireEvent.click(field("კვირა"));
            fireEvent.click(field("ორშაბათი"));
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0][2]).toMatchObject({ workingWeekDayIds: [2, 3, 4, 5, 7] });
        });

        it("cannot be created without a working day", async () => {
            serve();
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            fireEvent.change(field("ხელფასის სახე"), { target: { value: "8" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2026-12-01" } });
            typeAmount("დარიცხული", "1250");
            expect(button(/შექმნა/)).toBeEnabled();
            expect(screen.getByText("არასრული თვის ხელფასი ამ დღეების მიხედვით ითვლება")).toBeInTheDocument();

            for (const day of markedDays()) fireEvent.click(field(day!));

            expect(button(/შექმნა/)).toBeDisabled();
            expect(screen.getByText("ერთი სამუშაო დღე მაინც მონიშნეთ")).toBeInTheDocument();
            fireEvent.click(field("შაბათი"));
            expect(button(/შექმნა/)).toBeEnabled();
        });

        it("shows a server error and stays", async () => {
            serve(salaryOrderData(), () => ({
                status: 400,
                body: { title: "OrderDateBeforeContract", detail: "ხელფასი კონტრაქტის თარიღამდე ვერ დაინიშნება", status: 400 },
            }));
            renderEditor("/salaryOrderEdit?orderType=1");
            await screen.findByText("ახალი ხელფასის დანიშვნის ბრძანება");
            fireEvent.change(field("თანამშრომელი"), { target: { value: "1" } });
            fireEvent.change(field("ხელფასის სახე"), { target: { value: "8" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2026-08-01" } });
            typeAmount("დარიცხული", "1250");

            fireEvent.click(button(/შექმნა/));

            expect(await screen.findByText(/ხელფასი კონტრაქტის თარიღამდე ვერ დაინიშნება/)).toBeInTheDocument();
            expect(location()).toBe("/salaryOrderEdit?orderType=1");
        });
    });

    describe("a new removal", () => {
        it("offers only the assignments without a removal and sends the chosen one", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=2");
            expect(await screen.findByText("ახალი ხელფასის მოხსნის ბრძანება")).toBeInTheDocument();

            expect(optionValues("მოსახსნელი დანიშვნა")).toEqual(["", "12"]);
            expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
            expect(screen.getByText("პირველი დღე ხელფასის გარეშე")).toBeInTheDocument();
            fireEvent.change(field("მოსახსნელი დანიშვნა"), { target: { value: "12" } });
            fireEvent.change(field("მოხსნის თარიღი"), { target: { value: "2027-01-01" } });
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(location()).toBe("/salaryOrderEdit/15"));
            expect(changes(calls)).toEqual([
                [
                    "POST",
                    "/salaryorders",
                    {
                        orderType: 2,
                        orderDate: "2027-01-01",
                        teacherContractId: null,
                        salaryPartTypeId: null,
                        grossAmount: null,
                        workingWeekDayIds: null,
                        assignmentOrderId: 12,
                    },
                ],
            ]);
        });
    });

    //AppMimosiGe#14
    describe("a tuition order", () => {
        const student = () => field("მოსწავლე (კონტრაქტი)");

        it("offers every employee and creates the order with the chosen student", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=3");
            expect(
                await screen.findByText("ახალი სწავლის საფასურის ხელფასიდან დაკავების ბრძანება")
            ).toBeInTheDocument();
            expect(optionValues("თანამშრომელი")).toEqual(["", "1", "5", "7"]);
            expect(screen.queryByLabelText("დარიცხული")).not.toBeInTheDocument();
            expect(button(/შექმნა/)).toBeDisabled();

            fireEvent.change(field("თანამშრომელი"), { target: { value: "7" } });
            fireEvent.focus(student());
            fireEvent.change(student(), { target: { value: "delta" } });
            fireEvent.mouseDown(await screen.findByText("Delta Dea / S6.01"));
            fireEvent.change(field("გააქტიურების თარიღი"), { target: { value: "2026-12-01" } });
            fireEvent.change(field("დაფინანსების პროცენტი"), { target: { value: "101" } });
            expect(screen.getByText("0-დან 100-მდე, არაუმეტეს 2 ათწილადით")).toBeInTheDocument();
            expect(button(/შექმნა/)).toBeDisabled();
            fireEvent.change(field("დაფინანსების პროცენტი"), { target: { value: "50" } });
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(location()).toBe("/salaryOrderEdit/15"));
            expect(changes(calls)).toEqual([
                [
                    "POST",
                    "/salaryorders",
                    {
                        orderType: 3,
                        orderDate: "2026-12-01",
                        teacherContractId: 7,
                        salaryPartTypeId: null,
                        grossAmount: null,
                        workingWeekDayIds: null,
                        assignmentOrderId: null,
                        studentContractId: 60,
                        fundingPercent: 50,
                        endDate: null,
                    },
                ],
            ]);
        });

        it("clears the student when another year is chosen", async () => {
            serve(tuitionOrderData());
            renderEditor("/salaryOrderEdit/30");
            await screen.findByText("სწავლის საფასურის ხელფასიდან დაკავების ბრძანება № 26.30");
            expect(student().value).toBe("Delta Dea / S6.01");

            fireEvent.change(field("მოსწავლე (კონტრაქტი): სასწავლო წელი"), { target: { value: "10" } });

            expect(student().value).toBe("");
            expect(button(/შენახვა/)).toBeDisabled();
        });

        it("explains a wrong percent and accepts a valid or an empty one without the message", async () => {
            const wrongPercent = "0-დან 100-მდე, არაუმეტეს 2 ათწილადით";
            serve(tuitionOrderData());
            renderEditor("/salaryOrderEdit/30");
            await screen.findByText("სწავლის საფასურის ხელფასიდან დაკავების ბრძანება № 26.30");
            expect(screen.queryByText(wrongPercent)).not.toBeInTheDocument();

            fireEvent.change(field("დაფინანსების პროცენტი"), { target: { value: "101" } });
            expect(screen.getByText(wrongPercent)).toBeInTheDocument();
            expect(button(/შენახვა/)).toBeDisabled();

            fireEvent.change(field("დაფინანსების პროცენტი"), { target: { value: "" } });
            expect(screen.queryByText(wrongPercent)).not.toBeInTheDocument();
            expect(button(/შენახვა/)).toBeDisabled();
        });

        it("opens without any student contract", async () => {
            mockFetch(() => ({ status: 200, body: { ...salaryOrderLookups, students: [] } }));
            renderEditor("/salaryOrderEdit?orderType=3");

            expect(
                await screen.findByText("ახალი სწავლის საფასურის ხელფასიდან დაკავების ბრძანება")
            ).toBeInTheDocument();
            expect(field("მოსწავლე (კონტრაქტი): სასწავლო წელი").value).toBe("");
        });

        //გაცემული ხელფასის ბრძანებას მხოლოდ დასრულების თარიღი ეცვლება
        it("lets a locked order get only its end date", async () => {
            const calls = serve(tuitionOrderData({ isLocked: true }), () => ({ status: 200 }));
            renderEditor("/salaryOrderEdit/30");
            await screen.findByText("სწავლის საფასურის ხელფასიდან დაკავების ბრძანება № 26.30");

            expect(screen.getByText(/მხოლოდ დასრულების თარიღი ეცვლება/)).toBeInTheDocument();
            for (const label of ["თანამშრომელი", "გააქტიურების თარიღი", "დაფინანსების პროცენტი"])
                expect(field(label)).toBeDisabled();
            expect(student()).toBeDisabled();
            expect(screen.queryByRole("button", { name: /წაშლა/ })).not.toBeInTheDocument();
            fireEvent.change(field("დასრულების თარიღი"), { target: { value: "2027-05-31" } });
            fireEvent.click(button(/შენახვა/));

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0][2]).toMatchObject({ studentContractId: 60, fundingPercent: 50, endDate: "2027-05-31" });
        });
    });

    //AppMimosiGe#17
    describe("a tax-free minimum order", () => {
        const request = {
            orderDate: "2027-01-01",
            teacherContractId: 5,
            salaryPartTypeId: null,
            grossAmount: null,
            workingWeekDayIds: null,
            assignmentOrderId: null,
        };

        it("is created with the employee, the date and the year amount", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=4");
            expect(await screen.findByText("ახალი დაუბეგრავი მინიმუმის ბრძანება")).toBeInTheDocument();
            expect(optionValues("თანამშრომელი")).toEqual(["", "1", "5"]);

            fireEvent.change(field("თანამშრომელი"), { target: { value: "5" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2027-01-01" } });
            expect(button(/შექმნა/)).toBeDisabled();
            fireEvent.change(field("წლიური დაუბეგრავი თანხა"), { target: { value: "0" } });
            expect(screen.getByText("დადებითი თანხა, არაუმეტეს 2 ათწილადით")).toBeInTheDocument();
            expect(button(/შექმნა/)).toBeDisabled();
            fireEvent.change(field("წლიური დაუბეგრავი თანხა"), { target: { value: "6000" } });
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(location()).toBe("/salaryOrderEdit/15"));
            expect(changes(calls)).toEqual([["POST", "/salaryorders", { ...request, orderType: 4, taxFreeAmount: 6000 }]]);
        });

        it("explains only a wrong amount, not an empty or a valid one", async () => {
            const wrongAmount = "დადებითი თანხა, არაუმეტეს 2 ათწილადით";
            serve();
            renderEditor("/salaryOrderEdit?orderType=4");
            await screen.findByText("ახალი დაუბეგრავი მინიმუმის ბრძანება");
            expect(screen.queryByText(wrongAmount)).not.toBeInTheDocument();
            expect(screen.getByText(/თანამშრომლის ყველა კონტრაქტით/)).toBeInTheDocument();

            fireEvent.change(field("წლიური დაუბეგრავი თანხა"), { target: { value: "10.001" } });
            expect(screen.getByText(wrongAmount)).toBeInTheDocument();

            fireEvent.change(field("წლიური დაუბეგრავი თანხა"), { target: { value: "6000" } });
            expect(screen.queryByText(wrongAmount)).not.toBeInTheDocument();
        });

        it("is cancelled without an amount", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit?orderType=5");
            expect(await screen.findByText("ახალი დაუბეგრავი მინიმუმის გაუქმების ბრძანება")).toBeInTheDocument();
            expect(screen.queryByLabelText("წლიური დაუბეგრავი თანხა")).not.toBeInTheDocument();
            expect(screen.getByText(/სრულად დაიბეგრება/)).toBeInTheDocument();

            fireEvent.change(field("თანამშრომელი"), { target: { value: "5" } });
            fireEvent.change(field("ამოქმედების თარიღი"), { target: { value: "2027-01-01" } });
            fireEvent.click(button(/შექმნა/));

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0][2]).toEqual({ ...request, orderType: 5, taxFreeAmount: null });
        });

        it("is only read once its salary is paid", async () => {
            serve(salaryOrderData({ id: 40, orderType: 4, number: "27.1", taxFreeAmount: 6000, isLocked: true }));
            renderEditor("/salaryOrderEdit/40");

            expect(await screen.findByText("დაუბეგრავი მინიმუმის ბრძანება № 27.1")).toBeInTheDocument();
            expect(field("წლიური დაუბეგრავი თანხა").value).toBe("6000.00");
            expect(field("წლიური დაუბეგრავი თანხა")).toBeDisabled();
            expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
        });
    });

    it("refuses an unknown order type in the address", async () => {
        serve();
        renderEditor("/salaryOrderEdit?orderType=6");

        expect(await screen.findByText("ბრძანების სახე არასწორია")).toBeInTheDocument();
    });

    describe("a saved order", () => {
        it("fills the form and links its print form in a new tab", async () => {
            serve();
            renderEditor("/salaryOrderEdit/12");

            expect(await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12")).toBeInTheDocument();
            expect(field("თანამშრომელი").value).toBe("1");
            expect(field("ხელფასის სახე").value).toBe("8");
            expect(field("ამოქმედების თარიღი")).toHaveValue("01.12.2026");
            expect(amounts()).toEqual(["1250.00", "1000.00", "25.00", "245.00", "980.00"]);
            expect(markedDays()).toEqual(["ორშაბათი", "ოთხშაბათი", "შაბათი"]);
            const print = screen.getByRole("link", { name: /ბეჭდვის ფორმა/ });
            expect(print).toHaveAttribute("href", "/salaryOrderPrint/12");
            expect(print).toHaveAttribute("target", "_blank");
        });

        it("saves the changes", async () => {
            const calls = serve(salaryOrderData(), () => ({ status: 200 }));
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            typeAmount("დარიცხული", "2500");
            fireEvent.click(button(/შენახვა/));

            await waitFor(() =>
                expect(changes(calls)).toEqual([
                    [
                        "PUT",
                        "/salaryorders/12",
                        {
                            orderType: 1,
                            orderDate: "2026-12-01",
                            teacherContractId: 1,
                            salaryPartTypeId: 8,
                            grossAmount: 2500,
                            workingWeekDayIds: [1, 3, 6],
                            assignmentOrderId: null,
                        },
                    ],
                ])
            );
            expect(location()).toBe("/salaryOrderEdit/12");
        });

        it("asks before deleting and goes back to the list", async () => {
            const calls = serve(salaryOrderData(), () => ({ status: 200 }));
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            fireEvent.click(button(/წაშლა/));
            expect(
                await screen.findByText(
                    "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.12? ნომერი თავიდან აღარ გაიცემა"
                )
            ).toBeInTheDocument();
            fireEvent.click(screen.getByRole("button", { name: "დიახ" }));

            await waitFor(() => expect(location()).toBe("/salaryOrders"));
            expect(changes(calls)).toEqual([["DELETE", "/salaryorders/12", undefined]]);
            //წაშლილი ბრძანება თავიდან აღარ იტვირთება: 404 სიის ადგილას ჩატვირთვის შეცდომას აჩვენებდა
            expect(calls.filter((c) => c.method === "GET" && c.url.endsWith("/salaryorders/12"))).toHaveLength(1);
        });

        it("deletes nothing when the question is answered with no", async () => {
            const calls = serve();
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");
            expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

            fireEvent.click(button(/წაშლა/));
            fireEvent.click(await screen.findByRole("button", { name: "არა" }));

            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            expect(changes(calls)).toEqual([]);
            expect(location()).toBe("/salaryOrderEdit/12");
        });

        it("keeps a refused deletion on the page with its error", async () => {
            serve(salaryOrderData(), () => ({
                status: 409,
                body: { title: "OrderIsLocked", detail: "ხელფასი უკვე გაცემულია", status: 409 },
            }));
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            fireEvent.click(button(/წაშლა/));
            fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

            expect(await screen.findByText(/ხელფასი უკვე გაცემულია/)).toBeInTheDocument();
            expect(location()).toBe("/salaryOrderEdit/12");
        });

        //D230: ბრძანებით დათვლილი ხელფასი გაცემულია
        it("is read-only when its salary is already paid", async () => {
            serve(salaryOrderData({ isLocked: true }));
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            expect(
                screen.getByText("ამ ბრძანებით დათვლილი ხელფასი უკვე გაცემულია: ბრძანება აღარ იცვლება და აღარ იშლება")
            ).toBeInTheDocument();
            expect(field("დარიცხული").matches(":disabled")).toBe(true);
            expect(field("თანამშრომელი").matches(":disabled")).toBe(true);
            expect(field("ორშაბათი").matches(":disabled")).toBe(true);
            expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: /წაშლა/ })).not.toBeInTheDocument();
            expect(screen.getByRole("link", { name: /ბეჭდვის ფორმა/ })).toBeInTheDocument();
        });

        //D223: მოხსნილი დანიშვნა მოხსნის წაშლამდე არ იცვლება
        it("is read-only when the assignment has a removal", async () => {
            serve(salaryOrderData({ removalOrderId: 14 }));
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            expect(
                screen.getByText(
                    "დანიშვნას მოხსნის ბრძანება აქვს: ის აღარ იცვლება და აღარ იშლება, სანამ მოხსნა არ წაიშლება"
                )
            ).toBeInTheDocument();
            expect(field("დარიცხული").matches(":disabled")).toBe(true);
            expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
        });

        it("mentions only the paid salary when the assignment also has a removal", async () => {
            serve(salaryOrderData({ removalOrderId: 14, isLocked: true }));
            renderEditor("/salaryOrderEdit/12");

            expect(await screen.findByText(/ბრძანება აღარ იცვლება და აღარ იშლება/)).toBeInTheDocument();
            expect(screen.queryByText(/დანიშვნას მოხსნის ბრძანება აქვს/)).not.toBeInTheDocument();
        });

        it("does not mention a removal when there is none", async () => {
            serve();
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            expect(screen.queryByText(/დანიშვნას მოხსნის ბრძანება აქვს/)).not.toBeInTheDocument();
        });

        it("offers a removal its own assignment next to the free ones", async () => {
            serve(
                salaryOrderData({
                    id: 9,
                    orderType: 2,
                    number: "26.9",
                    orderDate: "2026-12-15T00:00:00",
                    teacherContractId: 5,
                    assignmentOrderId: 7,
                    salaryPartTypeId: null,
                    grossAmount: null,
                    pension2: null,
                    incomeTax: null,
                    netAmount: null,
                })
            );
            renderEditor("/salaryOrderEdit/9");

            expect(await screen.findByText("ხელფასის მოხსნის ბრძანება № 26.9")).toBeInTheDocument();
            expect(optionValues("მოსახსნელი დანიშვნა")).toEqual(["", "12", "7"]);
            expect(field("მოსახსნელი დანიშვნა").value).toBe("7");
            expect(field("მოხსნის თარიღი")).toHaveValue("15.12.2026");
        });

        it("keeps the browser from submitting the form", async () => {
            serve();
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");
            const form = button(/შენახვა/).closest("form")!;
            const submit = createEvent.submit(form);

            fireEvent(form, submit);

            expect(submit.defaultPrevented).toBe(true);
        });

        it("clears an old mutation error when it opens", async () => {
            serve();
            const store = createSalaryOrdersStore();
            store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "old error" }]));
            renderSalaryOrdersOnRoute(<SalaryOrderEdit />, store, "/salaryOrderEdit/:orderId", "/salaryOrderEdit/12");

            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            await waitFor(() => expect(store.getState().alertState.alert.ApiMutation ?? []).toEqual([]));
        });

        describe("while a change is running", () => {
            const spinner = (element: HTMLElement) => element.querySelector(".spinner-border");

            // the first change is refused when asked to; every other one never ends
            async function openOrder(refuseFirst = false) {
                let refuse = refuseFirst;
                serve(salaryOrderData(), () => {
                    if (!refuse) return new Promise<FetchReply>(() => undefined);
                    refuse = false;
                    return { status: 409, body: { title: "Taken", detail: "refused", status: 409 } };
                });
                renderEditor("/salaryOrderEdit/12");
                await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");
            }

            it("shows the spinner only on the save button while saving", async () => {
                await openOrder();
                expect(button(/შენახვა/)).toBeEnabled();
                expect(spinner(button(/შენახვა/))).toBeNull();

                fireEvent.click(button(/შენახვა/));

                await waitFor(() => expect(button(/შენახვა/)).toBeDisabled());
                expect(spinner(button(/შენახვა/))).not.toBeNull();
                expect(spinner(button(/წაშლა/))).toBeNull();
            });

            it("shows the spinner only on the delete button while deleting", async () => {
                await openOrder();
                expect(spinner(button(/წაშლა/))).toBeNull();

                fireEvent.click(button(/წაშლა/));
                fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));
                await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

                expect(button(/წაშლა/)).toBeDisabled();
                expect(spinner(button(/წაშლა/))).not.toBeNull();
                expect(spinner(button(/შენახვა/))).toBeNull();
            });

            it("clears the old error when saving again", async () => {
                await openOrder(true);
                fireEvent.click(button(/შენახვა/));
                await screen.findByText("refused");

                fireEvent.click(button(/შენახვა/));

                await waitFor(() => expect(screen.queryByText("refused")).not.toBeInTheDocument());
            });

            it("clears the old error when deleting", async () => {
                await openOrder(true);
                fireEvent.click(button(/შენახვა/));
                await screen.findByText("refused");

                fireEvent.click(button(/წაშლა/));
                fireEvent.click(await screen.findByRole("button", { name: "დიახ" }));

                await waitFor(() => expect(screen.queryByText("refused")).not.toBeInTheDocument());
            });
        });

        it("closes to the list", async () => {
            serve();
            renderEditor("/salaryOrderEdit/12");
            await screen.findByText("ხელფასის დანიშვნის ბრძანება № 26.12");

            fireEvent.click(button(/დახურვა/));

            await waitFor(() => expect(location()).toBe("/salaryOrders"));
        });
    });

    it("does not load without the right", async () => {
        const calls = serve();
        renderEditor("/salaryOrderEdit/12", "withoutRight");

        expect(await screen.findByText("ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        mockFetch(() => ({ status: 500, body: { title: "Boom", detail: "server failed", status: 500 } }));
        renderEditor("/salaryOrderEdit/12");

        //5xx-ის დეტალს carcass-ი არ აჩვენებს, მხოლოდ ზოგად „სერვერის შეცდომას“
        const problem = await screen.findByText("ჩატვირთვის პრობლემა");
        expect(within(problem.parentElement!).getAllByText("სერვერის შეცდომა").length).toBeGreaterThan(0);
    });
});
