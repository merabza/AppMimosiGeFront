//groupActivity.test.ts

import { describe, expect, it } from "vitest";
import { groupFirstActiveDay, type IGroupActivityRows } from "./groupActivity";

const row = (startDate: string, endDate = "") => ({ startDate, endDate });

function rows(changes: Partial<IGroupActivityRows> = {}): IGroupActivityRows {
    return {
        teachers: [row("2026-09-01")],
        students: [row("2026-09-01")],
        dayTimePlaces: [row("2026-09-01")],
        voidDate: "",
        ...changes,
    };
}

// D196, D200: the server's GroupActivity.FirstActiveDay
describe("groupFirstActiveDay", () => {
    it("is the day the teacher, a student and the schedule all start on", () => {
        expect(groupFirstActiveDay(rows())).toBe("2026-09-01");
    });

    it("waits for the last of the three to start", () => {
        expect(groupFirstActiveDay(rows({ teachers: [row("2026-09-05")] }))).toBe("2026-09-05");
        expect(groupFirstActiveDay(rows({ students: [row("2026-09-07")] }))).toBe("2026-09-07");
        expect(groupFirstActiveDay(rows({ dayTimePlaces: [row("2026-09-03")] }))).toBe("2026-09-03");
    });

    // [start, end): a row does not count on its end day
    it("skips a gap between two teachers that the students meet", () => {
        const gap = rows({
            teachers: [row("2026-09-01", "2026-09-05"), row("2026-09-10")],
            students: [row("2026-09-05")],
        });

        expect(groupFirstActiveDay(gap)).toBe("2026-09-10");
    });

    it("finds the first day whatever the order of the rows", () => {
        const unordered = rows({
            teachers: [row("2026-10-01"), row("2026-09-01", "2026-10-01")],
            students: [row("2026-09-15"), row("2026-09-02", "2026-09-03")],
        });

        expect(groupFirstActiveDay(unordered)).toBe("2026-09-02");
    });

    it.each([
        ["teacher", { teachers: [] }],
        ["student", { students: [] }],
        ["schedule", { dayTimePlaces: [] }],
    ])("is null without a %s row", (_, changes) => {
        expect(groupFirstActiveDay(rows(changes))).toBeNull();
    });

    // VoidDate > d (D190)
    it("is null when the group is void on the day it would start", () => {
        expect(groupFirstActiveDay(rows({ voidDate: "2026-09-01" }))).toBeNull();
        expect(groupFirstActiveDay(rows({ voidDate: "2026-08-15" }))).toBeNull();
    });

    it("counts the day before the void date", () => {
        expect(groupFirstActiveDay(rows({ voidDate: "2026-09-02" }))).toBe("2026-09-01");
    });

    it("ignores a row without a start date", () => {
        expect(groupFirstActiveDay(rows({ teachers: [row(""), row("2026-09-04")] }))).toBe("2026-09-04");
    });

    it("never counts a row that ends before it starts", () => {
        expect(groupFirstActiveDay(rows({ teachers: [row("2026-09-05", "2026-09-05")] }))).toBeNull();
    });
});
