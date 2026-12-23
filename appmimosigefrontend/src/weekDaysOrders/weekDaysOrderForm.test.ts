//weekDaysOrderForm.test.ts

import { describe, expect, it } from "vitest";
import { orderDays, weekDaysOrderData } from "../testUtils/weekDaysOrdersTestStore";
import { weekDayNames } from "./weekDays";
import {
    isWeekDaysOrderFormComplete,
    markWeekDay,
    newWeekDaysOrderForm,
    weekDaysOrderDeleteQuestion,
    weekDaysOrderFormToRequest,
    weekDaysOrderToForm,
} from "./weekDaysOrderForm";

describe("weekDaysOrderForm", () => {
    it("starts a new order with Sunday as the rest day", () => {
        const form = newWeekDaysOrderForm();

        expect(form.effectiveDate).toBe("");
        expect(form.days.map((day) => day.weekDayId)).toEqual([1, 2, 3, 4, 5, 6, 7]);
        expect(weekDayNames(form.days, (day) => day.isOfficial)).toBe("კვირა");
        expect(weekDayNames(form.days, (day) => day.isOwn)).toBe("კვირა");
    });

    it("turns an order into the form and the request", () => {
        const form = weekDaysOrderToForm(weekDaysOrderData());

        expect(form).toEqual({ effectiveDate: "2027-01-01", days: orderDays });
        expect(weekDaysOrderFormToRequest(form)).toEqual({ effectiveDate: "2027-01-01", days: orderDays });
    });

    it("marks one kind of rest of one day", () => {
        const form = markWeekDay(weekDaysOrderToForm(weekDaysOrderData()), 6, "isOfficial", true);

        expect(weekDayNames(form.days, (day) => day.isOfficial)).toBe("შაბათი, კვირა");
        expect(weekDayNames(markWeekDay(form, 7, "isOwn", false).days, (day) => day.isOwn)).toBe("შაბათი");
    });

    it("is complete with a date and a working day", () => {
        const form = weekDaysOrderToForm(weekDaysOrderData());

        expect(isWeekDaysOrderFormComplete(form)).toBe(true);
        expect(isWeekDaysOrderFormComplete({ ...form, effectiveDate: "" })).toBe(false);
        expect(
            isWeekDaysOrderFormComplete({ ...form, days: form.days.map((day) => ({ ...day, isOwn: true })) })
        ).toBe(false);
    });

    it("asks before deleting and warns that the number is not reused", () => {
        expect(weekDaysOrderDeleteQuestion("26.12")).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.12? ნომერი თავიდან აღარ გაიცემა"
        );
    });
});
