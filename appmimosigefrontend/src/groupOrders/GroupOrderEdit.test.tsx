//GroupOrderEdit.test.tsx

import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockFetch, testBaseUrl, type FetchCall, type FetchReply } from "../testUtils/testStore";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { createGroupOrdersStore, renderGroupOrdersOnRoute } from "../testUtils/groupOrdersTestStore";
import {
    addDays,
    baseLookups,
    createOrder,
    editLookupsFor,
    feesOrder,
    group1201,
    groupOrder,
    hoursOrder,
    initialOrder,
    nextWeek,
    nextWeekDay,
    removeOrder,
    scheduleOrder,
    today,
    tomorrow,
    yesterday,
} from "../testUtils/groupOrderEditTestData";
import type { IGroupOrder } from "../redux/types/groupOrdersTypes";
import { formatDate } from "../studentContracts/dateFormat";
import GroupOrderEdit from "./GroupOrderEdit";

const base = `${testBaseUrl}/grouporders`;

interface IServeOptions {
    orders?: IGroupOrder[];
    //the reply to POST, PUT and DELETE
    change?: FetchReply;
    //a reply to an editor lookups request; undefined answers it from the test data
    lookups?: (call: FetchCall) => FetchReply | undefined;
}

function serve(options: IServeOptions = {}): FetchCall[] {
    return mockFetch((call) => {
        if (call.url.includes("/formlookups")) {
            const reply = options.lookups?.(call);
            if (reply) return reply;
            return { status: 200, body: call.url.includes("?") ? editLookupsFor(call.url) : baseLookups };
        }
        if (call.method === "GET") {
            const order = options.orders?.find((o) => call.url === `${base}/${o.id}`);
            return order
                ? { status: 200, body: order }
                : { status: 404, body: { title: "GroupOrderNotFound", detail: "ბრძანება ვერ მოიძებნა", status: 404 } };
        }
        return options.change ?? { status: 200, body: call.method === "POST" ? 77 : undefined };
    });
}

// the editor opened from the list: closing it goes back there
function renderEditor(url: string, menu: MenuState = "withRight", appClaims?: string[]) {
    const store = createGroupOrdersStore(menu, appClaims);
    const path = url.startsWith("/editor/") ? "/editor/:orderId" : "/editor";
    renderGroupOrdersOnRoute(<GroupOrderEdit />, store, path, "/groupOrders", url);
    return store;
}

const conflict = (detail: string): FetchReply => ({
    status: 409,
    body: { title: "OrderNoLongerFits", detail, status: 409 },
});

const noLongerFits =
    "ცვლილება შეუძლებელია: მის შემდეგ ბრძანება № 26.20 ჯგუფის მდგომარეობას აღარ ესადაგება (მაგალითად, მის თარიღზე " +
    "მოსწავლე ჯგუფში აღარ იქნებოდა). ჯერ ის ბრძანება შეცვალეთ ან წაშალეთ";

const location = () => screen.getByTestId("location").textContent ?? "";
const changes = (calls: FetchCall[]) => calls.filter((c) => c.method !== "GET");
const lookupsUrls = (calls: FetchCall[]) =>
    calls.filter((c) => c.url.includes("/formlookups?")).map((c) => c.url.replace(`${base}/formlookups`, ""));
const field = (label: string) => screen.getByLabelText(label);
const change = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const changeAndLeave = (label: string, value: string) => {
    change(label, value);
    fireEvent.blur(field(label));
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const saveButton = () => screen.getByRole("button", { name: /შენახვა|შექმნა/ });
const optionsOf = (label: string) =>
    Array.from((field(label) as HTMLSelectElement).options).map((o) => o.textContent);

// lets started requests reach the mocked fetch
async function flush() {
    for (let i = 0; i < 5; i++) await act(async () => {});
}

// waits until the order date's text field shows the form
const findForm = () => screen.findByLabelText("ბრძანების თარიღი");

async function chooseGroup(label: string, grpId: string) {
    await waitFor(() => expect(optionsOf(label).length).toBeGreaterThan(1));
    change(label, grpId);
}

describe("GroupOrderEdit", () => {
    describe("access", () => {
        it("tells a user without the menu right that the page is not available", async () => {
            const calls = serve();

            renderEditor("/editor?orderType=3", "withoutRight");
            await flush();

            expect(screen.getByText("ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
            expect(calls).toHaveLength(0);
        });

        it("waits for the menu before loading anything", async () => {
            const calls = serve();

            renderEditor("/editor/31", "loading");
            await flush();

            expect(calls).toHaveLength(0);
        });

        // D196: the initial order is made by the transition only
        it.each(["/editor", "/editor?orderType=0", "/editor?orderType=12"])(
            "tells that the type of the new order %s is invalid",
            async (url) => {
                serve();
                renderEditor(url);

                expect(await screen.findByText("ბრძანების ტიპი არასწორია")).toBeInTheDocument();
                click(/დახურვა/);
                expect(location()).toBe("/groupOrders");
            }
        );

        it("shows a load problem when the order is not found", async () => {
            serve();
            renderEditor("/editor/99");

            expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
            expect(screen.getByText("ბრძანება ვერ მოიძებნა")).toBeInTheDocument();
        });

        it("goes to the list when an editor opened directly is closed", async () => {
            serve({ orders: [groupOrder()] });
            const store = createGroupOrdersStore();
            renderGroupOrdersOnRoute(<GroupOrderEdit />, store, "/editor/:orderId", "/editor/31");
            await findForm();

            click(/დახურვა/);

            expect(location()).toBe("/groupOrders");
        });
    });

    describe("create order (1)", () => {
        it("starts today in the default year with the common fields", async () => {
            serve();
            renderEditor("/editor?orderType=1");
            await findForm();

            expect(screen.getByText("ახალი ბრძანება: ჯგუფის შექმნა")).toBeInTheDocument();
            expect(field("ბრძანების თარიღი")).toHaveValue(formatDate(today));
            expect(field("ნომერი")).toHaveValue("");
            expect(field("გამოცემის თარიღი")).toHaveValue("");
            expect(field("სტატუსი")).toHaveValue("ახალი");
            expect(field("სასწ. წელი")).toHaveValue("11");
            expect(field("ჯგუფის ზომა")).toHaveValue("2");
            expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
        });

        // D186
        it("tells that an order without a teacher and a schedule is paused", async () => {
            serve();
            renderEditor("/editor?orderType=1");
            await findForm();

            expect(screen.getByText(/ბრძანება დაპაუზებულად შეინახება/)).toBeInTheDocument();
        });

        // D186: the first free code of the status's class and the year
        it("suggests the code when the student status is chosen", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=1");
            await findForm();

            change("მოსწავლის სტატუსი", "2");

            await waitFor(() => expect(field("ჯგუფის კოდი")).toHaveValue("1203"));
            expect(lookupsUrls(calls)).toContain("?academicYearId=11&studentStatusId=2");
        });

        it("keeps a typed code when the student status is chosen", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=1");
            await findForm();

            change("ჯგუფის კოდი", "1299");
            change("მოსწავლის სტატუსი", "2");
            await waitFor(() => expect(lookupsUrls(calls)).toContain("?academicYearId=11&studentStatusId=2"));
            await flush();

            expect(field("ჯგუფის კოდი")).toHaveValue("1299");
        });

        it("creates a group with its teacher, schedule and students", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=1");
            await findForm();

            change("მოსწავლის სტატუსი", "2");
            await waitFor(() => expect(field("ჯგუფის კოდი")).toHaveValue("1203"));
            change("საგანი", "3");
            change("ჯგუფის ზომა", "4");
            //D187: the contract's main scheme
            change("მასწავლებელი / კონტრაქტი", "5");
            expect(field("ხელფასის სქემა")).toHaveValue("8");
            click(/განრიგის დამატება/);
            change("კვირის დღე 1", "1");
            change("დაწყების დრო 1", "17");
            change("საათები 1", "1.5");
            change("ოთახი 1", "1");
            click(/განრიგის დამატება/);
            change("კვირის დღე 2", "3");
            change("დაწყების დრო 2", "19");
            change("საათები 2", "1.5");
            change("ოთახი 2", "2");
            //the order's rows start on its date: no dates
            expect(screen.queryByLabelText("განრიგის დაწყება 1")).not.toBeInTheDocument();
            expect(screen.queryByText(/დაპაუზებულად/)).not.toBeInTheDocument();
            await waitFor(() =>
                expect(lookupsUrls(calls)).toContain("?academicYearId=11&studentStatusId=2&courseId=3&groupSizeId=4")
            );
            await flush();
            click(/მოსწავლის დამატება/);
            change("მოსწავლე 1", "20");
            //the contract's tariff; the formula's hours (4 × 1 × 3) are the tariff's
            expect(field("საათის ფასი 1")).toHaveValue(6);
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(72);
            expect(field("4 კვირის საათები 1")).toHaveTextContent("12");
            changeAndLeave("საათის ფასი 1", "7");
            change("შენიშვნა 1", "from Monday");

            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0]).toMatchObject({ method: "POST", url: base });
            expect(changes(calls)[0].body).toEqual({
                orderType: 1,
                orderDate: today,
                groupId: null,
                targetGroupId: null,
                academicYearId: 11,
                groupCode: "1203",
                courseId: 3,
                groupSizeId: 4,
                studentStatusId: 2,
                voidDate: null,
                teachers: [{ id: 0, teacherContractId: 5, salarySchemaId: 8, startDate: null, endDate: null }],
                students: [
                    {
                        id: 0,
                        studentContractId: 20,
                        fourWeekHours: null,
                        fourWeekFee: 84,
                        oneHourFee: 7,
                        hoursCoefficient: 1,
                        note: "from Monday",
                        startDate: null,
                        endDate: null,
                    },
                ],
                dayTimePlaces: [
                    { id: 0, weekDayId: 1, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
                    { id: 0, weekDayId: 3, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
                ],
            });
            await waitFor(() => expect(location()).toBe("/groupOrders"));
        });

        // D187: the hours change the fee; the fee changes the one hour fee
        it("recalculates the fees with the schedule's hours", async () => {
            serve({ orders: [createOrder] });
            renderEditor("/editor/33");
            await findForm();
            expect(field("4 კვირის საათები 1")).toHaveTextContent("8");

            change("საათები 1", "3");

            expect(field("4 კვირის საათები 1")).toHaveTextContent("12");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(72);
            expect(field("საათის ფასი 1")).toHaveValue(6);
            changeAndLeave("4 კვირის გადასახადი 1", "70");
            expect(field("საათის ფასი 1")).toHaveValue(5.8333);
            changeAndLeave("კოეფიციენტი 1", "0.5");
            expect(field("4 კვირის საათები 1")).toHaveTextContent("6");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(34.9998);
        });

        it("saves an order without a teacher as paused", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=1");
            await findForm();
            change("მოსწავლის სტატუსი", "2");
            await waitFor(() => expect(field("ჯგუფის კოდი")).toHaveValue("1203"));
            change("საგანი", "3");
            click(/მოსწავლის დამატება/);
            await waitFor(() => expect(optionsOf("მოსწავლე 1")).toContain("Eta Eka / 6.003"));
            change("მოსწავლე 1", "22");
            change("საათის ფასი 1", "6");
            change("4 კვირის გადასახადი 1", "48");

            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({ teachers: [], dayTimePlaces: [] });
        });

        it("marks a week day that is in the schedule twice and does not save", async () => {
            const calls = serve({ orders: [createOrder] });
            renderEditor("/editor/33");
            await findForm();

            click(/განრიგის დამატება/);
            change("კვირის დღე 2", "1");
            change("დაწყების დრო 2", "19");
            change("ოთახი 2", "2");
            fireEvent.click(saveButton());
            await flush();

            expect(field("კვირის დღე 1").closest("tr")).toHaveClass("table-danger");
            expect(field("კვირის დღე 2").closest("tr")).toHaveClass("table-danger");
            expect(changes(calls)).toHaveLength(0);
        });

        it("loads a saved order with its number and keeps its lines' ids", async () => {
            const calls = serve({ orders: [createOrder] });
            renderEditor("/editor/33");
            await findForm();

            expect(screen.getByText("ბრძანება № 26.16: ჯგუფის შექმნა")).toBeInTheDocument();
            expect(field("ნომერი")).toHaveValue("26.16");
            expect(field("გამოცემის თარიღი")).toHaveValue(formatDate(today));
            expect(field("სტატუსი")).toHaveValue("მოქმედი");
            expect(field("ჯგუფის კოდი")).toHaveValue("1206");
            expect(field("მასწავლებელი / კონტრაქტი")).toHaveValue("5");
            await waitFor(() => expect(field("მოსწავლე 1")).toHaveValue("20"));
            //the edited order's own code is free (C3)
            expect(lookupsUrls(calls)[0]).toBe("?academicYearId=11&studentStatusId=2&courseId=3&groupSizeId=4&orderId=33");
            change("შენიშვნა 1", "new note");

            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0]).toMatchObject({ method: "PUT", url: `${base}/33` });
            expect(changes(calls)[0].body).toMatchObject({
                teachers: [{ id: 51 }],
                students: [{ id: 52, note: "new note" }],
                dayTimePlaces: [{ id: 53 }],
            });
        });

        // D213
        it("warns that removing the teacher pauses an active order again", async () => {
            serve({ orders: [createOrder] });
            renderEditor("/editor/33");
            await findForm();

            change("მასწავლებელი / კონტრაქტი", "");

            expect(screen.getByText(/ბრძანება ისევ დაპაუზდება/)).toBeInTheDocument();
        });
    });

    describe("teacher change (2)", () => {
        // from a group's page: the year comes with the group's state
        it("opens a new order of a group in the group's year", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=2&groupId=5");
            await findForm();

            await waitFor(() => expect(field("სასწ. წელი")).toHaveValue("11"));
            await waitFor(() => expect(field("ჯგუფი")).toHaveValue("5"));
            expect(lookupsUrls(calls)).toEqual([
                `?orderDate=${today}&grpId=5`,
                `?academicYearId=11&orderDate=${today}&grpId=5`,
            ]);
            const state = await screen.findByLabelText("ჯგუფი 1201");
            expect(state).toHaveTextContent("მოქმედია");
            expect(state).toHaveTextContent("მასწავლებელი: Alpha Ann / T3.01 (10.00-12.50)");
            expect(state).toHaveTextContent(
                "განრიგი: ორშაბათი 17:00 (1.5 სთ, ოთახი 1); ოთხშაბათი 16:00 (1.5 სთ, ოთახი 2); კვირის საათები: 3"
            );
            expect(state).toHaveTextContent("მოსწავლეები (1): Gamma Gia / 6.001");
        });

        it("warns when the new teacher is the current one", async () => {
            serve();
            renderEditor("/editor?orderType=2&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            change("ახალი მასწავლებელი / კონტრაქტი", "5");

            expect(screen.getByText("ჯგუფს ბრძანების თარიღზე ეს მასწავლებელი უკვე ჰყავს")).toBeInTheDocument();
        });

        it("changes the teacher", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=2&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            change("ახალი მასწავლებელი / კონტრაქტი", "6");
            expect(field("ხელფასის სქემა")).toHaveValue("11");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toEqual({
                orderType: 2,
                orderDate: today,
                groupId: 5,
                targetGroupId: null,
                academicYearId: null,
                groupCode: null,
                courseId: null,
                groupSizeId: null,
                studentStatusId: null,
                voidDate: null,
                teachers: [{ id: 0, teacherContractId: 6, salarySchemaId: 11, startDate: null, endDate: null }],
                students: [],
                dayTimePlaces: [],
            });
        });
    });

    describe("adding students (3)", () => {
        // D202
        it("offers only the groups that can have orders", async () => {
            serve();
            renderEditor("/editor?orderType=3");
            await findForm();

            await waitFor(() =>
                expect(optionsOf("ჯგუფი")).toEqual(["-- აირჩიეთ --", "1201", "1202", "1203", "1205"])
            );
        });

        it("adds students with the group's default tariff and hours", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=3");
            await findForm();
            await chooseGroup("ჯგუფი", "5");
            await screen.findByLabelText("ჯგუფი 1201");

            click(/მოსწავლის დამატება/);
            change("მოსწავლე 1", "22");
            changeAndLeave("საათის ფასი 1", "5");
            expect(field("4 კვირის საათები 1")).toHaveTextContent("12");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(60);
            click(/მოსწავლის დამატება/);
            //the other line's contract is not offered again
            expect(optionsOf("მოსწავლე 2")).not.toContain("Eta Eka / 6.003");
            change("მოსწავლე 2", "20");
            expect(field("საათის ფასი 2")).toHaveValue(6);
            expect(field("4 კვირის გადასახადი 2")).toHaveValue(72);
            //D190: the student is in the group on the order date
            expect(field("მოსწავლე 2").closest("tr")).toHaveClass("table-danger");
            expect(screen.getByText("მონიშნული მოსწავლეები ბრძანების თარიღზე ამ ჯგუფში უკვე არიან")).toBeInTheDocument();
            fireEvent.click(within(field("მოსწავლე 2").closest("tr")!).getByTitle("მოსწავლის წაშლა ბრძანებიდან"));

            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 3,
                groupId: 5,
                students: [
                    {
                        id: 0,
                        studentContractId: 22,
                        fourWeekHours: null,
                        fourWeekFee: 60,
                        oneHourFee: 5,
                        hoursCoefficient: 1,
                        note: null,
                        startDate: null,
                        endDate: null,
                    },
                ],
            });
        });

        it("loads a saved order's state without the order and keeps its line's id", async () => {
            const calls = serve({ orders: [groupOrder()] });
            renderEditor("/editor/31");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(lookupsUrls(calls)[0]).toBe(`?academicYearId=11&orderDate=${nextWeek}&grpId=5&orderId=31`);
            expect(field("მოსწავლე 1")).toHaveValue("22");
            //the saved fees stay
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(60);
            expect(field("შენიშვნა 1")).toHaveValue("trial");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0]).toMatchObject({ method: "PUT", url: `${base}/31` });
            expect(changes(calls)[0].body).toMatchObject({ students: [{ id: 41, studentContractId: 22, note: "trial" }] });
        });

        it("recalculates the students' fees with another group's hours", async () => {
            serve({ orders: [groupOrder()] });
            renderEditor("/editor/31");
            await screen.findByLabelText("ჯგუფი 1201");

            change("ჯგუფი", "6");

            await screen.findByLabelText("ჯგუფი 1202");
            await waitFor(() => expect(field("4 კვირის გადასახადი 1")).toHaveValue(40));
            expect(field("4 კვირის საათები 1")).toHaveTextContent("8");
        });
    });

    describe("removing students (4)", () => {
        // D189: the removal's note goes into the ended row, so it starts as the row's note
        it("removes the checked students with their notes", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=4");
            await findForm();
            await chooseGroup("ჯგუფი", "5");

            fireEvent.click(await screen.findByLabelText("გაყვანა: Gamma Gia / 6.001"));
            expect(field("შენიშვნა 1")).toHaveValue("old note");
            change("შენიშვნა 1", "moves away");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 4,
                groupId: 5,
                students: [
                    {
                        id: 0,
                        studentContractId: 20,
                        fourWeekHours: null,
                        fourWeekFee: null,
                        oneHourFee: null,
                        hoursCoefficient: null,
                        note: "moves away",
                    },
                ],
            });
        });

        it("takes back a saved line when its student is checked again", async () => {
            const calls = serve({ orders: [removeOrder] });
            renderEditor("/editor/32");
            const checkbox = await screen.findByLabelText("გაყვანა: Gamma Gia / 6.001");
            expect(checkbox).toBeChecked();
            expect(field("შენიშვნა 1")).toHaveValue("moves away");

            fireEvent.click(checkbox);
            expect(screen.queryByLabelText("შენიშვნა 1")).not.toBeInTheDocument();
            fireEvent.click(checkbox);
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({ students: [{ id: 42, note: "moves away" }] });
        });

        it("marks a checked student who is not in the group on a new date", async () => {
            serve({
                orders: [removeOrder],
                lookups: (call) =>
                    call.url.includes(`orderDate=${tomorrow}`)
                        ? { status: 200, body: { ...editLookupsFor(call.url), group: { ...group1201, students: [] } } }
                        : undefined,
            });
            renderEditor("/editor/32");
            await screen.findByLabelText("გაყვანა: Gamma Gia / 6.001");

            change("ბრძანების თარიღი", formatDate(tomorrow));

            await waitFor(() =>
                expect(screen.getByText(/მონიშნული მოსწავლეები ბრძანების თარიღზე ჯგუფში არ არიან/)).toBeInTheDocument()
            );
            expect(field("გაყვანა: Gamma Gia / 6.001").closest("tr")).toHaveClass("table-danger");
            expect(screen.getByText("ბრძანების თარიღზე ჯგუფში მოსწავლე არ არის")).toBeInTheDocument();
        });
    });

    describe("transfer (5)", () => {
        // D190: the same year and course, a target that can have orders (D202) and is open on the order date
        it("offers the targets of the source's course that can have orders and are open", async () => {
            serve();
            renderEditor("/editor?orderType=5");
            await findForm();
            expect(optionsOf("ჯგუფი (სად)")).toEqual(["-- აირჩიეთ --"]);

            await chooseGroup("ჯგუფი (საიდან)", "5");

            expect(optionsOf("ჯგუფი (სად)")).toEqual(["-- აირჩიეთ --", "1202"]);
        });

        // D187, D218: the target's detail, else the source row's tariff; the hours come from the target's schedule
        it("transfers a student with the default tariff and the target's hours", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=5");
            await findForm();
            await chooseGroup("ჯგუფი (საიდან)", "5");
            change("ჯგუფი (სად)", "6");

            fireEvent.click(await screen.findByLabelText("გადაყვანა: Gamma Gia / 6.001"));

            expect(screen.getByLabelText("სად: 1202")).toBeInTheDocument();
            expect(field("4 კვირის საათები 1")).toHaveTextContent("8");
            expect(field("საათის ფასი 1")).toHaveValue(5.8333);
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(46.6664);
            expect(field("შენიშვნა 1")).toHaveValue("old note");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 5,
                groupId: 5,
                targetGroupId: 6,
                students: [
                    {
                        id: 0,
                        studentContractId: 20,
                        fourWeekHours: null,
                        fourWeekFee: 46.6664,
                        oneHourFee: 5.8333,
                        hoursCoefficient: 1,
                        note: "old note",
                    },
                ],
            });
            expect(lookupsUrls(calls)).toContain(`?academicYearId=11&orderDate=${today}&grpId=5&targetGrpId=6`);
        });

        it("clears the target and the students when the source group changes", async () => {
            serve();
            renderEditor("/editor?orderType=5");
            await findForm();
            await chooseGroup("ჯგუფი (საიდან)", "5");
            change("ჯგუფი (სად)", "6");
            fireEvent.click(await screen.findByLabelText("გადაყვანა: Gamma Gia / 6.001"));

            change("ჯგუფი (საიდან)", "6");

            expect(field("ჯგუფი (სად)")).toHaveValue("");
            expect(screen.queryByLabelText("გადაყვანა: Gamma Gia / 6.001")).not.toBeInTheDocument();
        });
    });

    describe("closing (7)", () => {
        it("closes a group on the order date", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=7&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(screen.getByText(/ჯგუფი დაიხურება ბრძანების თარიღით/)).toBeInTheDocument();
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 7,
                orderDate: today,
                groupId: 5,
                teachers: [],
                students: [],
                dayTimePlaces: [],
            });
        });

        // D202
        it("warns about a group that cannot have orders", async () => {
            serve({
                lookups: (call) =>
                    call.url.includes("grpId=8")
                        ? {
                              status: 200,
                              body: { ...editLookupsFor(call.url), group: { ...group1201, grpId: 8, groupCode: "1204", canHaveOrders: false } },
                          }
                        : undefined,
            });
            renderEditor("/editor?orderType=7&groupId=8");

            expect(await screen.findByText(/ამ ჯგუფს ბრძანება ვერ შეექმნება/)).toBeInTheDocument();
        });
    });

    describe("errors", () => {
        // D185: the refusal names the order that no longer fits
        it("shows a refused save's text with the order's number and stays on the order", async () => {
            serve({ orders: [groupOrder()], change: conflict(noLongerFits) });
            renderEditor("/editor/31");
            await screen.findByLabelText("ჯგუფი 1201");

            fireEvent.click(saveButton());

            expect(await screen.findByText(noLongerFits)).toBeInTheDocument();
            expect(location()).toBe("/editor/31");
        });

        // C3: the lookups refuse a moved date the same way the save would
        it("shows a refused state next to the date and does not save", async () => {
            const calls = serve({
                orders: [removeOrder],
                lookups: (call) => (call.url.includes(`orderDate=${tomorrow}`) ? conflict(noLongerFits) : undefined),
            });
            renderEditor("/editor/32");
            await screen.findByLabelText("გაყვანა: Gamma Gia / 6.001");

            change("ბრძანების თარიღი", formatDate(tomorrow));

            expect(await screen.findByText(noLongerFits)).toBeInTheDocument();
            expect(saveButton()).toBeDisabled();
            expect(screen.queryByText("ჩატვირთვის პრობლემა")).not.toBeInTheDocument();
            fireEvent.click(saveButton());
            await flush();
            expect(changes(calls)).toHaveLength(0);
        });

        it("shows a refused deletion's text", async () => {
            serve({ orders: [groupOrder()], change: conflict("ბრძანება ვერ წაიშლება") });
            renderEditor("/editor/31");
            await findForm();

            click("წაშლა");
            fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "დიახ" }));

            expect(await screen.findByText("ბრძანება ვერ წაიშლება")).toBeInTheDocument();
            expect(location()).toBe("/editor/31");
        });
    });

    describe("read-only view", () => {
        const pastOrder = groupOrder({ orderDate: `${yesterday}T00:00:00` });

        // D184
        it("shows a past order only, without the special right", async () => {
            const calls = serve({ orders: [pastOrder] });
            renderEditor("/editor/31");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(screen.getByText(/წარსული თარიღის ბრძანების შეცვლა და წაშლა მხოლოდ სპეციალური უფლებით/)).toBeInTheDocument();
            expect(field("ბრძანების თარიღი")).toBeDisabled();
            expect(field("მოსწავლე 1")).toBeDisabled();
            expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
            expect(changes(calls)).toHaveLength(0);
        });

        it("lets the special right change and delete a past order", async () => {
            const calls = serve({ orders: [pastOrder] });
            renderEditor("/editor/31", "withRight", ["ChangePastGroupOrders"]);
            await screen.findByLabelText("ჯგუფი 1201");

            expect(field("ბრძანების თარიღი")).not.toBeDisabled();
            click("წაშლა");
            expect(within(await screen.findByRole("dialog")).getByText(/ბრძანება № 26.15 \(მოსწავლეების დამატება\)/)).toBeInTheDocument();
            fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "დიახ" }));

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0]).toMatchObject({ method: "DELETE", url: `${base}/31` });
            await waitFor(() => expect(location()).toBe("/groupOrders"));
        });

        // D210, D211: a paused order opens with its old date, is saved from today on and deleted with any date
        it("saves a past paused order only with a date from today on", async () => {
            const pausedOrder = { ...createOrder, isPaused: true, groupId: null, teachers: [], orderDate: `${yesterday}T00:00:00` };
            const calls = serve({ orders: [pausedOrder] });
            renderEditor("/editor/33");
            await findForm();
            await waitFor(() => expect(field("მოსწავლე 1")).toHaveValue("20"));

            expect(field("სტატუსი")).toHaveValue("დაპაუზებული");
            expect(field("ბრძანების თარიღი")).toHaveAttribute("title", `თარიღი არ უნდა იყოს ${formatDate(today)}-ზე ადრე`);
            expect(screen.getByRole("button", { name: "წაშლა" })).toBeInTheDocument();
            fireEvent.click(saveButton());
            await flush();
            expect(changes(calls)).toHaveLength(0);

            change("ბრძანების თარიღი", formatDate(today));
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({ orderDate: today, teachers: [] });
        });

        // a type of a newer server
        it("shows an order of an unknown type with its common fields only", async () => {
            const calls = serve({ orders: [groupOrder({ id: 50, orderType: 11, students: [] })] });
            renderEditor("/editor/50");
            await findForm();

            expect(screen.getByText("ბრძანება № 26.15: 11")).toBeInTheDocument();
            expect(screen.getByText(/ამ ტიპის ბრძანება რედაქტორში არ იცვლება/)).toBeInTheDocument();
            expect(field("ბრძანების თარიღი")).toBeDisabled();
            expect(screen.queryByRole("button", { name: /^(შენახვა|წაშლა)$/ })).not.toBeInTheDocument();
            expect(lookupsUrls(calls)).toEqual([]);
        });
    });

    describe("print form", () => {
        const printLink = () => screen.queryByRole("link", { name: /ბეჭდვის ფორმა/ });

        // in a new tab, so that the form's input is not lost
        it("opens a saved order's print form in a new tab", async () => {
            serve({ orders: [groupOrder()] });
            renderEditor("/editor/31");

            const link = await screen.findByRole("link", { name: /ბეჭდვის ფორმა/ });
            expect(link).toHaveAttribute("href", "/groupOrderPrint/31");
            expect(link).toHaveAttribute("target", "_blank");
        });

        it("prints a past order shown read-only too", async () => {
            serve({ orders: [groupOrder({ orderDate: `${yesterday}T00:00:00` })] });
            renderEditor("/editor/31");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(field("ბრძანების თარიღი")).toBeDisabled();
            expect(printLink()).toHaveAttribute("href", "/groupOrderPrint/31");
        });

        // D193
        it("does not print the initial order", async () => {
            serve({ orders: [initialOrder] });
            renderEditor("/editor/30", "withRight", ["ChangePastGroupOrders"]);
            await findForm();
            await flush();

            expect(screen.getByRole("heading", { name: "ბრძანება: საწყისი მდგომარეობა" })).toBeInTheDocument();
            expect(printLink()).not.toBeInTheDocument();
        });

        // D215: it does not act yet
        it("does not print a paused order", async () => {
            serve({ orders: [{ ...createOrder, isPaused: true, groupId: null, teachers: [] }] });
            renderEditor("/editor/33");
            await findForm();
            await flush();

            expect(field("სტატუსი")).toHaveValue("დაპაუზებული");
            expect(printLink()).not.toBeInTheDocument();
        });

        it("has no print form for a new order", async () => {
            serve();
            renderEditor("/editor?orderType=3");
            await findForm();
            await flush();

            expect(printLink()).not.toBeInTheDocument();
        });

        // one route for both addresses keeps the same editor, whose skipped order query may still hold the saved order
        it("has no print form for a new order opened after a saved one in the same editor", async () => {
            serve({ orders: [groupOrder()] });
            const store = createGroupOrdersStore("withRight");
            renderGroupOrdersOnRoute(<GroupOrderEdit />, store, "/editor/:orderId?", "/editor?orderType=3", "/editor/31");
            await screen.findByRole("link", { name: /ბეჭდვის ფორმა/ });

            click("test back");
            await screen.findByRole("heading", { name: "ახალი ბრძანება: მოსწავლეების დამატება" });
            await flush();

            expect(printLink()).not.toBeInTheDocument();
        });
    });

    describe("initial order (0)", () => {
        const right = ["ChangePastGroupOrders"];

        // D196: only the special right changes it
        it("shows the initial order only, without the special right", async () => {
            const calls = serve({ orders: [initialOrder] });
            renderEditor("/editor/30");
            await findForm();

            expect(screen.getByText("ბრძანება: საწყისი მდგომარეობა")).toBeInTheDocument();
            expect(screen.getByText(/საწყისი ბრძანების შეცვლა მხოლოდ სპეციალური უფლებით/)).toBeInTheDocument();
            expect(field("ჯგუფის კოდი")).toBeDisabled();
            expect(field("მასწავლებელი 1")).toBeDisabled();
            expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
            expect(changes(calls)).toHaveLength(0);
        });

        // like the group editor: the group's fields and every row with its dates, the finished ones too
        it("shows the group's fields and every row with its dates", async () => {
            const calls = serve({ orders: [initialOrder] });
            renderEditor("/editor/30", "withRight", right);
            await findForm();

            expect(field("სასწ. წელი")).toHaveValue("11");
            expect(field("ჯგუფის კოდი")).toHaveValue("1201");
            expect(field("საგანი")).toHaveValue("3");
            expect(field("გაუქმება")).toHaveValue("");
            expect(field("მასწავლებელი 1")).toHaveValue("6");
            expect(field("მასწავლებლის დასრულება 1")).toHaveValue("01.10.2026");
            expect(field("მასწავლებელი 2")).toHaveValue("5");
            expect(field("მოსწავლე 1")).toHaveValue("20");
            expect(field("4 კვირის საათები 1")).toHaveValue(12);
            expect(field("მოსწავლის დაწყება 1")).toHaveValue("01.09.2026");
            expect(field("განრიგის დაწყება 2")).toHaveValue("01.09.2026");
            //D222: the date is the group's first active day; no number and no deletion (D192, D196)
            expect(field("ბრძანების თარიღი")).toBeDisabled();
            expect(field("ბრძანების თარიღი")).toHaveValue("01.09.2026");
            expect(screen.getByText("ჯგუფის პირველი მოქმედი დღე")).toBeInTheDocument();
            expect(field("ნომერი")).toHaveValue("");
            expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
            //the year's contracts only
            await waitFor(() => expect(lookupsUrls(calls)).toEqual(["?academicYearId=11&orderId=30"]));
        });

        // D222
        it("moves the date with the group's first active day and keeps it when the group is never active", async () => {
            serve({ orders: [initialOrder] });
            renderEditor("/editor/30", "withRight", right);
            await findForm();

            change("მასწავლებლის დაწყება 1", "08.09.2026");
            expect(field("ბრძანების თარიღი")).toHaveValue("08.09.2026");

            change("გაუქმება", "01.09.2026");
            expect(field("ბრძანების თარიღი")).toHaveValue("01.09.2026");
            expect(screen.getByText(/სტრიქონებით ჯგუფი არცერთ დღეს არ არის მოქმედი/)).toBeInTheDocument();
        });

        it("saves the group's fields and rows with their dates and the students' hours", async () => {
            const calls = serve({ orders: [initialOrder] });
            renderEditor("/editor/30", "withRight", right);
            await findForm();
            await waitFor(() => expect(optionsOf("მოსწავლე 1")).toContain("Delta Dan / 6.002"));

            //the hours are typed (D196); the fees follow them like in the group form
            changeAndLeave("4 კვირის საათები 1", "6");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(34.9998);
            change("გაუქმება", "01.06.2027");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0]).toMatchObject({ method: "PUT", url: `${base}/30` });
            expect(changes(calls)[0].body).toEqual({
                orderType: 0,
                orderDate: "2026-09-01",
                groupId: null,
                targetGroupId: null,
                academicYearId: 11,
                groupCode: "1201",
                courseId: 3,
                groupSizeId: 4,
                studentStatusId: 2,
                voidDate: "2027-06-01",
                teachers: [
                    { id: 61, teacherContractId: 6, salarySchemaId: 11, startDate: "2026-09-01", endDate: "2026-10-01" },
                    { id: 62, teacherContractId: 5, salarySchemaId: 8, startDate: "2026-10-01", endDate: null },
                ],
                students: [
                    {
                        id: 63,
                        studentContractId: 20,
                        fourWeekHours: 6,
                        fourWeekFee: 34.9998,
                        oneHourFee: 5.8333,
                        hoursCoefficient: 1,
                        startDate: "2026-09-01",
                        endDate: null,
                        note: "old note",
                    },
                ],
                dayTimePlaces: [
                    { id: 64, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 1, startDate: "2026-09-01", endDate: null },
                    { id: 65, weekDayId: 3, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 2, startDate: "2026-09-01", endDate: null },
                ],
            });
            await waitFor(() => expect(location()).toBe("/groupOrders"));
        });

        // the group editor's overlap checks (groupOverlaps)
        it("marks overlapping teachers and does not save", async () => {
            const calls = serve({ orders: [initialOrder] });
            renderEditor("/editor/30", "withRight", right);
            await findForm();

            change("მასწავლებლის დასრულება 1", "02.10.2026");
            fireEvent.click(saveButton());
            await flush();

            expect(field("მასწავლებელი 1").closest("tr")).toHaveClass("table-danger");
            expect(field("მასწავლებელი 2").closest("tr")).toHaveClass("table-danger");
            expect(screen.getByText(/ბრძანება არ შეინახება, სანამ მასწავლებლების/)).toBeInTheDocument();
            expect(changes(calls)).toHaveLength(0);
        });

        // D185: a later order that no longer fits refuses the save with its number
        it("shows a refused save with the later order's number", async () => {
            serve({ orders: [initialOrder], change: conflict(noLongerFits) });
            renderEditor("/editor/30", "withRight", right);
            await findForm();
            // the save button waits for the order's lookups, as the user does
            await waitFor(() => expect(saveButton()).toBeEnabled());

            fireEvent.click(saveButton());

            expect(await screen.findByText(noLongerFits)).toBeInTheDocument();
            expect(location()).toBe("/editor/30");
        });
    });

    describe("schedule change (6)", () => {
        const monday = nextWeekDay(1);

        // D188: the new schedule starts as the current one
        it("starts the new schedule as the group's current one", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=6&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));
            expect(field("კვირის დღე 1")).toHaveValue("1");
            expect(field("დაწყების დრო 2")).toHaveValue("17");
            expect(field("საათები 2")).toHaveValue(1.5);
            expect(screen.queryByLabelText("განრიგის დაწყება 1")).not.toBeInTheDocument();
            expect(screen.getByText("ახალი განრიგი (კვირის საათები: ძველი 3, ახალი 3)")).toBeInTheDocument();
            expect(screen.getByText(/ახალი განრიგი მოქმედს ემთხვევა/)).toBeInTheDocument();
            expect(lookupsUrls(calls)).toEqual([`?orderDate=${today}&grpId=5`, `?academicYearId=11&orderDate=${today}&grpId=5`]);
        });

        it("saves a changed schedule on one of its week days", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=6&groupId=5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));

            change("ბრძანების თარიღი", formatDate(monday));
            await screen.findByLabelText("ჯგუფი 1201");
            change("დაწყების დრო 2", "19");

            expect(screen.queryByText(/ახალი განრიგი მოქმედს ემთხვევა/)).not.toBeInTheDocument();
            expect(screen.queryByText(/ახალი განრიგის ერთ-ერთი დღე უნდა იყოს/)).not.toBeInTheDocument();
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toEqual({
                orderType: 6,
                orderDate: monday,
                groupId: 5,
                targetGroupId: null,
                academicYearId: null,
                groupCode: null,
                courseId: null,
                groupSizeId: null,
                studentStatusId: null,
                voidDate: null,
                teachers: [],
                students: [],
                dayTimePlaces: [
                    { id: 0, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
                    { id: 0, weekDayId: 3, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
                ],
            });
        });

        // D188: the weekly hours change by order 10 only; the order date's week day is in the new schedule
        it("warns when the weekly hours change or the order date's week day is missing", async () => {
            serve();
            renderEditor("/editor?orderType=6&groupId=5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));

            change("ბრძანების თარიღი", formatDate(nextWeekDay(2)));
            await screen.findByLabelText("ჯგუფი 1201");
            change("საათები 1", "2");

            expect(screen.getByText("ახალი განრიგი (კვირის საათები: ძველი 3, ახალი 3.5)")).toBeInTheDocument();
            expect(screen.getByText(/კვირის საათების ჯამი \(3\) უცვლელი უნდა დარჩეს/)).toBeInTheDocument();
            expect(
                screen.getByText("ბრძანების თარიღის კვირის დღე (სამშაბათი) ახალი განრიგის ერთ-ერთი დღე უნდა იყოს")
            ).toBeInTheDocument();
        });

        it("marks a week day that is in the new schedule twice and does not save", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=6&groupId=5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));

            change("კვირის დღე 2", "1");
            fireEvent.click(saveButton());
            await flush();

            expect(field("კვირის დღე 2").closest("tr")).toHaveClass("table-danger");
            expect(changes(calls)).toHaveLength(0);
        });

        it("loads a saved order's schedule with its lines' ids and keeps it on another date", async () => {
            const calls = serve({ orders: [scheduleOrder] });
            renderEditor("/editor/36");
            await screen.findByLabelText("ჯგუფი 1201");
            expect(field("დაწყების დრო 2")).toHaveValue("19");

            change("ბრძანების თარიღი", formatDate(addDays(monday, 7)));
            await waitFor(() => expect(lookupsUrls(calls)).toContain(`?academicYearId=11&orderDate=${addDays(monday, 7)}&grpId=5&orderId=36`));
            await screen.findByLabelText("ჯგუფი 1201");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                dayTimePlaces: [
                    { id: 71, lessonStartTimeId: 19 },
                    { id: 72, lessonStartTimeId: 19 },
                ],
            });
        });

        it("starts again with another group's current schedule", async () => {
            serve();
            renderEditor("/editor?orderType=6");
            await findForm();
            await chooseGroup("ჯგუფი", "5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));
            change("დაწყების დრო 1", "17");

            change("ჯგუფი", "6");

            await screen.findByLabelText("ჯგუფი 1202");
            await waitFor(() => expect(screen.queryByLabelText("კვირის დღე 2")).not.toBeInTheDocument());
            expect(field("კვირის დღე 1")).toHaveValue("1");
            expect(field("დაწყების დრო 1")).toHaveValue("19");
            expect(field("საათები 1")).toHaveValue(2);
        });
    });

    describe("student fees change (8)", () => {
        // D189: the new tariff starts as the old one, which stays in sight
        it("changes the checked students' tariffs and shows the old ones", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=8&groupId=5");
            const checkbox = await screen.findByLabelText("შეცვლა: Gamma Gia / 6.001");
            //an unchecked student shows the current tariff
            expect(checkbox.closest("tr")).toHaveTextContent("5.8333");
            expect(checkbox.closest("tr")).toHaveTextContent("old note");

            fireEvent.click(checkbox);
            expect(field("კოეფიციენტი 1")).toHaveValue(1);
            expect(field("4 კვირის საათები 1")).toHaveTextContent("12");
            expect(field("საათის ფასი 1")).toHaveValue(5.8333);
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(70);
            expect(field("შენიშვნა 1")).toHaveValue("old note");
            changeAndLeave("საათის ფასი 1", "6");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(72);
            expect(field("ძველი საათის ფასი 1")).toHaveTextContent("ძველი: 5.8333");
            expect(field("ძველი 4 კვირის გადასახადი 1")).toHaveTextContent("ძველი: 70");
            expect(field("ძველი შენიშვნა 1")).toHaveTextContent("ძველი: old note");
            change("შენიშვნა 1", "new price");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toEqual({
                orderType: 8,
                orderDate: today,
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
                        studentContractId: 20,
                        fourWeekHours: null,
                        fourWeekFee: 72,
                        oneHourFee: 6,
                        hoursCoefficient: 1,
                        note: "new price",
                        startDate: null,
                        endDate: null,
                    },
                ],
                dayTimePlaces: [],
            });
        });

        it("recalculates the fee with a new coefficient", async () => {
            serve();
            renderEditor("/editor?orderType=8&groupId=5");
            fireEvent.click(await screen.findByLabelText("შეცვლა: Gamma Gia / 6.001"));

            changeAndLeave("კოეფიციენტი 1", "0.5");

            expect(field("4 კვირის საათები 1")).toHaveTextContent("6");
            expect(field("ძველი 4 კვირის საათები 1")).toHaveTextContent("ძველი: 12");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(34.9998);
        });

        it("loads a saved order's line", async () => {
            const calls = serve({ orders: [feesOrder] });
            renderEditor("/editor/38");
            const checkbox = await screen.findByLabelText("შეცვლა: Gamma Gia / 6.001");

            expect(checkbox).toBeChecked();
            expect(field("საათის ფასი 1")).toHaveValue(6);
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(72);
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({ students: [{ id: 81, oneHourFee: 6, note: "new price" }] });
        });
    });

    describe("salary scheme change (9)", () => {
        // D189: the current teacher with a new scheme
        it("changes the current teacher's scheme", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=9&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(field("მასწავლებელი / კონტრაქტი")).toHaveValue("Alpha Ann / T3.01");
            expect(field("ძველი სქემა")).toHaveValue("10.00-12.50");
            change("ახალი სქემა", "11");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 9,
                groupId: 5,
                teachers: [{ id: 0, teacherContractId: 5, salarySchemaId: 11, startDate: null, endDate: null }],
                students: [],
                dayTimePlaces: [],
            });
        });

        it("warns when the new scheme is the current one", async () => {
            serve();
            renderEditor("/editor?orderType=9&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            change("ახალი სქემა", "8");

            expect(screen.getByText("მასწავლებელს ამ ჯგუფში ეს ხელფასის სქემა უკვე აქვს")).toBeInTheDocument();
        });

        it("warns when the group has no teacher on the order date", async () => {
            serve({
                lookups: (call) =>
                    call.url.includes("grpId=5")
                        ? { status: 200, body: { ...editLookupsFor(call.url), group: { ...group1201, teachers: [] } } }
                        : undefined,
            });
            renderEditor("/editor?orderType=9&groupId=5");
            await screen.findByLabelText("ჯგუფი 1201");

            expect(field("მასწავლებელი / კონტრაქტი")).toHaveValue("არ ჰყავს");
            expect(screen.getByText("ჯგუფს ბრძანების თარიღზე მასწავლებელი არ ჰყავს")).toBeInTheDocument();
        });
    });

    describe("weekly hours change (10)", () => {
        const monday = nextWeekDay(1);

        // D209: the new schedule and every current student; the hours by the formula, the one hour fee stays
        it("changes the schedule and every student's hours and fee", async () => {
            const calls = serve();
            renderEditor("/editor?orderType=10&groupId=5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));
            change("ბრძანების თარიღი", formatDate(monday));
            await screen.findByLabelText("ჯგუფი 1201");

            //every current student, without a check box
            expect(screen.queryByLabelText(/Gamma Gia/)).not.toBeInTheDocument();
            expect(field("საათის ფასი 1")).toHaveValue(5.8333);
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(70);
            change("საათები 1", "2.5");

            expect(screen.getByText("ახალი განრიგი (კვირის საათები: ძველი 3, ახალი 4)")).toBeInTheDocument();
            expect(field("4 კვირის საათები 1")).toHaveTextContent("16");
            expect(field("ძველი 4 კვირის საათები 1")).toHaveTextContent("ძველი: 12");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(93.3328);
            expect(field("საათის ფასი 1")).toHaveValue(5.8333);
            //10 changes the weekly hours: no sum warning
            expect(screen.queryByText(/უცვლელი უნდა დარჩეს/)).not.toBeInTheDocument();
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                orderType: 10,
                orderDate: monday,
                groupId: 5,
                teachers: [],
                students: [
                    {
                        id: 0,
                        studentContractId: 20,
                        fourWeekHours: null,
                        fourWeekFee: 93.3328,
                        oneHourFee: 5.8333,
                        hoursCoefficient: 1,
                        note: "old note",
                    },
                ],
                dayTimePlaces: [
                    { id: 0, weekDayId: 1, hoursCount: 2.5 },
                    { id: 0, weekDayId: 3, hoursCount: 1.5 },
                ],
            });
        });

        // the group's hours on another date do not count: the students' hours come from the order's own schedule
        it("keeps the students' fees when the group's hours change with the date", async () => {
            serve({
                lookups: (call) =>
                    call.url.includes(`orderDate=${monday}`)
                        ? { status: 200, body: { ...editLookupsFor(call.url), group: { ...group1201, weeklyHours: 2 } } }
                        : undefined,
            });
            renderEditor("/editor?orderType=10&groupId=5");
            await waitFor(() => expect(field("კვირის დღე 2")).toHaveValue("3"));
            change("საათები 1", "2.5");
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(93.3328);

            change("ბრძანების თარიღი", formatDate(monday));

            await waitFor(() => expect(screen.getByText(/კვირის საათები: ძველი 2, ახალი 4/)).toBeInTheDocument());
            expect(field("4 კვირის გადასახადი 1")).toHaveValue(93.3328);
        });

        it("loads a saved order's schedule and students with their lines' ids", async () => {
            const calls = serve({ orders: [hoursOrder] });
            renderEditor("/editor/40");
            await screen.findByLabelText("ჯგუფი 1201");

            await waitFor(() => expect(field("4 კვირის გადასახადი 1")).toHaveValue(93.3328));
            expect(field("4 კვირის საათები 1")).toHaveTextContent("16");
            fireEvent.click(saveButton());

            await waitFor(() => expect(changes(calls)).toHaveLength(1));
            expect(changes(calls)[0].body).toMatchObject({
                students: [{ id: 91, fourWeekFee: 93.3328 }],
                dayTimePlaces: [{ id: 92 }, { id: 93 }],
            });
        });
    });
});
