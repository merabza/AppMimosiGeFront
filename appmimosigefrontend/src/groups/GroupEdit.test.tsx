//GroupEdit.test.tsx

import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { mockFetch, testBaseUrl, type FetchCall, type FetchReply } from "../testUtils/testStore";
import { decodeFilterSortRequest, type MenuState } from "../testUtils/studentContractsTestStore";
import { createGroupsStore, renderGroupsOnRoute } from "../testUtils/groupsTestStore";
import { groupLookup, groupOrderLookups, groupOrderRow } from "../testUtils/groupOrdersTestStore";
import type { IGroupOrderRow } from "../redux/types/groupOrdersTypes";
import { BackButton } from "../testUtils/LocationProbe";
import { changedGroup, generation } from "../testUtils/lessonGeneratorTestData";
import type {
    IGroup,
    IGroupFormLookups,
    IGroupStudentContractLookup,
} from "../redux/types/groupsTypes";
import { formatDate, todayDateInputValue } from "../studentContracts/dateFormat";
import { setSelectedAcademicYearId } from "../redux/slices/academicYearSlice";
import GroupEdit from "./GroupEdit";

const lookups: IGroupFormLookups = {
    currentAcademicYearId: 11,
    academicYears: [
        { id: 10, name: "2025-2026" },
        { id: 11, name: "2026-2027" },
    ],
    courses: [
        { id: 6, name: "Math" },
        { id: 7, name: "English" },
    ],
    groupSizes: [
        { id: 1, name: "2-Pair" },
        { id: 2, name: "4-Four" },
    ],
    studentStatuses: [{ id: 10, name: "Tenth" }],
    teacherContracts: [
        { id: 5, name: "Alpha Ann / T3.01", salarySchemaByHoursId: 8 },
        { id: 6, name: "Beta Bob / T3.02", salarySchemaByHoursId: 11 },
    ],
    salarySchemes: [
        { id: 8, name: "10.00-12.50" },
        { id: 11, name: "8.00-10.00" },
    ],
    weekDays: [
        { id: 1, name: "ორშაბათი" },
        { id: 3, name: "ოთხშაბათი" },
    ],
    lessonStartTimes: [
        { id: 17, name: "16:00" },
        { id: 19, name: "17:00" },
    ],
    rooms: [
        { id: 1, name: "1" },
        { id: 2, name: "2" },
    ],
};

const group: IGroup = {
    grpId: 7,
    academicYearId: 11,
    groupCode: "1001",
    courseId: 6,
    groupSizeId: 2,
    studentStatusId: 10,
    voidDate: null,
    dirtyLessons: false,
    teachers: [
        {
            id: 100,
            teacherContractId: 5,
            salarySchemaId: 8,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
    ],
    students: [
        {
            id: 200,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 12,
            fourWeekFee: 70,
            oneHourFee: 5.8333,
            hoursCoefficient: 1,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
            note: null,
        },
        {
            id: 201,
            studentContractId: 99,
            studentContractName: "Omega Oto / 5.001",
            fourWeekHours: 8,
            fourWeekFee: 48,
            oneHourFee: 6,
            hoursCoefficient: 1,
            startDate: "2026-09-01T00:00:00",
            endDate: "2026-10-01T00:00:00",
            note: "last year's contract",
        },
    ],
    dayTimePlaces: [
        {
            id: 300,
            weekDayId: 3,
            lessonStartTimeId: 17,
            hoursCount: 1.5,
            roomId: 2,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
    ],
};

//the contracts of year 11; contract 21 has a tariff for Math (6) in a four-seated group (2)
const studentContracts: IGroupStudentContractLookup[] = [
    { scId: 21, name: "Delta Dan / 6.002", tariffs: [
        { id: 1, courseId: 6, groupSizeId: 1, fourWeekHours: 8, fourWeekFee: 80, oneHourFee: 10 },
        { id: 2, courseId: 6, groupSizeId: 2, fourWeekHours: 12, fourWeekFee: 72, oneHourFee: 6 },
    ] },
    { scId: 20, name: "Gamma Gia / 6.001", tariffs: [] },
];

const conflict: FetchReply = {
    status: 409,
    body: { title: "GroupIsInUse", detail: "ჯგუფს უკვე აქვს გაკვეთილები", status: 409 },
};

// change: the reply to POST, PUT and DELETE
function serve(change: FetchReply = { status: 200, body: undefined }): FetchCall[] {
    return mockFetch((call) => {
        if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
        if (call.url.includes("/studentcontracts"))
            return { status: 200, body: call.url.endsWith("=11") ? studentContracts : [] };
        if (call.method === "GET")
            return call.url.endsWith("/7") ? { status: 200, body: group } : { status: 404, body: {} };
        if (call.method === "POST" && change.status === 200) return { status: 200, body: 52 };
        return change;
    });
}

// POST, PUT and DELETE never answer: the page stays in its running state
function servePendingChanges(): FetchCall[] {
    return mockFetch((call) => {
        if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
        if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
        if (call.method === "GET") return { status: 200, body: group };
        return new Promise<FetchReply>(() => {});
    });
}

function renderEditor(url: string, menu: MenuState = "withRight") {
    const path = url === "/editor" ? "/editor" : "/editor/:grpId";
    return renderGroupsOnRoute(<GroupEdit />, createGroupsStore(menu), path, url);
}

// the editor with a link to group 8: React Router keeps the mounted editor when only the group changes
function renderEditorWithLink(url: string) {
    return render(
        <Provider store={createGroupsStore()}>
            <MemoryRouter initialEntries={[url]}>
                <Link to="/editor/8">group 8</Link>
                <Routes>
                    <Route path="/editor/:grpId" element={<GroupEdit />} />
                </Routes>
            </MemoryRouter>
        </Provider>
    );
}

const group8: IGroup = { ...group, grpId: 8, groupCode: "1002" };

function changes(calls: FetchCall[]) {
    return calls.filter((c) => c.method !== "GET");
}

// lets started requests reach the mocked fetch
async function flush() {
    for (let i = 0; i < 5; i++) await act(async () => {});
}

const saveButton = () => screen.getByRole("button", { name: /შენახვა|შექმნა/ });
const tab = (name: RegExp) => screen.getByRole("tab", { name });
const change = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("GroupEdit", () => {
    it("tells a user without the menu right that the page is not available", async () => {
        const calls = serve();

        renderEditor("/editor/7", "withoutRight");
        await flush();

        expect(screen.getByText("ჯგუფების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("waits for the menu before loading anything", async () => {
        const calls = serve();

        renderEditor("/editor/7", "loading");
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows the group with its teachers, students and schedule in tabs", async () => {
        serve();

        renderEditor("/editor/7");

        expect(await screen.findByLabelText("ჯგუფის კოდი")).toHaveValue("1001");
        expect(screen.getByText("ჯგუფი 1001")).toBeInTheDocument();
        expect(screen.getByLabelText("სასწ. წელი")).toHaveValue("11");
        expect(screen.getByLabelText("საგანი")).toHaveValue("6");
        expect(screen.getByLabelText("ჯგუფის ზომა")).toHaveValue("2");
        expect(screen.getByLabelText("მოსწავლის სტატუსი")).toHaveValue("10");
        expect(screen.getByLabelText("გაუქმება")).toHaveValue("");
        //DirtyLessons is shown only
        const dirty = screen.getByLabelText("საჭიროებს გაკვეთილების დაზუსტებას");
        expect(dirty).not.toBeChecked();
        expect(dirty).toBeDisabled();
        expect(tab(/მასწავლებლები \(1\)/)).toHaveAttribute("aria-selected", "true");
        expect(tab(/მოსწავლეები \(2\)/)).toBeInTheDocument();
        expect(tab(/განრიგი \(1\)/)).toBeInTheDocument();
        expect(screen.getByLabelText("მასწავლებელი 1")).toHaveValue("5");
        expect(screen.getByLabelText("ხელფასის სქემა 1")).toHaveValue("8");
        expect(screen.getByLabelText("მასწავლებლის დაწყება 1")).toHaveValue("01.09.2026");
        expect(screen.getByLabelText("მასწავლებლის დასრულება 1")).toHaveAttribute(
            "min",
            "2026-09-02"
        );
        expect(screen.getByLabelText("4 კვირის გადასახადი 1")).toHaveValue(70);
        expect(screen.getByLabelText("საათის ღირებულება 1")).toHaveValue(5.8333);
        expect(screen.getByLabelText("შენიშვნა 2")).toHaveValue("last year's contract");
        expect(screen.getByLabelText("კვირის დღე 1")).toHaveValue("3");
        expect(screen.getByLabelText("დაწყების დრო 1")).toHaveValue("17");
        expect(screen.getByLabelText("საათები 1")).toHaveValue(1.5);
        expect(screen.getByLabelText("ოთახი 1")).toHaveValue("2");
        expect(screen.getByRole("button", { name: "შენახვა" })).toBeInTheDocument();
    });

    it("waits for the group before showing the form", async () => {
        mockFetch((call) =>
            call.url.includes("/formlookups")
                ? { status: 200, body: lookups }
                : new Promise<FetchReply>(() => {})
        );

        renderEditor("/editor/7");
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(screen.queryByLabelText("ჯგუფის კოდი")).not.toBeInTheDocument();
    });

    // the old form is not shown under the new group while it loads, and unsaved changes do not move over
    it("shows the other group when the editor switches to it", async () => {
        let answerGroup8: (reply: FetchReply) => void = () => {};
        mockFetch((call) => {
            if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
            if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
            if (call.url.endsWith("/8"))
                return new Promise<FetchReply>((resolve) => {
                    answerGroup8 = resolve;
                });
            return { status: 200, body: group };
        });
        renderEditorWithLink("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        change("ჯგუფის კოდი", "1009");

        fireEvent.click(screen.getByRole("link", { name: "group 8" }));
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(screen.queryByLabelText("ჯგუფის კოდი")).not.toBeInTheDocument();
        answerGroup8({ status: 200, body: group8 });
        expect(await screen.findByLabelText("ჯგუფის კოდი")).toHaveValue("1002");
        expect(screen.getByText("ჯგუფი 1002")).toBeInTheDocument();
    });

    it("forgets the save error of the group it switches from", async () => {
        mockFetch((call) => {
            if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
            if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
            if (call.method === "PUT") return conflict;
            return { status: 200, body: call.url.endsWith("/8") ? group8 : group };
        });
        renderEditorWithLink("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(saveButton());
        expect(await screen.findByText(/ჯგუფს უკვე აქვს გაკვეთილები/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("link", { name: "group 8" }));

        await waitFor(() => expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveValue("1002"));
        expect(screen.queryByText(/ჯგუფს უკვე აქვს გაკვეთილები/)).not.toBeInTheDocument();
    });

    // the contracts of the group's year are offered; one of another year keeps its own name
    it("offers the student contracts of the group's year", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        await waitFor(() =>
            expect(
                within(screen.getByLabelText("მოსწავლე 1"))
                    .getAllByRole("option")
                    .map((o) => o.textContent)
            ).toEqual(["-- აირჩიეთ --", "Delta Dan / 6.002", "Gamma Gia / 6.001"])
        );
        // nothing is asked before the group's year is known
        expect(
            calls.filter((c) => c.url.includes("/studentcontracts")).map((c) => c.url.split("/groups")[1])
        ).toEqual(["/studentcontracts?academicYearId=11"]);
        expect(screen.getByLabelText("მოსწავლე 2")).toHaveValue("99");
        expect(
            within(screen.getByLabelText("მოსწავლე 2")).getByRole("option", {
                name: "Omega Oto / 5.001",
            })
        ).toBeInTheDocument();
    });

    // Access TeacherContractID_Change
    it("sets the scheme of the chosen teacher contract", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        change("მასწავლებელი 1", "6");

        expect(screen.getByLabelText("ხელფასის სქემა 1")).toHaveValue("11");
    });

    // the tariff of the contract detail with the group's course and size
    it("fills the tariff of a chosen student contract", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/მოსწავლეები/));
        fireEvent.click(screen.getByRole("button", { name: /მოსწავლის დამატება/ }));
        await waitFor(() =>
            expect(within(screen.getByLabelText("მოსწავლე 3")).getAllByRole("option")).toHaveLength(3)
        );

        change("მოსწავლე 3", "21");

        expect(screen.getByLabelText("4 კვირის საათები 3")).toHaveValue(12);
        expect(screen.getByLabelText("4 კვირის გადასახადი 3")).toHaveValue(72);
        expect(screen.getByLabelText("საათის ღირებულება 3")).toHaveValue(6);
        expect(screen.getByLabelText("მოსწავლის დაწყება 3")).toHaveValue(formatDate(todayDateInputValue()));
        expect(screen.getByRole("columnheader", { name: "4 კვირის გადასახადი" })).toBeInTheDocument();
    });

    it("keeps the tariff when the chosen contract has none for the group", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/მოსწავლეები/));
        fireEvent.click(screen.getByRole("button", { name: /მოსწავლის დამატება/ }));
        await waitFor(() =>
            expect(within(screen.getByLabelText("მოსწავლე 3")).getAllByRole("option")).toHaveLength(3)
        );

        change("მოსწავლე 3", "20");

        expect(screen.getByLabelText("მოსწავლე 3")).toHaveValue("20");
        expect(screen.getByLabelText("4 კვირის გადასახადი 3")).toHaveValue(48);
    });

    it("removes only the chosen teacher and schedule rows", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: /მასწავლებლის დამატება/ }));
        change("მასწავლებელი 2", "6");
        fireEvent.click(screen.getAllByTitle("მასწავლებლის წაშლა")[0]);
        fireEvent.click(tab(/განრიგი/));
        fireEvent.click(screen.getByRole("button", { name: /განრიგის დამატება/ }));
        change("კვირის დღე 2", "1");
        fireEvent.click(screen.getAllByTitle("განრიგის სტრიქონის წაშლა")[0]);

        expect(screen.getByLabelText("მასწავლებელი 1")).toHaveValue("6");
        expect(screen.queryByLabelText("მასწავლებელი 2")).not.toBeInTheDocument();
        expect(screen.getByLabelText("კვირის დღე 1")).toHaveValue("1");
        expect(screen.queryByLabelText("კვირის დღე 2")).not.toBeInTheDocument();
    });

    // the recalculation of the contract details (part 06), when a field is left
    it("recalculates the tariff when a fee field is left", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        change("4 კვირის საათები 1", "10");
        fireEvent.blur(screen.getByLabelText("4 კვირის საათები 1"));
        expect(screen.getByLabelText("4 კვირის გადასახადი 1")).toHaveValue(58.333);

        change("4 კვირის გადასახადი 1", "60");
        fireEvent.blur(screen.getByLabelText("4 კვირის გადასახადი 1"));
        expect(screen.getByLabelText("საათის ღირებულება 1")).toHaveValue(6);

        // the coefficient is not part of the tariff: leaving it recalculates nothing
        change("საათის ღირებულება 1", "5");
        change("საათის კოეფიციენტი 1", "2");
        fireEvent.blur(screen.getByLabelText("საათის კოეფიციენტი 1"));
        expect(screen.getByLabelText("4 კვირის გადასახადი 1")).toHaveValue(60);
        expect(screen.getByLabelText("საათის კოეფიციენტი 1")).toHaveValue(2);
    });

    it("saves the changed group with all its rows and returns to the list", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        change("ჯგუფის კოდი", " 1002 ");
        change("გაუქმება", "2027-06-01");
        change("მასწავლებლის დასრულება 1", "2026-10-01");
        fireEvent.click(screen.getByRole("button", { name: /მასწავლებლის დამატება/ }));
        change("მასწავლებელი 2", "6");
        change("მასწავლებლის დაწყება 2", "2026-10-01");
        fireEvent.click(screen.getAllByTitle("მოსწავლის წაშლა ჯგუფიდან")[1]);
        change("შენიშვნა 1", " new ");
        fireEvent.click(saveButton());

        expect(await screen.findByText("list page")).toBeInTheDocument();
        const [put] = changes(calls);
        expect(put.method).toBe("PUT");
        expect(put.url).toMatch(/\/groups\/7$/);
        expect(put.body).toEqual({
            academicYearId: 11,
            groupCode: "1002",
            courseId: 6,
            groupSizeId: 2,
            studentStatusId: 10,
            voidDate: "2027-06-01",
            teachers: [
                { id: 100, teacherContractId: 5, salarySchemaId: 8, startDate: "2026-09-01", endDate: "2026-10-01" },
                { id: 0, teacherContractId: 6, salarySchemaId: 11, startDate: "2026-10-01", endDate: null },
            ],
            students: [
                {
                    id: 200,
                    studentContractId: 20,
                    fourWeekHours: 12,
                    fourWeekFee: 70,
                    oneHourFee: 5.8333,
                    hoursCoefficient: 1,
                    startDate: "2026-09-01",
                    endDate: null,
                    note: "new",
                },
            ],
            dayTimePlaces: [
                { id: 300, weekDayId: 3, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 2, startDate: "2026-09-01", endDate: null },
            ],
        });
    });

    // generator error 5; the user chose to block the save (Access did not)
    it("marks overlapping teachers and does not save them", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        expect(screen.queryByText(/ჯგუფი არ შეინახება/)).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: /მასწავლებლის დამატება/ }));
        change("მასწავლებელი 2", "6");
        change("მასწავლებლის დაწყება 2", "2026-10-01");

        expect(screen.getByText(/ერთ დღეს ჯგუფს ორი მასწავლებელი ვერ ეყოლება/)).toBeInTheDocument();
        expect(screen.getByText(/ჯგუფი არ შეინახება/)).toBeInTheDocument();
        expect(screen.getByLabelText("მასწავლებელი 1").closest("tr")).toHaveClass("table-danger");
        expect(screen.getByLabelText("მასწავლებელი 2").closest("tr")).toHaveClass("table-danger");
        fireEvent.click(tab(/განრიგი/));
        fireEvent.click(saveButton());
        await flush();

        expect(changes(calls)).toHaveLength(0);
        expect(tab(/მასწავლებლები/)).toHaveAttribute("aria-selected", "true");

        change("მასწავლებლის დასრულება 1", "2026-10-01");
        expect(screen.queryByText(/ერთ დღეს ჯგუფს ორი მასწავლებელი/)).not.toBeInTheDocument();
        expect(screen.queryByText(/ჯგუფი არ შეინახება/)).not.toBeInTheDocument();
        expect(screen.getByLabelText("მასწავლებელი 1").closest("tr")).not.toHaveClass("table-danger");
        fireEvent.click(saveButton());
        await waitFor(() => expect(changes(calls)).toHaveLength(1));
    });

    // generator error 7
    it("marks two schedules of one week day with overlapping periods and does not save them", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/განრიგი/));

        fireEvent.click(screen.getByRole("button", { name: /განრიგის დამატება/ }));
        change("კვირის დღე 2", "3");
        change("დაწყების დრო 2", "19");
        change("ოთახი 2", "1");
        change("განრიგის დაწყება 2", "2026-09-15");

        expect(screen.getByText(/ერთ კვირის დღეზე ჯგუფს ორი განრიგი ვერ ექნება/)).toBeInTheDocument();
        expect(screen.getByText(/ჯგუფი არ შეინახება/)).toBeInTheDocument();
        expect(screen.getByLabelText("კვირის დღე 1").closest("tr")).toHaveClass("table-danger");
        expect(screen.getByLabelText("კვირის დღე 2").closest("tr")).toHaveClass("table-danger");
        fireEvent.click(tab(/მასწავლებლები/));
        fireEvent.click(saveButton());
        await flush();
        expect(changes(calls)).toHaveLength(0);
        expect(tab(/განრიგი/)).toHaveAttribute("aria-selected", "true");

        change("კვირის დღე 2", "1");
        expect(screen.queryByText(/ერთ კვირის დღეზე ჯგუფს ორი განრიგი/)).not.toBeInTheDocument();
        expect(screen.queryByText(/ჯგუფი არ შეინახება/)).not.toBeInTheDocument();
        expect(screen.getByLabelText("კვირის დღე 1").closest("tr")).not.toHaveClass("table-danger");
    });

    it("saves a chosen scheme, the student's period and the lesson hours and period", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        change("ხელფასის სქემა 1", "11");
        change("მოსწავლის დაწყება 1", "2026-09-05");
        change("მოსწავლის დასრულება 1", "2026-12-01");
        change("საათები 1", "2");
        change("განრიგის დაწყება 1", "2026-09-07");
        change("განრიგის დასრულება 1", "20.12.2026");
        fireEvent.click(saveButton());

        expect(await screen.findByText("list page")).toBeInTheDocument();
        expect(changes(calls)[0].body).toMatchObject({
            teachers: [{ id: 100, teacherContractId: 5, salarySchemaId: 11 }],
            students: [
                { id: 200, startDate: "2026-09-05", endDate: "2026-12-01" },
                { id: 201, startDate: "2026-09-01", endDate: "2026-10-01" },
            ],
            dayTimePlaces: [{ id: 300, hoursCount: 2, startDate: "2026-09-07", endDate: "2026-12-20" }],
        });
    });

    // the fields take what the server accepts: money with 4 decimals, positive tariffs and hours, an end after
    // the start
    it("offers inputs with the limits of the server", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        for (const [label, min] of [
            ["4 კვირის საათები 1", "0.01"],
            ["4 კვირის გადასახადი 1", "0.0001"],
            ["საათის ღირებულება 1", "0.0001"],
            ["საათის კოეფიციენტი 1", "0.01"],
            ["საათები 1", "0.01"],
        ]) {
            expect(screen.getByLabelText(label)).toHaveAttribute("min", min);
            expect(screen.getByLabelText(label)).toHaveAttribute("step", "any");
        }
        expect(screen.getByLabelText("მოსწავლის დასრულება 1")).toHaveAttribute("min", "2026-09-02");
        expect(screen.getByLabelText("განრიგის დასრულება 1")).toHaveAttribute("min", "2026-09-02");
        expect(screen.getByLabelText("შენიშვნა 1")).toHaveAttribute("maxLength", "255");
        expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveAttribute("maxLength", "5");
    });

    // a field outside the tabs is shown where it is; the open tab stays
    it("focuses a missing group field without changing the tab", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/მოსწავლეები/));

        change("ჯგუფის კოდი", "");
        fireEvent.click(saveButton());
        await flush();

        expect(changes(calls)).toHaveLength(0);
        expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveFocus();
        expect(tab(/მოსწავლეები/)).toHaveAttribute("aria-selected", "true");
    });

    it("waits for the lookups before showing the form", async () => {
        mockFetch((call) =>
            call.url.includes("/formlookups")
                ? new Promise<FetchReply>(() => {})
                : { status: 200, body: group }
        );

        renderEditor("/editor/7");
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(screen.queryByLabelText("ჯგუფის კოდი")).not.toBeInTheDocument();
    });

    // the form is noValidate: a missing field of a hidden tab opens that tab instead of failing silently
    it("opens the tab of a missing required field instead of saving", async () => {
        const calls = serve();
        const report = vi.spyOn(HTMLSelectElement.prototype, "reportValidity");
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/მოსწავლეები/));
        fireEvent.click(screen.getByRole("button", { name: /მოსწავლის დამატება/ }));
        fireEvent.click(tab(/მასწავლებლები/));

        fireEvent.click(saveButton());
        await flush();

        expect(changes(calls)).toHaveLength(0);
        expect(tab(/მოსწავლეები/)).toHaveAttribute("aria-selected", "true");
        expect(screen.getByLabelText("მოსწავლე 3")).toHaveFocus();
        // the browser shows its message at the field
        expect(report).toHaveBeenCalledTimes(1);
        expect(report.mock.contexts[0]).toBe(screen.getByLabelText("მოსწავლე 3"));
        report.mockRestore();
    });

    // every save shows the field again, also when it is the same field as the last time
    it("shows the missing field again on the next save", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        change("ჯგუფის კოდი", "");
        fireEvent.click(saveButton());
        await flush();
        screen.getByLabelText("საგანი").focus();

        fireEvent.click(saveButton());
        await flush();

        expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveFocus();
    });

    it("disables saving while the save runs", async () => {
        servePendingChanges();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        expect(saveButton()).toBeEnabled();
        expect(saveButton().querySelector(".spinner-border")).toBeNull();

        fireEvent.click(saveButton());

        await waitFor(() => expect(saveButton()).toBeDisabled());
        expect(saveButton().querySelector(".spinner-border")).not.toBeNull();
    });

    it("disables creating while the new group is saved", async () => {
        servePendingChanges();
        renderEditor("/editor");
        await screen.findByLabelText("ჯგუფის კოდი");
        change("ჯგუფის კოდი", "1011");
        change("საგანი", "7");
        change("მოსწავლის სტატუსი", "10");

        fireEvent.click(saveButton());

        await waitFor(() => expect(saveButton()).toBeDisabled());
        expect(saveButton().querySelector(".spinner-border")).not.toBeNull();
    });

    it("disables deleting while the delete runs", async () => {
        servePendingChanges();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        const deleteButton = screen.getByRole("button", { name: "წაშლა" });
        expect(deleteButton.querySelector(".spinner-border")).toBeNull();

        fireEvent.click(deleteButton);
        const dialog = await screen.findByRole("dialog");
        expect(within(dialog).getByText(/ჯგუფი "1001"/)).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(deleteButton).toBeDisabled());
        expect(deleteButton.querySelector(".spinner-border")).not.toBeNull();
    });

    it("shows only the error of the last save attempt", async () => {
        let attempt = 0;
        mockFetch((call) => {
            if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
            if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
            if (call.method === "GET") return { status: 200, body: group };
            attempt++;
            return attempt === 1
                ? { status: 409, body: { title: "FirstError", detail: "პირველი შეცდომა", status: 409 } }
                : { status: 400, body: { title: "SecondError", detail: "მეორე შეცდომა", status: 400 } };
        });
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(saveButton());
        expect(await screen.findByText(/პირველი შეცდომა/)).toBeInTheDocument();
        fireEvent.click(saveButton());

        expect(await screen.findByText(/მეორე შეცდომა/)).toBeInTheDocument();
        expect(screen.queryByText(/პირველი შეცდომა/)).not.toBeInTheDocument();
    });

    // the question can be asked again after every answer
    it("shows only the error of the last delete attempt", async () => {
        let attempt = 0;
        mockFetch((call) => {
            if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
            if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
            if (call.method === "GET") return { status: 200, body: group };
            attempt++;
            return {
                status: 409,
                body: { title: `DeleteError${attempt}`, detail: `წაშლის შეცდომა ${attempt}`, status: 409 },
            };
        });
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        const confirmDelete = async () => {
            fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));
            fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "დიახ" }));
        };

        await confirmDelete();
        expect(await screen.findByText(/წაშლის შეცდომა 1/)).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        await confirmDelete();

        expect(await screen.findByText(/წაშლის შეცდომა 2/)).toBeInTheDocument();
        expect(screen.queryByText(/წაშლის შეცდომა 1/)).not.toBeInTheDocument();
    });

    it("keeps the group when the delete is not confirmed", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "არა" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));

        expect(await screen.findByRole("dialog")).toBeInTheDocument();
        expect(changes(calls)).toHaveLength(0);
    });

    it("keeps the browser on the page when the form is submitted", async () => {
        serve();
        renderEditor("/editor/7");
        const form = (await screen.findByLabelText("ჯგუფის კოდი")).closest("form")!;
        const submit = createEvent.submit(form);

        fireEvent(form, submit);

        expect(submit.defaultPrevented).toBe(true);
        expect(await screen.findByText("list page")).toBeInTheDocument();
    });

    it("does not save an end that is not after the start", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/განრიგი/));
        change("განრიგის დასრულება 1", "2026-09-01");
        fireEvent.click(tab(/მასწავლებლები/));

        fireEvent.click(saveButton());
        await flush();

        expect(changes(calls)).toHaveLength(0);
        expect(tab(/განრიგი/)).toHaveAttribute("aria-selected", "true");
    });

    it("creates a new group in the current year with the Access defaults", async () => {
        const calls = serve();
        renderEditor("/editor");

        const code = await screen.findByLabelText("ჯგუფის კოდი");
        expect(screen.getByText("ახალი ჯგუფი")).toBeInTheDocument();
        expect(screen.getByLabelText("სასწ. წელი")).toHaveValue("11");
        expect(screen.getByLabelText("ჯგუფის ზომა")).toHaveValue("2");
        expect(tab(/მასწავლებლები \(0\)/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "შექმნა" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
        expect(screen.queryByLabelText("საჭიროებს გაკვეთილების დაზუსტებას")).not.toBeInTheDocument();
        fireEvent.change(code, { target: { value: "1011" } });
        change("საგანი", "7");
        change("მოსწავლის სტატუსი", "10");
        fireEvent.click(screen.getByRole("button", { name: /მასწავლებლის დამატება/ }));
        change("მასწავლებელი 1", "5");
        fireEvent.click(saveButton());

        expect(await screen.findByText("list page")).toBeInTheDocument();
        const [post] = changes(calls);
        expect(post.method).toBe("POST");
        expect(post.body).toEqual({
            academicYearId: 11,
            groupCode: "1011",
            courseId: 7,
            groupSizeId: 2,
            studentStatusId: 10,
            voidDate: null,
            teachers: [
                {
                    id: 0,
                    teacherContractId: 5,
                    salarySchemaId: 8,
                    startDate: todayDateInputValue(),
                    endDate: null,
                },
            ],
            students: [],
            dayTimePlaces: [],
        });
    });

    // part 20: a new group starts in the year chosen in the top menu
    it("starts a new group in the year chosen in the top menu", async () => {
        localStorage.setItem("selectedAcademicYearId", "10");
        serve();
        renderEditor("/editor");

        await screen.findByLabelText("ჯგუფის კოდი");
        expect(screen.getByLabelText("სასწ. წელი")).toHaveValue("10");
    });

    // the form is filled once: a year chosen later in the top menu does not clear it
    it("keeps the new group's input when a year is chosen in the top menu", async () => {
        serve();
        const store = createGroupsStore();
        renderGroupsOnRoute(<GroupEdit />, store, "/editor", "/editor");
        fireEvent.change(await screen.findByLabelText("ჯგუფის კოდი"), { target: { value: "1011" } });

        act(() => {
            store.dispatch(setSelectedAcademicYearId(10));
        });
        await flush();

        expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveValue("1011");
        expect(screen.getByLabelText("სასწ. წელი")).toHaveValue("11");
    });

    // the group query is skipped on a new form but still holds the group opened before
    it("shows a new group without the lessons flag of the group opened before", async () => {
        serve();
        render(
            <Provider store={createGroupsStore()}>
                <MemoryRouter initialEntries={["/editor/7"]}>
                    <Link to="/editor">new group</Link>
                    <Routes>
                        <Route path="/editor" element={<GroupEdit />} />
                        <Route path="/editor/:grpId" element={<GroupEdit />} />
                    </Routes>
                </MemoryRouter>
            </Provider>
        );
        await screen.findByLabelText("საჭიროებს გაკვეთილების დაზუსტებას");

        fireEvent.click(screen.getByRole("link", { name: "new group" }));

        await screen.findByText("ახალი ჯგუფი");
        expect(screen.queryByLabelText("საჭიროებს გაკვეთილების დაზუსტებას")).not.toBeInTheDocument();
    });

    it("shows the server error and stays on the page", async () => {
        serve({
            status: 409,
            body: { title: "GroupStudentIsInUse", detail: "მოსწავლეს უკვე აქვს გაკვეთილები", status: 409 },
        });
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(saveButton());

        expect(await screen.findByRole("alert")).toBeInTheDocument();
        expect(screen.queryByText("list page")).not.toBeInTheDocument();
    });

    it("does not delete a group with lessons and shows why", async () => {
        const calls = serve(conflict);
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "დიახ" }));

        await waitFor(() => expect(changes(calls)).toHaveLength(1));
        expect(changes(calls)[0].method).toBe("DELETE");
        expect(await screen.findByRole("alert")).toBeInTheDocument();
        expect(screen.queryByText("list page")).not.toBeInTheDocument();
    });

    it("deletes a group after confirmation", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "დიახ" }));

        expect(await screen.findByText("list page")).toBeInTheDocument();
        expect(changes(calls)[0].url).toMatch(/\/groups\/7$/);
    });

    it("keeps the group when the delete question is answered no", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: "წაშლა" }));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "არა" }));
        await flush();

        expect(changes(calls)).toHaveLength(0);
    });

    it("returns to the list without saving when closed", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByRole("button", { name: /დახურვა/ }));

        expect(await screen.findByText("list page")).toBeInTheDocument();
        expect(changes(calls)).toHaveLength(0);
    });

    it("shows the load error of a missing group", async () => {
        serve();

        renderEditor("/editor/99");

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });

    it("removes schedule and teacher rows from the form", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(screen.getByTitle("მასწავლებლის წაშლა"));
        fireEvent.click(screen.getByTitle("განრიგის სტრიქონის წაშლა"));
        expect(tab(/მასწავლებლები \(0\)/)).toBeInTheDocument();
        expect(tab(/განრიგი \(0\)/)).toBeInTheDocument();
        fireEvent.click(saveButton());

        await waitFor(() => expect(changes(calls)).toHaveLength(1));
        expect(changes(calls)[0].body).toMatchObject({ teachers: [], dayTimePlaces: [] });
    });

    // D64: one student contract twice in the group on one day
    it("marks two rows of one student contract with overlapping periods and does not save them", async () => {
        const calls = serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        fireEvent.click(tab(/მოსწავლეები/));

        fireEvent.click(screen.getByRole("button", { name: /მოსწავლის დამატება/ }));
        change("მოსწავლე 3", "20");
        change("მოსწავლის დაწყება 3", "2026-10-05");

        expect(screen.getByText(/ერთი მოსწავლე ჯგუფში ერთ დღეს ორჯერ ვერ იქნება/)).toBeInTheDocument();
        expect(screen.getByText(/ჯგუფი არ შეინახება/)).toBeInTheDocument();
        expect(screen.getByLabelText("მოსწავლე 1").closest("tr")).toHaveClass("table-danger");
        expect(screen.getByLabelText("მოსწავლე 2").closest("tr")).not.toHaveClass("table-danger");
        expect(screen.getByLabelText("მოსწავლე 3").closest("tr")).toHaveClass("table-danger");
        fireEvent.click(tab(/განრიგი/));
        fireEvent.click(saveButton());
        await flush();
        expect(changes(calls)).toHaveLength(0);
        expect(tab(/მოსწავლეები/)).toHaveAttribute("aria-selected", "true");

        change("მოსწავლის დასრულება 1", "2026-10-05");
        expect(screen.queryByText(/ერთი მოსწავლე ჯგუფში ერთ დღეს ორჯერ/)).not.toBeInTheDocument();
        expect(screen.queryByText(/ჯგუფი არ შეინახება/)).not.toBeInTheDocument();
        fireEvent.click(saveButton());
        await waitFor(() => expect(changes(calls)).toHaveLength(1));
    });

    it("offers the lesson generator only for a saved group", async () => {
        serve();
        renderEditor("/editor");
        await screen.findByLabelText("ჯგუფის კოდი");

        expect(screen.queryByRole("button", { name: /ამ ჯგუფის გაკვეთილები/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /ამ ჯგუფის ბოლო გაკვეთილი/ })).not.toBeInTheDocument();
    });

    // the generator uses the saved group: unsaved changes would not count
    it("disables the lesson generator while the form has unsaved changes", async () => {
        serve();
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        const lessons = screen.getByRole("button", { name: /ამ ჯგუფის გაკვეთილები/ });
        const lastLesson = screen.getByRole("button", { name: /ამ ჯგუფის ბოლო გაკვეთილი/ });
        expect(lessons).toBeEnabled();
        expect(screen.queryByText(/ჯერ შეინახეთ ცვლილებები/)).not.toBeInTheDocument();

        change("ჯგუფის კოდი", "1009");

        expect(lessons).toBeDisabled();
        expect(lastLesson).toBeDisabled();
        expect(screen.getByText(/ჯერ შეინახეთ ცვლილებები/)).toBeInTheDocument();

        change("ჯგუფის კოდი", "1001");
        expect(lessons).toBeEnabled();
    });

    it("generates the group lessons, shows the result and reloads the group", async () => {
        const calls = mockFetch((call) => {
            if (call.url.includes("/formlookups")) return { status: 200, body: lookups };
            if (call.url.includes("/studentcontracts")) return { status: 200, body: studentContracts };
            if (call.url.includes("/lessongenerator/")) return { status: 200, body: generation([changedGroup]) };
            return { status: 200, body: group };
        });
        renderEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");
        const groupLoads = () => calls.filter((c) => c.method === "GET" && c.url.endsWith("/groups/7")).length;
        const loadsBefore = groupLoads();

        fireEvent.click(screen.getByRole("button", { name: /ამ ჯგუფის გაკვეთილები/ }));

        expect(await screen.findByText(/შეიქმნა 1, შეიცვალა 1, წაიშალა 0 გაკვეთილი/)).toBeInTheDocument();
        expect(calls.find((c) => c.method === "POST")?.url).toBe(`${testBaseUrl}/lessongenerator/groups/7`);
        await waitFor(() => expect(groupLoads()).toBeGreaterThan(loadsBefore));
    });
});

// D183, D199: a user with the orders right sees the mode; in the orders mode the group changes only by orders
describe("GroupEdit in the orders mode", () => {
    // the group's initial order and a transfer from it into group 1002
    const groupOrders = [
        groupOrderRow({
            id: 31,
            orderType: 0,
            number: null,
            issueDate: null,
            orderDate: "2026-09-01T00:00:00",
            groupId: 7,
            groupCode: "1001",
        }),
        groupOrderRow({
            id: 32,
            orderType: 5,
            number: "26.3",
            groupId: 7,
            groupCode: "1001",
            targetGroupId: 8,
            targetGroupCode: "1002",
        }),
    ];

    interface IOrdersServer {
        isOrdersMode?: boolean;
        //D202: the group has an initial or an active create order
        canHaveOrders?: boolean;
        mode?: () => FetchReply | Promise<FetchReply>;
        //the list of group 7 instead of its initial order and the transfer
        rows?: IGroupOrderRow[];
    }

    // group 8 (1002) is the transfer's target, so its list has only the transfer
    function serveOrders({ isOrdersMode = true, canHaveOrders = true, mode, rows }: IOrdersServer = {}): FetchCall[] {
        return mockFetch((call) => {
            const path = call.url.slice(testBaseUrl.length).split("?")[0];
            if (path === "/grouporders/mode")
                return (
                    mode?.() ?? {
                        status: 200,
                        body: {
                            isOrdersMode,
                            transitionDate: isOrdersMode ? "2026-11-26T00:00:00" : null,
                            switchedByUserName: null,
                            switchedAt: null,
                        },
                    }
                );
            if (path === "/grouporders/formlookups")
                return {
                    status: 200,
                    body: {
                        ...groupOrderLookups,
                        //the other group's flag differs, so the page must read its own group's
                        groups: [
                            { ...groupLookup(7, "1001", 11), canHaveOrders },
                            { ...groupLookup(8, "1002", 11), canHaveOrders: !canHaveOrders },
                        ],
                    },
                };
            if (path === "/grouporders/rowsdata") {
                const groupId = decodeFilterSortRequest(call.url).filterFields.find(
                    (f) => f.fieldName === "groupId"
                )?.value;
                const listRows = groupId === "8" ? [groupOrders[1]] : (rows ?? groupOrders);
                return { status: 200, body: { allRowsCount: listRows.length, offset: 0, rows: listRows } };
            }
            if (path === "/groups/formlookups") return { status: 200, body: lookups };
            if (path === "/groups/studentcontracts") return { status: 200, body: studentContracts };
            if (path === "/groups/7") return { status: 200, body: group };
            if (path === "/groups/8") return { status: 200, body: group8 };
            if (call.method === "GET") return { status: 404, body: {} };
            return { status: 200, body: undefined };
        });
    }

    function renderOrdersEditor(url: string) {
        const path = url === "/editor" ? "/editor" : "/editor/:grpId";
        return renderGroupsOnRoute(<GroupEdit />, createGroupsStore("withRight", undefined, true), path, url);
    }

    const ordersPaths = (calls: FetchCall[]) =>
        calls
            .filter((c) => c.url.includes("/grouporders/"))
            .map((c) => c.url.slice(testBaseUrl.length).split("?")[0]);

    it("shows the group read-only, without saving or deleting", async () => {
        serveOrders();
        renderOrdersEditor("/editor/7");

        expect(await screen.findByLabelText("ჯგუფის კოდი")).toBeDisabled();
        expect(screen.getByLabelText("ჯგუფის კოდი")).toHaveValue("1001");
        expect(screen.getByLabelText("სასწ. წელი")).toBeDisabled();
        expect(screen.getByLabelText("გაუქმება")).toBeDisabled();
        expect(screen.getByLabelText("მასწავლებელი 1")).toBeDisabled();
        expect(
            screen.getByText("ჯგუფის ყოველი ცვლილება ბრძანებით კეთდება, ამიტომ ფორმა მხოლოდ სანახავია.")
        ).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /შენახვა/ })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "წაშლა" })).not.toBeInTheDocument();
        expect(screen.getByTitle("მასწავლებლის წაშლა")).toBeDisabled();
        expect(screen.getByRole("button", { name: /დახურვა/ })).toBeEnabled();
    });

    // the tab buttons stay outside the read-only parts
    it("still switches the tabs, whose contents are read-only", async () => {
        serveOrders();
        renderOrdersEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(tab(/მოსწავლეები/));

        expect(tab(/მოსწავლეები/)).toHaveAttribute("aria-selected", "true");
        expect(screen.getByLabelText("მოსწავლე 1")).toBeDisabled();
        expect(screen.getByLabelText("შენიშვნა 2")).toBeDisabled();
        fireEvent.click(tab(/განრიგი/));
        expect(screen.getByLabelText("კვირის დღე 1")).toBeDisabled();
    });

    // D198: the generator works as before
    it("keeps the lesson generator", async () => {
        serveOrders();
        renderOrdersEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        expect(screen.getByRole("button", { name: /ამ ჯგუფის გაკვეთილები/ })).toBeEnabled();
        expect(screen.getByRole("button", { name: /ამ ჯგუფის ბოლო გაკვეთილი/ })).toBeEnabled();
    });

    // the list's own fields could still send the form
    it("does not save the read-only form when it is submitted", async () => {
        const calls = serveOrders();
        const { container } = renderOrdersEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.submit(container.querySelector("form")!);
        await flush();

        expect(changes(calls)).toEqual([]);
    });

    it("lists the group's orders with links to them", async () => {
        const calls = serveOrders();
        renderOrdersEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        const initial = await screen.findByRole("link", { name: "საწყისი მდგომარეობა" });
        expect(initial).toHaveAttribute("href", "/groupOrderEdit/31");
        expect(screen.getByRole("link", { name: "გადაყვანა: 1001 → 1002" })).toHaveAttribute(
            "href",
            "/groupOrderEdit/32"
        );
        expect(screen.getByText("26.3")).toBeInTheDocument();
        expect(screen.getByText("01.09.2026")).toBeInTheDocument();
        const list = calls.find((c) => c.url.includes("/grouporders/rowsdata"));
        expect(decodeFilterSortRequest(list!.url)).toEqual({
            offset: 0,
            rowsCount: 10,
            filterFields: [{ fieldName: "groupId", value: "7" }],
            sortByFields: [],
        });

        fireEvent.click(initial);

        expect(await screen.findByText("order page")).toBeInTheDocument();
        expect(screen.getByTestId("location")).toHaveTextContent("/groupOrderEdit/31");
    });

    // as on the orders list; a paused create order has no group yet (D186), so the server sends none here
    it("shows the status of a paused order", async () => {
        serveOrders({ rows: [groupOrderRow({ id: 33, orderType: 1, isPaused: true, groupId: 7 })] });
        renderOrdersEditor("/editor/7");

        expect(await screen.findByText("დაპაუზებული")).toBeInTheDocument();
    });

    // React Router keeps the mounted page when only the group changes: the list must not stay the old group's
    it("shows the orders of the group the page switches to", async () => {
        const calls = serveOrders();
        render(
            <Provider store={createGroupsStore("withRight", undefined, true)}>
                <MemoryRouter initialEntries={["/editor/7"]}>
                    <Link to="/editor/8">group 8</Link>
                    <Routes>
                        <Route path="/editor/:grpId" element={<GroupEdit />} />
                    </Routes>
                </MemoryRouter>
            </Provider>
        );
        await screen.findByRole("link", { name: "საწყისი მდგომარეობა" });

        fireEvent.click(screen.getByRole("link", { name: "group 8" }));

        expect(await screen.findByText("ჯგუფი 1002")).toBeInTheDocument();
        expect(await screen.findByRole("link", { name: "გადაყვანა: 1001 → 1002" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "საწყისი მდგომარეობა" })).not.toBeInTheDocument();
        const lists = calls.filter((c) => c.url.includes("/grouporders/rowsdata"));
        expect(decodeFilterSortRequest(lists[lists.length - 1].url).filterFields).toEqual([
            { fieldName: "groupId", value: "8" },
        ]);
    });

    // D199: the orders 2–10 of this group start on its page
    it("opens a new order of the group by its type", async () => {
        const calls = serveOrders();
        renderOrdersEditor("/editor/7");
        await screen.findByLabelText("ჯგუფის კოდი");

        fireEvent.click(await screen.findByRole("button", { name: "ახალი ბრძანება" }));
        const first = await screen.findByRole("link", { name: "მასწავლებლის შეცვლა" });
        const items = Array.from(first.parentElement!.querySelectorAll("a")).map((a) => [
            a.textContent,
            a.getAttribute("href"),
        ]);
        expect(items).toEqual([
            ["მასწავლებლის შეცვლა", "/groupOrderEdit?orderType=2&groupId=7"],
            ["მოსწავლეების დამატება", "/groupOrderEdit?orderType=3&groupId=7"],
            ["მოსწავლეების გაყვანა", "/groupOrderEdit?orderType=4&groupId=7"],
            ["გადაყვანა", "/groupOrderEdit?orderType=5&groupId=7"],
            ["განრიგის შეცვლა", "/groupOrderEdit?orderType=6&groupId=7"],
            ["ჯგუფის დახურვა", "/groupOrderEdit?orderType=7&groupId=7"],
            ["მოსწავლის საფასურის შეცვლა", "/groupOrderEdit?orderType=8&groupId=7"],
            ["მასწავლებლის სქემის შეცვლა", "/groupOrderEdit?orderType=9&groupId=7"],
            ["კვირის საათების შეცვლა", "/groupOrderEdit?orderType=10&groupId=7"],
        ]);
        fireEvent.click(first);

        expect(await screen.findByText("new order page")).toBeInTheDocument();
        expect(screen.getByTestId("location")).toHaveTextContent("/groupOrderEdit?orderType=2&groupId=7");
        //whether the group can have orders comes from its year's groups
        expect(calls.find((c) => c.url.includes("/grouporders/formlookups"))?.url).toBe(
            `${testBaseUrl}/grouporders/formlookups?academicYearId=11`
        );
    });

    // D202: without an initial or create order the group cannot change by orders
    it("offers no new order to a group without an initial or create order and tells why", async () => {
        serveOrders({ canHaveOrders: false });
        renderOrdersEditor("/editor/7");

        expect(
            await screen.findByText(
                "ჯგუფის ყოველი ცვლილება ბრძანებით კეთდება, ამიტომ ფორმა მხოლოდ სანახავია. ამ ჯგუფს საწყისი ან " +
                    "შექმნის ბრძანება არ აქვს და ბრძანებით ვერ შეიცვლება."
            )
        ).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "ახალი ბრძანება" })).not.toBeInTheDocument();
    });

    // D199: a new group starts with its create order
    it("opens the create order instead of a new group", async () => {
        serveOrders();
        renderOrdersEditor("/editor");

        expect(await screen.findByText("new order page")).toBeInTheDocument();
        expect(screen.getByTestId("location")).toHaveTextContent("/groupOrderEdit?orderType=1");
    });

    // the redirect replaces the new group page, so going back does not open it again
    it("leaves no new group page behind the create order", async () => {
        serveOrders();
        render(
            <Provider store={createGroupsStore("withRight", undefined, true)}>
                <MemoryRouter initialEntries={["/groups", "/editor"]} initialIndex={1}>
                    <Routes>
                        <Route path="/editor" element={<GroupEdit />} />
                        <Route path="/groups" element={<div>list page</div>} />
                        <Route path="/groupOrderEdit" element={<div>new order page</div>} />
                    </Routes>
                    <BackButton />
                </MemoryRouter>
            </Provider>
        );
        await screen.findByText("new order page");

        fireEvent.click(screen.getByRole("button", { name: "test back" }));

        expect(await screen.findByText("list page")).toBeInTheDocument();
    });

    it("keeps the form editable in the groups mode", async () => {
        const calls = serveOrders({ isOrdersMode: false });
        renderOrdersEditor("/editor/7");

        expect(await screen.findByLabelText("ჯგუფის კოდი")).toBeEnabled();
        expect(screen.getByLabelText("მასწავლებელი 1")).toBeEnabled();
        expect(saveButton()).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "წაშლა" })).toBeInTheDocument();
        expect(screen.queryByText(/ბრძანებით კეთდება/)).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "ახალი ბრძანება" })).not.toBeInTheDocument();
        await flush();
        //neither the orders list nor the year's orders lookups are needed
        expect(ordersPaths(calls)).toEqual(["/grouporders/mode"]);
    });

    it("opens a new group in the groups mode", async () => {
        serveOrders({ isOrdersMode: false });
        renderOrdersEditor("/editor");

        expect(await screen.findByText("ახალი ჯგუფი")).toBeInTheDocument();
        expect(screen.getByTestId("location")).toHaveTextContent("/editor");
    });

    // the mode endpoint checks the orders right: without it the page works as in the groups mode
    it("does not ask for the mode without the orders right", async () => {
        const calls = serveOrders();
        renderEditor("/editor/7");

        expect(await screen.findByLabelText("ჯგუფის კოდი")).toBeEnabled();
        await flush();
        expect(ordersPaths(calls)).toEqual([]);
    });

    // the form is filled (its year's contracts are asked for), only the mode is missing
    it("waits for the mode before showing the form", async () => {
        const calls = serveOrders({ mode: () => new Promise<FetchReply>(() => {}) });
        renderOrdersEditor("/editor/7");
        await waitFor(() => expect(calls.some((c) => c.url.includes("/groups/studentcontracts"))).toBe(true));
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(screen.queryByLabelText("ჯგუფის კოდი")).not.toBeInTheDocument();
    });

    it("waits for the mode before opening a new group", async () => {
        const calls = serveOrders({ mode: () => new Promise<FetchReply>(() => {}) });
        renderOrdersEditor("/editor");
        await waitFor(() => expect(calls.some((c) => c.url.includes("/groups/studentcontracts"))).toBe(true));
        await flush();

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(screen.queryByText("ახალი ჯგუფი")).not.toBeInTheDocument();
    });

    it("shows the load problem when the mode cannot be loaded", async () => {
        serveOrders({ mode: () => ({ status: 500, body: { title: "Boom", detail: "server failed", status: 500 } }) });
        renderOrdersEditor("/editor/7");

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
