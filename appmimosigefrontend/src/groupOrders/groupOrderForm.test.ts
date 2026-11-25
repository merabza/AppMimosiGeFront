//groupOrderForm.test.ts

import { describe, expect, it } from "vitest";
import type { IGroupOrder, IGroupOrderStudentTariff } from "../redux/types/groupOrdersTypes";
import type { IGroupStudent, IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import { newDayTimePlaceRow, type IDayTimePlaceFormRow } from "../groups/groupForm";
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
    withAcademicYear,
    withDayTimePlaces,
    withGroup,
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
            teacher: { id: 0, teacherContractId: "", salarySchemaId: "" },
            students: [],
            dayTimePlaces: [],
            linesWeeklyHours: null,
        });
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
    it("is a create order's own schedule", () => {
        expect(formWeeklyHours(form(1, { dayTimePlaces: [scheduleRow("1", "2")], linesWeeklyHours: 5 }))).toBe(2);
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
});

describe("withGroup", () => {
    it("keeps the added students, whose fees follow the new group's hours", () => {
        const before = form(3, { groupId: "5", students: [studentLine()], linesWeeklyHours: 3 });

        expect(withGroup(before, "6")).toEqual({ ...before, groupId: "6" });
    });

    it.each([4, 5])("clears the students and the target of order %d, which belong to the old group", (orderType) => {
        const before = form(orderType, { groupId: "5", targetGroupId: "6", students: [studentLine()], linesWeeklyHours: 3 });

        expect(withGroup(before, "7")).toEqual({
            ...before,
            groupId: "7",
            targetGroupId: "",
            students: [],
            linesWeeklyHours: null,
        });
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
