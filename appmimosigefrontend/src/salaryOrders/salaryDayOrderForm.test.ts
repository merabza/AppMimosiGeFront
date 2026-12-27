//salaryDayOrderForm.test.ts

import { describe, expect, it } from "vitest";
import { salaryDayOrderData, salaryDayOrderPrintData } from "../testUtils/salaryOrdersTestStore";
import {
    isSalaryDayOrderFormComplete,
    isSalaryDayValid,
    newSalaryDayOrderForm,
    salaryDayOrderFormToRequest,
    salaryDayOrderToForm,
    withSalaryDay,
} from "./salaryDayOrderForm";
import { salaryDayOrderPrintFields, salaryDayOrderPrintIntro } from "./salaryDayOrderPrintText";
import { salaryMonthKindName } from "./salaryMonthKind";

const form = salaryDayOrderToForm(salaryDayOrderData());

describe("salaryDayOrderForm", () => {
    it("a new order has the weekend officially off and no day off at the centre", () => {
        expect(newSalaryDayOrderForm).toEqual({
            orderDate: "",
            salaryDay: "",
            monthKind: 1,
            officialNonWorkingWeekDayIds: [6, 7],
            ownNonWorkingWeekDayIds: [],
        });
    });

    it("goes to the form with the day as text and back as a number", () => {
        expect(form).toEqual({
            orderDate: "2026-12-01",
            salaryDay: "5",
            monthKind: 1,
            officialNonWorkingWeekDayIds: [6, 7],
            ownNonWorkingWeekDayIds: [7],
        });
        expect(salaryDayOrderFormToRequest(form)).toEqual({ ...form, salaryDay: 5 });
    });

    it.each([
        ["1", 1],
        ["15", 1],
        ["16", 2],
        ["31", 2],
    ])("day %s chooses month kind %s", (salaryDay, monthKind) => {
        expect(withSalaryDay({ ...form, monthKind: 3 - monthKind }, salaryDay)).toEqual({ ...form, salaryDay, monthKind });
    });

    it("a day that is not typed yet keeps the month", () => {
        expect(withSalaryDay({ ...form, monthKind: 2 }, "")).toEqual({ ...form, salaryDay: "", monthKind: 2 });
        expect(withSalaryDay(form, "45")).toEqual({ ...form, salaryDay: "45" });
    });

    it.each(["", "0", "32", "5.5", "x"])("day '%s' is invalid", (salaryDay) => {
        expect(isSalaryDayValid(salaryDay)).toBe(false);
    });

    it("is complete with a date, a day, the previous month and a working day", () => {
        expect(isSalaryDayOrderFormComplete(form)).toBe(true);
        expect(isSalaryDayOrderFormComplete({ ...form, orderDate: "" })).toBe(false);
        expect(isSalaryDayOrderFormComplete({ ...form, salaryDay: "32" })).toBe(false);
        expect(isSalaryDayOrderFormComplete({ ...form, monthKind: 2 })).toBe(false);
        expect(
            isSalaryDayOrderFormComplete({ ...form, officialNonWorkingWeekDayIds: [1, 2, 3, 4, 5, 6, 7] })
        ).toBe(false);
    });

    it("prints the intro and the fields", () => {
        expect(salaryDayOrderPrintIntro(salaryDayOrderPrintData())).toBe(
            "2026 წლის 1 დეკემბრიდან დამტკიცდეს ხელფასის ყოველთვიური დარიცხვის რიცხვი:"
        );
        expect(salaryDayOrderPrintFields(salaryDayOrderPrintData())).toEqual([
            ["დარიცხვის რიცხვი", "5"],
            ["რომელი თვის ხელფასი", "წინა თვე"],
            ["ოფიციალურად არასამუშაო დღეები", "შაბათი, კვირა"],
            ["ჩვენი არასამუშაო დღეები", "არ არის"],
        ]);
        expect(salaryDayOrderPrintFields(salaryDayOrderPrintData({ salaryDay: 28 }))[0][1]).toBe("28");
        expect(salaryDayOrderPrintFields(salaryDayOrderPrintData({ salaryDay: 29 }))[0][1]).toBe(
            "29 (უფრო მოკლე თვეში თვის ბოლო დღე)"
        );
    });

    it("an unknown month kind has no name", () => {
        expect(salaryMonthKindName(2)).toBe("მიმდინარე თვე");
        expect(salaryMonthKindName(3)).toBe("");
    });
});
