//salaryOrderForm.test.ts

import { describe, expect, it } from "vitest";
import { salaryOrderData, salaryOrderLookups, salaryOrderRow } from "../testUtils/salaryOrdersTestStore";
import {
    amountsToForm,
    assignableEmployees,
    assignmentOptionText,
    isSalaryOrderFormComplete,
    newSalaryOrderForm,
    removableAssignments,
    salaryOrderDeleteQuestion,
    salaryOrderFormToRequest,
    salaryOrderNote,
    salaryOrderToForm,
} from "./salaryOrderForm";

const assignmentForm = () => salaryOrderToForm(salaryOrderData());

describe("salaryOrderForm", () => {
    it("starts a new order empty with its type", () => {
        expect(newSalaryOrderForm(2)).toEqual({
            orderType: 2,
            orderDate: "",
            teacherContractId: "",
            salaryPartTypeId: "",
            assignmentOrderId: "",
            grossAmount: "",
            netBase: "",
            pension2: "",
            incomeTax: "",
            netAmount: "",
        });
    });

    it("fills the form from an assignment with two decimals and its amount without pension", () => {
        expect(assignmentForm()).toEqual({
            orderType: 1,
            orderDate: "2026-12-01",
            teacherContractId: "1",
            salaryPartTypeId: "8",
            assignmentOrderId: "",
            grossAmount: "1250.00",
            netBase: "1000.00",
            pension2: "25.00",
            incomeTax: "245.00",
            netAmount: "980.00",
        });
    });

    it("fills the form from a removal without amounts", () => {
        const form = salaryOrderToForm(
            salaryOrderData({
                orderType: 2,
                assignmentOrderId: 7,
                salaryPartTypeId: null,
                grossAmount: null,
                pension2: null,
                incomeTax: null,
                netAmount: null,
            })
        );

        expect(form).toMatchObject({
            assignmentOrderId: "7",
            salaryPartTypeId: "",
            grossAmount: "",
            netBase: "",
            netAmount: "",
        });
    });

    //შენახული დარიცხული ბადეზეა იმ საპენსიოთი, რომლითაც ჩაიწერა: „თანხა“ მისი ზუსტი ოთხი მეხუთედია
    it("takes the amount without pension of a saved order as four fifths of its gross", () => {
        expect(salaryOrderToForm(salaryOrderData({ grossAmount: 1000.05 })).netBase).toBe("800.04");
    });

    it("turns amounts into the form's texts", () => {
        expect(
            amountsToForm({ grossAmount: 1235, netBase: 988, pension2: 24.7, incomeTax: 242.06, netAmount: 968.24 })
        ).toEqual({
            grossAmount: "1235.00",
            netBase: "988.00",
            pension2: "24.70",
            incomeTax: "242.06",
            netAmount: "968.24",
        });
    });

    it("sends the employee, salary type and gross of an assignment", () => {
        expect(salaryOrderFormToRequest(assignmentForm())).toEqual({
            orderType: 1,
            orderDate: "2026-12-01",
            teacherContractId: 1,
            salaryPartTypeId: 8,
            grossAmount: 1250,
            assignmentOrderId: null,
        });
    });

    it("sends only the assignment of a removal", () => {
        const form = { ...newSalaryOrderForm(2), orderDate: "2027-01-01", assignmentOrderId: "12", grossAmount: "5" };

        expect(salaryOrderFormToRequest(form)).toEqual({
            orderType: 2,
            orderDate: "2027-01-01",
            teacherContractId: null,
            salaryPartTypeId: null,
            grossAmount: null,
            assignmentOrderId: 12,
        });
    });

    it("is complete only with every field of its type", () => {
        expect(isSalaryOrderFormComplete(assignmentForm())).toBe(true);
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), orderDate: "" })).toBe(false);
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), teacherContractId: "" })).toBe(false);
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), salaryPartTypeId: "" })).toBe(false);
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), grossAmount: "0" })).toBe(false);
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), grossAmount: "" })).toBe(false);
        const removal = { ...newSalaryOrderForm(2), orderDate: "2027-01-01" };
        expect(isSalaryOrderFormComplete(removal)).toBe(false);
        expect(isSalaryOrderFormComplete({ ...removal, assignmentOrderId: "12" })).toBe(true);
    });

    it("offers every employee except individual entrepreneurs", () => {
        expect(assignableEmployees(salaryOrderLookups.employees).map((e) => e.id)).toEqual([1, 5]);
    });

    it("offers the assignments without a removal and the one this removal removes", () => {
        expect(removableAssignments(salaryOrderLookups.assignments, null).map((a) => a.id)).toEqual([12]);
        expect(removableAssignments(salaryOrderLookups.assignments, 9).map((a) => a.id)).toEqual([12, 7]);
    });

    it("describes an assignment option", () => {
        expect(assignmentOptionText(salaryOrderLookups.assignments[0])).toBe(
            "№ 26.12, Alpha Ann / T3.01, დირექტორის ხელფასი, 1250.00, 01.12.2026-დან"
        );
    });

    it("notes the removals and the lock in the list", () => {
        expect(salaryOrderNote(salaryOrderRow())).toBe("");
        expect(salaryOrderNote(salaryOrderRow({ removalNumber: "26.14", removalDate: "2027-01-01T00:00:00" }))).toBe(
            "მოხსნილია 01.01.2027-დან (№ 26.14)"
        );
        expect(salaryOrderNote(salaryOrderRow({ orderType: 2, assignmentNumber: "26.7" }))).toBe(
            "მოხსნილია დანიშვნა № 26.7"
        );
        expect(salaryOrderNote(salaryOrderRow({ orderType: 2, assignmentNumber: "26.7", isLocked: true }))).toBe(
            "მოხსნილია დანიშვნა № 26.7; ხელფასი გაცემულია, აღარ იცვლება"
        );
    });

    it("asks before deleting and warns that the number is not reused", () => {
        expect(salaryOrderDeleteQuestion("26.12")).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.12? ნომერი თავიდან აღარ გაიცემა"
        );
    });
});
