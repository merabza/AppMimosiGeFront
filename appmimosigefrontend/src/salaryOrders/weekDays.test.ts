//weekDays.test.ts

import { describe, expect, it } from "vitest";
import { defaultWorkingWeekDayIds, toggleWeekDay, weekDayNames } from "./weekDays";

describe("weekDays", () => {
    it("takes Monday to Friday as the default working days", () => {
        expect(weekDayNames(defaultWorkingWeekDayIds)).toBe("ორშაბათი, სამშაბათი, ოთხშაბათი, ხუთშაბათი, პარასკევი");
    });

    it("adds a day in the order of the week, once", () => {
        expect(toggleWeekDay([1, 5], 3, true)).toEqual([1, 3, 5]);
        expect(toggleWeekDay([1, 5], 5, true)).toEqual([1, 5]);
    });

    it("removes only the given day", () => {
        expect(toggleWeekDay([1, 3, 5], 3, false)).toEqual([1, 5]);
        expect(toggleWeekDay([1, 5], 3, false)).toEqual([1, 5]);
    });

    it("names the days in the order of the week", () => {
        expect(weekDayNames([7, 6, 1])).toBe("ორშაბათი, შაბათი, კვირა");
        expect(weekDayNames([])).toBe("");
    });
});
