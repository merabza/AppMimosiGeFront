//groupOrderSchedule.test.ts

import { describe, expect, it } from "vitest";
import type { IGroupDayTimePlace } from "../redux/types/groupsTypes";
import { type IDayTimePlaceFormRow, newDayTimePlaceRow } from "../groups/groupForm";
import {
    isSameSchedule,
    scheduleHasOrderWeekDay,
    scheduleRowsFrom,
    weekDayIdOf,
} from "./groupOrderSchedule";

function current(weekDayId: number, lessonStartTimeId: number, hoursCount: number, roomId: number): IGroupDayTimePlace {
    return {
        id: 300 + weekDayId,
        weekDayId,
        lessonStartTimeId,
        hoursCount,
        roomId,
        startDate: "2026-09-01T00:00:00",
        endDate: null,
    };
}

function formRow(weekDayId: string, lessonStartTimeId: string, hoursCount: string, roomId: string): IDayTimePlaceFormRow {
    return { ...newDayTimePlaceRow(""), weekDayId, lessonStartTimeId, hoursCount, roomId };
}

const schedule = [current(1, 19, 1.5, 1), current(3, 17, 1.5, 2)];

describe("scheduleRowsFrom", () => {
    // D188: the new schedule starts as the current one, as new lines of the order
    it("copies the current schedule into new rows without dates", () => {
        const rows = scheduleRowsFrom(schedule);

        expect(rows).toEqual([
            { key: rows[0].key, id: 0, weekDayId: "1", lessonStartTimeId: "19", hoursCount: "1.5", roomId: "1", startDate: "", endDate: "" },
            { key: rows[1].key, id: 0, weekDayId: "3", lessonStartTimeId: "17", hoursCount: "1.5", roomId: "2", startDate: "", endDate: "" },
        ]);
    });

    // the schedule tab adds rows with groupForm's keys
    it("gives keys that a new row of the schedule tab does not repeat", () => {
        const keys = [...scheduleRowsFrom(schedule).map((r) => r.key), newDayTimePlaceRow("").key];

        expect(new Set(keys).size).toBe(3);
    });
});

describe("isSameSchedule", () => {
    it("is true for the same rows in another order", () => {
        expect(isSameSchedule([formRow("3", "17", "1.5", "2"), formRow("1", "19", "1.5", "1")], schedule)).toBe(true);
    });

    // GeneratorHours.Tolerance (D153)
    it("compares the hours with the server's tolerance", () => {
        expect(isSameSchedule([formRow("1", "19", "1.50005", "1"), formRow("3", "17", "1.5", "2")], schedule)).toBe(true);
        expect(isSameSchedule([formRow("1", "19", "1.6", "1"), formRow("3", "17", "1.5", "2")], schedule)).toBe(false);
    });

    it.each([
        ["day", formRow("2", "17", "1.5", "2")],
        ["time", formRow("3", "19", "1.5", "2")],
        ["room", formRow("3", "17", "1.5", "1")],
        ["incomplete row", formRow("3", "17", "", "2")],
    ])("is false for another %s", (_, row) => {
        expect(isSameSchedule([formRow("1", "19", "1.5", "1"), row], schedule)).toBe(false);
    });

    it("is false for another number of rows", () => {
        expect(isSameSchedule([formRow("1", "19", "1.5", "1")], schedule)).toBe(false);
        expect(
            isSameSchedule([formRow("1", "19", "1.5", "1"), formRow("3", "17", "1.5", "2"), formRow("3", "17", "1.5", "2")], schedule)
        ).toBe(false);
    });

    it("matches a current row once", () => {
        expect(isSameSchedule([formRow("1", "19", "1.5", "1"), formRow("1", "19", "1.5", "1")], schedule)).toBe(false);
    });

    it("is true for two empty schedules", () => {
        expect(isSameSchedule([], [])).toBe(true);
    });
});

describe("weekDayIdOf", () => {
    // WeekDays: 1 = Monday … 7 = Sunday, like the server
    it.each([
        ["2026-11-30", 1],
        ["2026-12-01", 2],
        ["2026-11-25", 3],
        ["2026-11-28", 6],
        ["2026-11-29", 7],
    ])("gives %s the week day %i", (date, weekDayId) => {
        expect(weekDayIdOf(date)).toBe(weekDayId);
    });

    it.each(["", "30.11.2026", "2026-11"])("gives null for %j", (date) => {
        expect(weekDayIdOf(date)).toBeNull();
    });
});

describe("scheduleHasOrderWeekDay", () => {
    const rows = [formRow("1", "19", "1.5", "1"), formRow("3", "17", "1.5", "2")];

    it("is true when a row is on the order date's week day", () => {
        expect(scheduleHasOrderWeekDay(rows, "2026-11-25")).toBe(true);
    });

    it("is false when no row is on that week day", () => {
        expect(scheduleHasOrderWeekDay(rows, "2026-12-01")).toBe(false);
        expect(scheduleHasOrderWeekDay([], "2026-11-25")).toBe(false);
    });

    it("does not check a date that is not known yet", () => {
        expect(scheduleHasOrderWeekDay([], "")).toBe(true);
    });
});
