//initialGroupOrderForm.test.ts

import { describe, expect, it } from "vitest";
import { newStudentRow, newTeacherRow } from "../groups/groupForm";
import { initialOrder } from "../testUtils/groupOrderEditTestData";
import { groupOrderToForm, type IGroupOrderForm } from "./groupOrderForm";
import {
    hasInitialOrderOverlaps,
    initialGroupFirstActiveDay,
    initialOrderDate,
    initialOrderOverlaps,
    initialOrderRequest,
    initialStudentRows,
    initialTeacherRows,
} from "./initialGroupOrderForm";

// 1201's initial order: teacher 6 until 01.10, then teacher 5; student 20 and the schedule from 01.09
function initialForm(change: (form: IGroupOrderForm) => IGroupOrderForm = (f) => f): IGroupOrderForm {
    return change(groupOrderToForm(initialOrder));
}

describe("initialTeacherRows", () => {
    it("takes every teacher line with its dates", () => {
        const rows = initialTeacherRows(initialOrder);

        expect(rows).toEqual([
            { key: rows[0].key, id: 61, teacherContractId: "6", salarySchemaId: "11", startDate: "2026-09-01", endDate: "2026-10-01" },
            { key: rows[1].key, id: 62, teacherContractId: "5", salarySchemaId: "8", startDate: "2026-10-01", endDate: "" },
        ]);
    });

    // the teachers' section adds rows with groupForm's keys
    it("gives keys that a new row of the teachers' section does not repeat", () => {
        const keys = [...initialTeacherRows(initialOrder).map((r) => r.key), newTeacherRow("").key];

        expect(new Set(keys).size).toBe(3);
    });
});

describe("initialStudentRows", () => {
    // D196: the hours are stored in the line
    it("takes every student line with its hours, fees, dates and note", () => {
        const rows = initialStudentRows(initialOrder);

        expect(rows).toEqual([
            {
                key: rows[0].key,
                id: 63,
                studentContractId: "20",
                studentContractName: "Gamma Gia / 6.001",
                fourWeekHours: "12",
                fourWeekFee: "70",
                oneHourFee: "5.8333",
                hoursCoefficient: "1",
                startDate: "2026-09-01",
                endDate: "",
                note: "old note",
            },
        ]);
        expect(rows[0].key).not.toBe(newStudentRow("").key);
    });

    it("leaves missing values empty", () => {
        const line = initialOrder.students[0];
        const rows = initialStudentRows({
            ...initialOrder,
            students: [{ ...line, fourWeekHours: null, fourWeekFee: null, oneHourFee: null, hoursCoefficient: null, note: null }],
        });

        expect(rows[0]).toMatchObject({ fourWeekHours: "", fourWeekFee: "", oneHourFee: "", hoursCoefficient: "", note: "" });
    });
});

// D196, D222: the initial order's date is the group's first active day
describe("initialOrderDate", () => {
    it("is the first day of the rows", () => {
        expect(initialGroupFirstActiveDay(initialForm())).toBe("2026-09-01");
        expect(initialOrderDate(initialForm((f) => ({ ...f, orderDate: "2026-08-20" })))).toBe("2026-09-01");
    });

    it("follows a changed row", () => {
        const later = initialForm((f) => ({
            ...f,
            initialTeachers: [{ ...f.initialTeachers[0], startDate: "2026-09-08" }, f.initialTeachers[1]],
        }));

        expect(initialOrderDate(later)).toBe("2026-09-08");
    });

    it("counts the void date", () => {
        expect(initialGroupFirstActiveDay(initialForm((f) => ({ ...f, voidDate: "2026-09-01" })))).toBeNull();
    });

    it("keeps the order's date when the group is never active", () => {
        const withoutTeachers = initialForm((f) => ({ ...f, initialTeachers: [] }));

        expect(initialGroupFirstActiveDay(withoutTeachers)).toBeNull();
        expect(initialOrderDate(withoutTeachers)).toBe("2026-09-01");
    });
});

describe("initialOrderOverlaps", () => {
    it("marks nothing for the initial order's rows", () => {
        const overlaps = initialOrderOverlaps(initialForm());

        expect(overlaps).toEqual({ teachers: new Set(), students: new Set(), dayTimePlaces: new Set() });
        expect(hasInitialOrderOverlaps(overlaps)).toBe(false);
    });

    // the group editor's checks: generator errors 5 and 7, D64
    it("marks overlapping teachers, students and schedule rows", () => {
        const form = initialForm((f) => ({
            ...f,
            initialTeachers: [{ ...f.initialTeachers[0], endDate: "2026-10-02" }, f.initialTeachers[1]],
            initialStudents: [...f.initialStudents, { ...f.initialStudents[0], key: -1, id: 0, startDate: "2026-11-01" }],
            dayTimePlaces: [...f.dayTimePlaces, { ...f.dayTimePlaces[0], key: -2, id: 0 }],
        }));

        const overlaps = initialOrderOverlaps(form);

        expect(overlaps.teachers).toEqual(new Set(form.initialTeachers.map((t) => t.key)));
        expect(overlaps.students).toEqual(new Set(form.initialStudents.map((s) => s.key)));
        expect(overlaps.dayTimePlaces).toEqual(new Set([form.dayTimePlaces[0].key, -2]));
        expect(hasInitialOrderOverlaps(overlaps)).toBe(true);
    });

    it.each(["teachers", "students", "dayTimePlaces"] as const)("counts an overlap of the %s alone", (part) => {
        const overlaps = { teachers: new Set<number>(), students: new Set<number>(), dayTimePlaces: new Set<number>() };
        overlaps[part].add(1);

        expect(hasInitialOrderOverlaps(overlaps)).toBe(true);
    });
});

describe("initialOrderRequest", () => {
    // GroupOrderRequestValidator: no group, the group fields, the void date, every line with its dates and hours
    it("sends the group's fields and rows with their dates and the students' hours", () => {
        const form = initialForm((f) => ({
            ...f,
            groupCode: " 1201 ",
            voidDate: "2027-06-01",
            initialTeachers: [f.initialTeachers[0], { ...f.initialTeachers[1], salarySchemaId: "" }],
            initialStudents: [{ ...f.initialStudents[0], fourWeekHours: "8", note: "  " }],
        }));

        expect(initialOrderRequest(form)).toEqual({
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
                { id: 62, teacherContractId: 5, salarySchemaId: null, startDate: "2026-10-01", endDate: null },
            ],
            students: [
                {
                    id: 63,
                    studentContractId: 20,
                    fourWeekHours: 8,
                    fourWeekFee: 70,
                    oneHourFee: 5.8333,
                    hoursCoefficient: 1,
                    startDate: "2026-09-01",
                    endDate: null,
                    note: null,
                },
            ],
            dayTimePlaces: [
                { id: 64, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 1, startDate: "2026-09-01", endDate: null },
                { id: 65, weekDayId: 3, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 2, startDate: "2026-09-01", endDate: null },
            ],
        });
    });

    it("sends the date of the first active day and no void date when it is empty", () => {
        const request = initialOrderRequest(
            initialForm((f) => ({ ...f, initialStudents: [{ ...f.initialStudents[0], startDate: "2026-09-15" }] }))
        );

        expect(request.orderDate).toBe("2026-09-15");
        expect(request.voidDate).toBeNull();
    });
});
