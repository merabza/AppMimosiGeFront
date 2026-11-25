//groupOrderForm.test.ts

import { describe, expect, it } from "vitest";
import type {
    IGroupOrder,
    IGroupOrderGroupState,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudent, IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import { newDayTimePlaceRow, type IDayTimePlaceFormRow } from "../groups/groupForm";
import { initialOrder } from "../testUtils/groupOrderEditTestData";
import {
    alreadyInGroupKeys,
    checkCurrentStudent,
    formWeeklyHours,
    groupOrderFormToRequest,
    groupOrderLookupsArgs,
    groupOrderToForm,
    type IGroupOrderForm,
    type IOrderStudentLine,
    isCreateOrderPaused,
    newGroupOrderForm,
    newOrderStudentLine,
    repeatedWeekDayKeys,
    scheduleWeeklyHours,
    selectOrderStudentContract,
    uncheckCurrentStudent,
    usesOwnScheduleHours,
    withAcademicYear,
    withDayTimePlaces,
    withGroup,
    withGroupState,
    withLinesWeeklyHours,
} from "./groupOrderForm";

// a create order (1) as the server returns it: lines without dates
const createOrder: IGroupOrder = {
    id: 33,
    orderType: 1,
    number: "26.16",
    issueDate: "2026-11-24T00:00:00",
    orderDate: "2026-12-01T00:00:00",
    isPaused: false,
    academicYearId: 11,
    groupId: 12,
    targetGroupId: null,
    groupCode: "1206",
    courseId: 3,
    groupSizeId: 4,
    studentStatusId: 2,
    voidDate: null,
    organizationName: "org",
    signerTitle: "title",
    signerName: "signer",
    createdByUserName: "manager",
    createdAt: "2026-11-24T10:00:00",
    changedByUserName: null,
    changedAt: null,
    teachers: [{ id: 51, teacherContractId: 5, salarySchemaId: 8, startDate: null, endDate: null }],
    students: [
        {
            id: 52,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 12,
            fourWeekFee: 70,
            oneHourFee: 5.8333,
            hoursCoefficient: 1,
            note: "first",
            startDate: null,
            endDate: null,
        },
    ],
    dayTimePlaces: [
        { id: 53, weekDayId: 1, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
        { id: 54, weekDayId: 3, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
    ],
};

// a removal order (4): its lines have no tariff
const removeOrder: IGroupOrder = {
    ...createOrder,
    id: 32,
    orderType: 4,
    groupId: 5,
    groupCode: null,
    courseId: null,
    groupSizeId: null,
    studentStatusId: null,
    teachers: [],
    students: [
        {
            id: 42,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: null,
            fourWeekFee: null,
            oneHourFee: null,
            hoursCoefficient: null,
            note: null,
            startDate: null,
            endDate: null,
        },
    ],
    dayTimePlaces: [],
};

function studentLine(changes: Partial<IOrderStudentLine> = {}): IOrderStudentLine {
    return {
        key: 1,
        id: 0,
        studentContractId: "20",
        studentContractName: "Gamma Gia / 6.001",
        hoursCoefficient: "1",
        oneHourFee: "6",
        fourWeekFee: "72",
        note: "",
        ...changes,
    };
}

function scheduleRow(weekDayId: string, hoursCount: string): IDayTimePlaceFormRow {
    return { ...newDayTimePlaceRow(""), weekDayId, lessonStartTimeId: "17", hoursCount, roomId: "1" };
}

function form(orderType: number, changes: Partial<IGroupOrderForm> = {}): IGroupOrderForm {
    return { ...newGroupOrderForm(orderType, "2026-12-01", 11, null), ...changes };
}

const currentStudent: IGroupStudent = {
    id: 200,
    studentContractId: 20,
    studentContractName: "Gamma Gia / 6.001",
    fourWeekHours: 12,
    fourWeekFee: 70,
    oneHourFee: 5.8333,
    hoursCoefficient: 1,
    startDate: "2026-09-01T00:00:00",
    endDate: null,
    note: "old note",
};

const tariffs: IGroupOrderStudentTariff[] = [
    { studentContractId: 20, fourWeekHours: 8, fourWeekFee: 80, oneHourFee: 10, hoursCoefficient: 1 },
];

describe("newGroupOrderForm", () => {
    it("starts a create order today in the default year with Access's group size", () => {
        expect(newGroupOrderForm(1, "2026-11-25", 11, null)).toEqual({
            orderType: 1,
            orderDate: "2026-11-25",
            academicYearId: "11",
            groupId: "",
            targetGroupId: "",
            groupCode: "",
            courseId: "",
            groupSizeId: "2",
            studentStatusId: "",
            voidDate: "",
            teacher: { id: 0, teacherContractId: "", salarySchemaId: "" },
            initialTeachers: [],
            initialStudents: [],
            students: [],
            dayTimePlaces: [],
            scheduleEdited: false,
            linesWeeklyHours: null,
        });
    });

    // D188: the new schedule follows the group's current one until it is changed
    it.each([6, 10])("starts order %i with a schedule that follows the group's", (orderType) => {
        expect(newGroupOrderForm(orderType, "2026-11-25", 11, 5).scheduleEdited).toBe(false);
    });

    it("starts another order without a group size", () => {
        expect(newGroupOrderForm(3, "2026-11-25", 11, null)).toMatchObject({
            orderType: 3,
            academicYearId: "11",
            groupId: "",
            groupSizeId: "",
        });
    });

    // from a group's page: the list's year comes with the group's state
    it("takes the given group without a year", () => {
        expect(newGroupOrderForm(2, "2026-11-25", 11, 5)).toMatchObject({ academicYearId: "", groupId: "5" });
    });

    it("leaves a group out of a create order, which makes its own group", () => {
        expect(newGroupOrderForm(1, "2026-11-25", 11, 5)).toMatchObject({ academicYearId: "11", groupId: "" });
    });

    it("leaves the year empty without a default year", () => {
        expect(newGroupOrderForm(3, "2026-11-25", null, null).academicYearId).toBe("");
    });
});

describe("groupOrderToForm", () => {
    it("fills the form of a create order", () => {
        const loaded = groupOrderToForm(createOrder);

        expect(loaded).toMatchObject({
            orderType: 1,
            orderDate: "2026-12-01",
            academicYearId: "11",
            groupId: "12",
            targetGroupId: "",
            groupCode: "1206",
            courseId: "3",
            groupSizeId: "4",
            studentStatusId: "2",
            teacher: { id: 51, teacherContractId: "5", salarySchemaId: "8" },
            linesWeeklyHours: null,
        });
        expect(loaded.students).toEqual([
            {
                key: loaded.students[0].key,
                id: 52,
                studentContractId: "20",
                studentContractName: "Gamma Gia / 6.001",
                hoursCoefficient: "1",
                oneHourFee: "5.8333",
                fourWeekFee: "70",
                note: "first",
            },
        ]);
        expect(loaded.dayTimePlaces).toMatchObject([
            { id: 53, weekDayId: "1", lessonStartTimeId: "17", hoursCount: "1.5", roomId: "1", startDate: "", endDate: "" },
            { id: 54, weekDayId: "3", lessonStartTimeId: "19", hoursCount: "1.5", roomId: "2", startDate: "", endDate: "" },
        ]);
    });

    // the schedule tab adds rows with groupForm's keys: the loaded rows take theirs from the same counter
    it("gives the schedule rows keys that a new row in the schedule tab does not repeat", () => {
        const loaded = groupOrderToForm(createOrder);
        const keys = [...loaded.dayTimePlaces.map((d) => d.key), newDayTimePlaceRow("").key];

        expect(new Set(keys).size).toBe(3);
    });

    it("gives every student line its own key", () => {
        const twoLines = groupOrderToForm({ ...createOrder, students: [...createOrder.students, ...createOrder.students] });

        expect(twoLines.students[0].key).not.toBe(twoLines.students[1].key);
    });

    it("fills a removal order without a tariff, a teacher or group fields", () => {
        const loaded = groupOrderToForm(removeOrder);

        expect(loaded).toMatchObject({
            orderType: 4,
            groupId: "5",
            groupCode: "",
            courseId: "",
            groupSizeId: "",
            studentStatusId: "",
            teacher: { id: 0, teacherContractId: "", salarySchemaId: "" },
            dayTimePlaces: [],
        });
        expect(loaded.students[0]).toMatchObject({ id: 42, hoursCoefficient: "", oneHourFee: "", fourWeekFee: "", note: "" });
    });

    it("fills the target group of a transfer", () => {
        expect(groupOrderToForm({ ...removeOrder, orderType: 5, targetGroupId: 6 }).targetGroupId).toBe("6");
    });

    // a saved schedule order keeps its own schedule
    it("does not wait for the group's schedule", () => {
        expect(groupOrderToForm({ ...createOrder, orderType: 6 }).scheduleEdited).toBe(true);
    });

    // D196: the group's rows with their dates, the students' hours and the void date
    it("fills an initial order's rows with their dates", () => {
        const loaded = groupOrderToForm(initialOrder);

        expect(loaded).toMatchObject({
            orderType: 0,
            orderDate: "2026-09-01",
            groupId: "5",
            groupCode: "1201",
            voidDate: "",
            teacher: { id: 0, teacherContractId: "", salarySchemaId: "" },
            students: [],
        });
        expect(loaded.initialTeachers.map((t) => [t.id, t.startDate, t.endDate])).toEqual([
            [61, "2026-09-01", "2026-10-01"],
            [62, "2026-10-01", ""],
        ]);
        expect(loaded.initialStudents).toMatchObject([{ id: 63, fourWeekHours: "12", startDate: "2026-09-01", endDate: "" }]);
        expect(loaded.dayTimePlaces).toMatchObject([
            { id: 64, weekDayId: "1", startDate: "2026-09-01", endDate: "" },
            { id: 65, weekDayId: "3", startDate: "2026-09-01", endDate: "" },
        ]);
    });

    it("fills an initial order's void date", () => {
        expect(groupOrderToForm({ ...initialOrder, voidDate: "2027-06-01T00:00:00" }).voidDate).toBe("2027-06-01");
    });

    it("leaves the rows of the initial order out of another order", () => {
        expect(groupOrderToForm(createOrder)).toMatchObject({ initialTeachers: [], initialStudents: [], voidDate: "" });
    });
});

describe("groupOrderFormToRequest", () => {
    it("sends a create order's group fields, teacher, students and schedule without dates or hours", () => {
        expect(groupOrderFormToRequest({ ...groupOrderToForm(createOrder), groupCode: " 1206 " })).toEqual({
            orderType: 1,
            orderDate: "2026-12-01",
            groupId: null,
            targetGroupId: null,
            academicYearId: 11,
            groupCode: "1206",
            courseId: 3,
            groupSizeId: 4,
            studentStatusId: 2,
            voidDate: null,
            teachers: [{ id: 51, teacherContractId: 5, salarySchemaId: 8, startDate: null, endDate: null }],
            students: [
                {
                    id: 52,
                    studentContractId: 20,
                    fourWeekHours: null,
                    fourWeekFee: 70,
                    oneHourFee: 5.8333,
                    hoursCoefficient: 1,
                    note: "first",
                    startDate: null,
                    endDate: null,
                },
            ],
            dayTimePlaces: [
                { id: 53, weekDayId: 1, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
                { id: 54, weekDayId: 3, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
            ],
        });
    });

    // D186: the server pauses a create order without a teacher
    it("sends no teacher when none is chosen", () => {
        expect(groupOrderFormToRequest(form(1)).teachers).toEqual([]);
    });

    // D187: the server writes the contract's main scheme
    it("sends no scheme when none is chosen", () => {
        const request = groupOrderFormToRequest(
            form(2, { groupId: "5", teacher: { id: 0, teacherContractId: "6", salarySchemaId: "" } })
        );

        expect(request.teachers).toEqual([
            { id: 0, teacherContractId: 6, salarySchemaId: null, startDate: null, endDate: null },
        ]);
    });

    it("sends a teacher change with the group and the teacher only", () => {
        expect(
            groupOrderFormToRequest(
                form(2, {
                    groupId: "5",
                    targetGroupId: "6",
                    groupCode: "x",
                    teacher: { id: 61, teacherContractId: "6", salarySchemaId: "11" },
                    students: [studentLine()],
                    dayTimePlaces: [scheduleRow("1", "2")],
                })
            )
        ).toEqual({
            orderType: 2,
            orderDate: "2026-12-01",
            groupId: 5,
            targetGroupId: null,
            academicYearId: null,
            groupCode: null,
            courseId: null,
            groupSizeId: null,
            studentStatusId: null,
            voidDate: null,
            teachers: [{ id: 61, teacherContractId: 6, salarySchemaId: 11, startDate: null, endDate: null }],
            students: [],
            dayTimePlaces: [],
        });
    });

    it("sends the added students with their tariffs and notes", () => {
        const request = groupOrderFormToRequest(
            form(3, {
                groupId: "5",
                teacher: { id: 0, teacherContractId: "6", salarySchemaId: "11" },
                students: [studentLine({ id: 41, note: "  trial  " }), studentLine({ studentContractId: "22", note: " " })],
            })
        );

        expect(request.teachers).toEqual([]);
        expect(request.students).toEqual([
            {
                id: 41,
                studentContractId: 20,
                fourWeekHours: null,
                fourWeekFee: 72,
                oneHourFee: 6,
                hoursCoefficient: 1,
                note: "trial",
                startDate: null,
                endDate: null,
            },
            {
                id: 0,
                studentContractId: 22,
                fourWeekHours: null,
                fourWeekFee: 72,
                oneHourFee: 6,
                hoursCoefficient: 1,
                note: null,
                startDate: null,
                endDate: null,
            },
        ]);
    });

    it("sends the removed students without a tariff", () => {
        const request = groupOrderFormToRequest(form(4, { groupId: "5", students: [studentLine({ id: 42, note: "moved" })] }));

        expect(request.students).toEqual([
            {
                id: 42,
                studentContractId: 20,
                fourWeekHours: null,
                fourWeekFee: null,
                oneHourFee: null,
                hoursCoefficient: null,
                note: "moved",
                startDate: null,
                endDate: null,
            },
        ]);
    });

    it("sends a transfer with its target group", () => {
        const request = groupOrderFormToRequest(form(5, { groupId: "5", targetGroupId: "6", students: [studentLine()] }));

        expect(request).toMatchObject({ orderType: 5, groupId: 5, targetGroupId: 6 });
        expect(request.students).toHaveLength(1);
    });

    it("sends a closing order with its group only", () => {
        const request = groupOrderFormToRequest(form(7, { groupId: "5", students: [studentLine()] }));

        expect(request).toMatchObject({ orderType: 7, groupId: 5, targetGroupId: null, teachers: [], students: [], dayTimePlaces: [] });
    });

    it("sends an empty choice as null", () => {
        expect(groupOrderFormToRequest(form(3)).groupId).toBeNull();
        expect(groupOrderFormToRequest(form(5)).targetGroupId).toBeNull();
        expect(groupOrderFormToRequest(form(1, { academicYearId: "" })).academicYearId).toBeNull();
    });

    // D188
    it("sends a schedule change with the group and the new schedule only", () => {
        expect(
            groupOrderFormToRequest(
                form(6, {
                    groupId: "5",
                    teacher: { id: 0, teacherContractId: "6", salarySchemaId: "11" },
                    students: [studentLine()],
                    dayTimePlaces: [{ ...scheduleRow("1", "1.5"), id: 71, startDate: "2026-12-01" }],
                })
            )
        ).toEqual({
            orderType: 6,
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
            students: [],
            dayTimePlaces: [
                { id: 71, weekDayId: 1, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
            ],
        });
    });

    // D189
    it("sends a fee change with the students' new tariffs", () => {
        const request = groupOrderFormToRequest(
            form(8, { groupId: "5", students: [studentLine({ id: 81, note: "new price" })], dayTimePlaces: [scheduleRow("1", "2")] })
        );

        expect(request).toMatchObject({ orderType: 8, groupId: 5, teachers: [], dayTimePlaces: [] });
        expect(request.students).toEqual([
            {
                id: 81,
                studentContractId: 20,
                fourWeekHours: null,
                fourWeekFee: 72,
                oneHourFee: 6,
                hoursCoefficient: 1,
                note: "new price",
                startDate: null,
                endDate: null,
            },
        ]);
    });

    it("sends a scheme change with the current teacher's line", () => {
        const request = groupOrderFormToRequest(
            form(9, { groupId: "5", teacher: { id: 85, teacherContractId: "5", salarySchemaId: "11" }, students: [studentLine()] })
        );

        expect(request).toMatchObject({ orderType: 9, groupId: 5, students: [], dayTimePlaces: [] });
        expect(request.teachers).toEqual([
            { id: 85, teacherContractId: 5, salarySchemaId: 11, startDate: null, endDate: null },
        ]);
    });

    it("sends no teacher line when the group has no current teacher", () => {
        expect(groupOrderFormToRequest(form(9, { groupId: "5" })).teachers).toEqual([]);
    });

    // D209
    it("sends a weekly hours change with its schedule and every student", () => {
        const request = groupOrderFormToRequest(
            form(10, { groupId: "5", students: [studentLine({ id: 91 })], dayTimePlaces: [scheduleRow("1", "2.5")] })
        );

        expect(request).toMatchObject({
            orderType: 10,
            groupId: 5,
            teachers: [],
            students: [{ id: 91, studentContractId: 20, fourWeekHours: null, fourWeekFee: 72, oneHourFee: 6 }],
            dayTimePlaces: [{ id: 0, weekDayId: 1, hoursCount: 2.5, startDate: null, endDate: null }],
        });
    });

    // D196: the group's rows with their dates; the group is not sent
    it("sends an initial order like the group editor", () => {
        const request = groupOrderFormToRequest(groupOrderToForm(initialOrder));

        expect(request).toMatchObject({ orderType: 0, orderDate: "2026-09-01", groupId: null, groupCode: "1201" });
        expect(request.teachers).toHaveLength(2);
        expect(request.students[0]).toMatchObject({ id: 63, fourWeekHours: 12, startDate: "2026-09-01" });
    });
});

describe("groupOrderLookupsArgs", () => {
    it("asks a create order's lookups by its year", () => {
        expect(groupOrderLookupsArgs(form(1), undefined)).toEqual({ academicYearId: 11 });
    });

    // D186 code suggestion, D218 default tariffs
    it("asks a create order's code suggestion and default tariffs", () => {
        expect(
            groupOrderLookupsArgs(form(1, { studentStatusId: "2", courseId: "3", groupSizeId: "4" }), 33)
        ).toEqual({ academicYearId: 11, studentStatusId: 2, courseId: 3, groupSizeId: 4, orderId: 33 });
    });

    it("asks the default tariffs only with both the course and the group size", () => {
        expect(groupOrderLookupsArgs(form(1, { courseId: "3", groupSizeId: "" }), undefined)).toEqual({
            academicYearId: 11,
        });
    });

    it("never asks a group's state for a create order", () => {
        expect(groupOrderLookupsArgs(form(1, { groupId: "5" }), undefined)).toEqual({ academicYearId: 11 });
    });

    it("asks a group's state on the order date, without the edited order", () => {
        const args = groupOrderLookupsArgs(form(3, { groupId: "5", studentStatusId: "2" }), 31);

        expect(args).toEqual({ academicYearId: 11, orderDate: "2026-12-01", grpId: 5, orderId: 31 });
        //the order of the query string
        expect(Object.keys(args)).toEqual(["academicYearId", "orderDate", "grpId", "orderId"]);
    });

    it("asks a transfer's target group too", () => {
        expect(groupOrderLookupsArgs(form(5, { groupId: "5", targetGroupId: "6" }), undefined)).toEqual({
            academicYearId: 11,
            orderDate: "2026-12-01",
            grpId: 5,
            targetGrpId: 6,
        });
    });

    it("asks no target group for another order", () => {
        expect(groupOrderLookupsArgs(form(4, { groupId: "5", targetGroupId: "6" }), undefined)).not.toHaveProperty(
            "targetGrpId"
        );
    });

    it.each(["", "2026-12", "01.12.2026"])("asks no state while the date is %j", (orderDate) => {
        expect(groupOrderLookupsArgs(form(3, { groupId: "5", orderDate }), undefined)).toEqual({ academicYearId: 11 });
    });

    it("asks no state without a group", () => {
        expect(groupOrderLookupsArgs(form(5, { targetGroupId: "6" }), undefined)).toEqual({ academicYearId: 11 });
    });

    // from a group's page: the year is not known yet
    it("asks the state of a group without a year", () => {
        expect(groupOrderLookupsArgs(form(2, { academicYearId: "", groupId: "5" }), undefined)).toEqual({
            orderDate: "2026-12-01",
            grpId: 5,
        });
    });

    // the initial order's own group: its state before the order would have no rows
    it("asks an initial order's year contracts only", () => {
        expect(groupOrderLookupsArgs(groupOrderToForm(initialOrder), 30)).toEqual({ academicYearId: 11, orderId: 30 });
    });
});

describe("isCreateOrderPaused", () => {
    const complete = { teacher: { id: 0, teacherContractId: "5", salarySchemaId: "8" }, dayTimePlaces: [scheduleRow("1", "2")] };

    it("is false with a teacher and a schedule", () => {
        expect(isCreateOrderPaused(form(1, complete))).toBe(false);
    });

    it("is true without a teacher", () => {
        expect(isCreateOrderPaused(form(1, { ...complete, teacher: { id: 0, teacherContractId: "", salarySchemaId: "8" } }))).toBe(
            true
        );
    });

    it("is true without a schedule", () => {
        expect(isCreateOrderPaused(form(1, { ...complete, dayTimePlaces: [] }))).toBe(true);
    });
});

describe("scheduleWeeklyHours", () => {
    it("sums the hours of every row", () => {
        expect(scheduleWeeklyHours([scheduleRow("1", "1.5"), scheduleRow("3", "1,5"), scheduleRow("5", "")])).toBe(3);
    });

    it("is 0 without rows", () => {
        expect(scheduleWeeklyHours([])).toBe(0);
    });
});

describe("formWeeklyHours", () => {
    it.each([1, 10])("is the own schedule of order %i", (orderType) => {
        expect(formWeeklyHours(form(orderType, { dayTimePlaces: [scheduleRow("1", "2")], linesWeeklyHours: 5 }))).toBe(2);
    });

    it.each([
        [1, true],
        [10, true],
        [3, false],
        [6, false],
        [8, false],
    ])("tells whether order %i counts the hours with its own schedule: %s", (orderType, own) => {
        expect(usesOwnScheduleHours(orderType)).toBe(own);
    });

    it("is the hours from the lookups for another order", () => {
        expect(formWeeklyHours(form(3, { dayTimePlaces: [scheduleRow("1", "2")], linesWeeklyHours: 5 }))).toBe(5);
        expect(formWeeklyHours(form(3))).toBeNull();
    });
});

describe("withDayTimePlaces", () => {
    const before = form(1, { dayTimePlaces: [scheduleRow("1", "3")], students: [studentLine({ fourWeekFee: "72" })] });

    // D187: the hours change the fee, the one hour fee stays
    it("recalculates the students' fees with the new weekly hours", () => {
        const rows = [...before.dayTimePlaces, scheduleRow("3", "1")];

        const after = withDayTimePlaces(before, rows);

        expect(after.dayTimePlaces).toBe(rows);
        expect(after.students[0]).toMatchObject({ oneHourFee: "6", fourWeekFee: "96" });
    });

    it("keeps the students when the weekly hours stay", () => {
        const rows = [{ ...before.dayTimePlaces[0], roomId: "2" }];

        expect(withDayTimePlaces(before, rows).students).toBe(before.students);
    });

    // without a schedule the fee stays rather than becoming 0
    it("keeps the fees when the schedule is emptied", () => {
        expect(withDayTimePlaces(before, []).students[0].fourWeekFee).toBe("72");
    });
});

describe("withLinesWeeklyHours", () => {
    it("keeps the lines when the hours come first: a saved order keeps its fees", () => {
        const before = form(3, { students: [studentLine({ fourWeekFee: "70" })] });

        const after = withLinesWeeklyHours(before, 3);

        expect(after.linesWeeklyHours).toBe(3);
        expect(after.students).toBe(before.students);
    });

    it("recalculates the lines when the hours change", () => {
        const before = form(3, { linesWeeklyHours: 3, students: [studentLine({ fourWeekFee: "72" })] });

        expect(withLinesWeeklyHours(before, 2).students[0].fourWeekFee).toBe("48");
    });

    it("keeps the same form when the hours stay", () => {
        const before = form(3, { linesWeeklyHours: 3 });

        expect(withLinesWeeklyHours(before, 3)).toBe(before);
    });
});

describe("withAcademicYear", () => {
    it("changes only the year of a create order", () => {
        const before = form(1, { groupCode: "1203", students: [studentLine()] });

        expect(withAcademicYear(before, "10")).toEqual({ ...before, academicYearId: "10" });
    });

    it("changes only the year of an initial order, whose group field it is", () => {
        const before = groupOrderToForm(initialOrder);

        expect(withAcademicYear(before, "10")).toEqual({ ...before, academicYearId: "10" });
    });

    // the groups and the contracts belong to the list's year
    it("clears the groups and the students of another order", () => {
        const before = form(5, { groupId: "5", targetGroupId: "6", students: [studentLine()], linesWeeklyHours: 3 });

        expect(withAcademicYear(before, "10")).toEqual({
            ...before,
            academicYearId: "10",
            groupId: "",
            targetGroupId: "",
            students: [],
            linesWeeklyHours: null,
        });
    });

    it("clears a schedule order's new schedule, which the next group's schedule fills", () => {
        const before = form(6, { groupId: "5", dayTimePlaces: [scheduleRow("1", "2")], scheduleEdited: true });

        expect(withAcademicYear(before, "10")).toMatchObject({ groupId: "", dayTimePlaces: [], scheduleEdited: false });
    });
});

describe("withGroup", () => {
    it("keeps the added students, whose fees follow the new group's hours", () => {
        const before = form(3, { groupId: "5", students: [studentLine()], linesWeeklyHours: 3 });

        expect(withGroup(before, "6")).toEqual({ ...before, groupId: "6" });
    });

    it.each([4, 5, 8])("clears the students and the target of order %d, which belong to the old group", (orderType) => {
        const before = form(orderType, { groupId: "5", targetGroupId: "6", students: [studentLine()], linesWeeklyHours: 3 });

        expect(withGroup(before, "7")).toEqual({
            ...before,
            groupId: "7",
            targetGroupId: "",
            students: [],
            linesWeeklyHours: null,
        });
    });

    // D188: the new group's current schedule fills it again
    it.each([6, 10])("clears the new schedule and the students of order %d", (orderType) => {
        const before = form(orderType, {
            groupId: "5",
            dayTimePlaces: [scheduleRow("1", "2")],
            scheduleEdited: true,
            students: [studentLine()],
        });

        expect(withGroup(before, "7")).toMatchObject({ groupId: "7", dayTimePlaces: [], scheduleEdited: false, students: [] });
    });

    it("keeps the schedule and the teacher of a teacher change", () => {
        const before = form(2, { groupId: "5", teacher: { id: 0, teacherContractId: "6", salarySchemaId: "11" } });

        expect(withGroup(before, "7")).toEqual({ ...before, groupId: "7" });
    });

    // the next group's current teacher comes with its state; the line keeps its id and the chosen scheme
    it("clears the teacher of a scheme change", () => {
        const before = form(9, { groupId: "5", teacher: { id: 85, teacherContractId: "5", salarySchemaId: "11" } });

        expect(withGroup(before, "7").teacher).toEqual({ id: 85, teacherContractId: "", salarySchemaId: "11" });
    });
});

describe("withGroupState", () => {
    const current = (changes: Partial<IGroupStudent> = {}): IGroupStudent => ({ ...currentStudent, ...changes });

    // 1201 on the order date: teacher 5 with the scheme 8, a schedule of 3 hours, student 20
    function state(changes: Partial<IGroupOrderGroupState> = {}): IGroupOrderGroupState {
        return {
            grpId: 5,
            groupCode: "1201",
            academicYearId: 11,
            courseId: 3,
            groupSizeId: 4,
            studentStatusId: 2,
            voidDate: null,
            startDate: "2026-09-01T00:00:00",
            isActive: true,
            canHaveOrders: true,
            weeklyHours: 3,
            teachers: [{ id: 100, teacherContractId: 5, salarySchemaId: 8, startDate: "2026-09-01T00:00:00", endDate: null }],
            students: [current()],
            dayTimePlaces: [
                { id: 300, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 1, startDate: "2026-09-01T00:00:00", endDate: null },
                { id: 301, weekDayId: 3, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 2, startDate: "2026-09-01T00:00:00", endDate: null },
            ],
            ...changes,
        };
    }

    // D188: the new schedule starts as the current one
    it("fills a new schedule order's schedule with the current one", () => {
        const after = withGroupState(form(6, { groupId: "5" }), state(), []);

        expect(after.scheduleEdited).toBe(false);
        expect(after.dayTimePlaces).toMatchObject([
            { id: 0, weekDayId: "1", lessonStartTimeId: "19", hoursCount: "1.5", roomId: "1" },
            { id: 0, weekDayId: "3", lessonStartTimeId: "17", hoursCount: "1.5", roomId: "2" },
        ]);
    });

    // a date change keeps the typed schedule
    it("keeps a schedule that is already filled", () => {
        const before = form(6, { groupId: "5", dayTimePlaces: [scheduleRow("1", "3")], scheduleEdited: true });

        expect(withGroupState(before, state(), [])).toBe(before);
    });

    // D209: every current student, with the row's old tariff and note
    it("gives a weekly hours change every current student with the old tariff", () => {
        const after = withGroupState(form(10, { groupId: "5" }), state(), []);

        expect(after.students).toEqual([
            {
                key: after.students[0].key,
                id: 0,
                studentContractId: "20",
                studentContractName: "Gamma Gia / 6.001",
                hoursCoefficient: "1",
                oneHourFee: "5.8333",
                fourWeekFee: "70",
                note: "old note",
            },
        ]);
    });

    // D187: the hours change the fee, the one hour fee stays
    it("counts a new student's fee with the new schedule's hours", () => {
        const before = form(10, {
            groupId: "5",
            dayTimePlaces: [scheduleRow("1", "2.5"), scheduleRow("3", "1.5")],
            scheduleEdited: true,
        });

        expect(withGroupState(before, state(), []).students[0]).toMatchObject({ oneHourFee: "5.8333", fourWeekFee: "93.3328" });
    });

    it("keeps the students' lines in the order of the current students and drops the others", () => {
        const kept = studentLine({ key: 7, id: 91, studentContractId: "21", fourWeekFee: "80" });
        const gone = studentLine({ key: 8, id: 92, studentContractId: "22" });
        const before = form(10, {
            groupId: "5",
            dayTimePlaces: [scheduleRow("1", "3")],
            scheduleEdited: true,
            students: [gone, kept],
        });

        const after = withGroupState(
            before,
            state({ students: [current(), current({ id: 201, studentContractId: 21, studentContractName: "Delta Dan / 6.002" })] }),
            []
        );

        expect(after.students.map((s) => s.studentContractId)).toEqual(["20", "21"]);
        expect(after.students[1]).toBe(kept);
    });

    it("takes back a saved line of a student who is current again", () => {
        const saved = studentLine({ key: 9, id: 93, note: "saved" });

        expect(withGroupState(form(10, { groupId: "5" }), state(), [saved]).students).toEqual([saved]);
    });

    it("keeps the same form when the students and the schedule are there", () => {
        const before = withGroupState(form(10, { groupId: "5" }), state(), []);

        expect(withGroupState(before, state(), [])).toBe(before);
    });

    it("gives no students when none is in the group on the order date", () => {
        expect(withGroupState(form(10, { groupId: "5" }), state({ students: [] }), []).students).toEqual([]);
    });

    // D189: the current teacher changes the scheme; the line's id and the chosen scheme stay
    it("takes the current teacher into a scheme change", () => {
        const before = form(9, { groupId: "5", teacher: { id: 85, teacherContractId: "", salarySchemaId: "11" } });

        expect(withGroupState(before, state(), []).teacher).toEqual({ id: 85, teacherContractId: "5", salarySchemaId: "11" });
    });

    it("clears the teacher of a scheme change when the group has none", () => {
        const before = form(9, { groupId: "5", teacher: { id: 0, teacherContractId: "5", salarySchemaId: "11" } });

        expect(withGroupState(before, state({ teachers: [] }), []).teacher.teacherContractId).toBe("");
    });

    it("keeps the same scheme change when its teacher is the current one", () => {
        const before = form(9, { groupId: "5", teacher: { id: 0, teacherContractId: "5", salarySchemaId: "11" } });

        expect(withGroupState(before, state(), [])).toBe(before);
    });

    it.each([2, 3, 4, 5, 7, 8])("does not change order %i", (orderType) => {
        const before = form(orderType, { groupId: "5", students: [studentLine()] });

        expect(withGroupState(before, state(), [])).toBe(before);
    });
});

describe("newOrderStudentLine", () => {
    it("starts a new line with the coefficient 1 and without fees", () => {
        const line = newOrderStudentLine();

        expect(line).toEqual({
            key: line.key,
            id: 0,
            studentContractId: "",
            studentContractName: "",
            hoursCoefficient: "1",
            oneHourFee: "",
            fourWeekFee: "",
            note: "",
        });
        expect(newOrderStudentLine().key).not.toBe(line.key);
    });
});

describe("selectOrderStudentContract", () => {
    const contract: IGroupStudentContractLookup = { scId: 20, name: "Gamma Gia / 6.001", tariffs: [] };

    it("takes the contract's default tariff", () => {
        const line = selectOrderStudentContract(newOrderStudentLine(), contract, tariffs, 2);

        expect(line).toMatchObject({
            studentContractId: "20",
            studentContractName: "Gamma Gia / 6.001",
            hoursCoefficient: "1",
            oneHourFee: "10",
            fourWeekFee: "80",
        });
    });

    it("keeps the tariff when the contract has no default", () => {
        const line = selectOrderStudentContract(studentLine({ studentContractId: "" }), { ...contract, scId: 22 }, tariffs, 2);

        expect(line).toMatchObject({ studentContractId: "22", oneHourFee: "6", fourWeekFee: "72" });
    });

    it("clears the contract", () => {
        expect(selectOrderStudentContract(studentLine(), undefined, tariffs, 2)).toMatchObject({
            studentContractId: "",
            studentContractName: "",
            oneHourFee: "6",
        });
    });
});

describe("checkCurrentStudent", () => {
    // D189: a removal writes its note into the ended row, so the row's note is the default
    it("adds a removal line with the row's note", () => {
        const after = checkCurrentStudent(form(4, { groupId: "5" }), currentStudent, [], tariffs);

        expect(after.students).toEqual([
            {
                key: after.students[0].key,
                id: 0,
                studentContractId: "20",
                studentContractName: "Gamma Gia / 6.001",
                hoursCoefficient: "1",
                oneHourFee: "",
                fourWeekFee: "",
                note: "old note",
            },
        ]);
    });

    it("adds a transfer line with the default tariff and the target's hours", () => {
        const after = checkCurrentStudent(form(5, { groupId: "5", linesWeeklyHours: 3 }), currentStudent, [], tariffs);

        expect(after.students[0]).toMatchObject({
            studentContractId: "20",
            hoursCoefficient: "1",
            oneHourFee: "10",
            fourWeekFee: "120",
            note: "old note",
        });
    });

    // D189: the new tariff starts as the old one; the fee is the row's while the formula gives the row's hours
    it("adds a fee change line with the row's tariff and note", () => {
        const after = checkCurrentStudent(form(8, { groupId: "5", linesWeeklyHours: 3 }), currentStudent, [], tariffs);

        expect(after.students[0]).toMatchObject({
            id: 0,
            studentContractId: "20",
            hoursCoefficient: "1",
            oneHourFee: "5.8333",
            fourWeekFee: "70",
            note: "old note",
        });
    });

    it("recalculates a fee change line's fee when the formula's hours differ from the row's", () => {
        const after = checkCurrentStudent(form(8, { groupId: "5", linesWeeklyHours: 2 }), currentStudent, [], tariffs);

        expect(after.students[0]).toMatchObject({ oneHourFee: "5.8333", fourWeekFee: "46.6664" });
    });

    it("takes back the saved line of the student with its id and values", () => {
        const saved = studentLine({ key: 99, id: 42, note: "saved" });

        const after = checkCurrentStudent(form(5, { groupId: "5", linesWeeklyHours: 3 }), currentStudent, [saved], tariffs);

        expect(after.students).toEqual([saved]);
    });

    it("keeps the form when the student is already checked", () => {
        const before = form(4, { students: [studentLine()] });

        expect(checkCurrentStudent(before, currentStudent, [], tariffs)).toBe(before);
    });

    it("leaves an empty note empty", () => {
        const after = checkCurrentStudent(form(4), { ...currentStudent, note: null }, [], tariffs);

        expect(after.students[0].note).toBe("");
    });
});

describe("uncheckCurrentStudent", () => {
    it("removes the student's line", () => {
        const before = form(4, { students: [studentLine(), studentLine({ key: 2, studentContractId: "21" })] });

        expect(uncheckCurrentStudent(before, "20").students.map((s) => s.studentContractId)).toEqual(["21"]);
    });
});

describe("repeatedWeekDayKeys", () => {
    it("marks every row of a week day that is there twice", () => {
        const rows = [scheduleRow("1", "1"), scheduleRow("3", "1"), scheduleRow("1", "2"), scheduleRow("", "1"), scheduleRow("", "1")];

        expect(repeatedWeekDayKeys(rows)).toEqual(new Set([rows[0].key, rows[2].key]));
    });

    it("marks nothing when every week day is there once", () => {
        expect(repeatedWeekDayKeys([scheduleRow("1", "1"), scheduleRow("3", "1")]).size).toBe(0);
    });
});

describe("alreadyInGroupKeys", () => {
    it("marks the lines whose student is in the group on the order date", () => {
        const lines = [studentLine({ key: 1 }), studentLine({ key: 2, studentContractId: "22" })];

        expect(alreadyInGroupKeys(lines, [currentStudent])).toEqual(new Set([1]));
    });
});
