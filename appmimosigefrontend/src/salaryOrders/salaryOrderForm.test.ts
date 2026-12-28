//salaryOrderForm.test.ts

import { describe, expect, it } from "vitest";
import {
    salaryOrderData,
    salaryOrderLookups,
    salaryOrderRow,
    tuition,
    tuitionOrderData,
} from "../testUtils/salaryOrdersTestStore";
import {
    amountsToForm,
    assignableEmployees,
    assignmentOptionText,
    isFundingPercentValid,
    isSalaryOrderFormComplete,
    isTaxFreeAmountValid,
    newSalaryOrderForm,
    removableAssignments,
    salaryOrderDeleteQuestion,
    salaryOrderFormToRequest,
    salaryOrderNote,
    salaryOrderToForm,
    studentAcademicYears,
    studentsOfYear,
} from "./salaryOrderForm";

const assignmentForm = () => salaryOrderToForm(salaryOrderData());

describe("salaryOrderForm", () => {
    //AppMimosiGe#17
    it.each([
        ["6000", true],
        ["0.01", true],
        ["0", false],
        ["-5", false],
        ["10.001", false],
        ["", false],
    ])("tax-free amount '%s' is valid: %s", (amount, valid) => {
        expect(isTaxFreeAmountValid(amount)).toBe(valid);
        const form = { ...newSalaryOrderForm(4), orderDate: "2027-01-01", teacherContractId: "1", taxFreeAmount: amount };
        expect(isSalaryOrderFormComplete(form)).toBe(valid);
    });

    it.each([4, 5])("a tax-free order of type %i needs an employee", (orderType) => {
        const form = { ...newSalaryOrderForm(orderType), orderDate: "2027-01-01", taxFreeAmount: "6000" };

        expect(isSalaryOrderFormComplete(form)).toBe(false);
        expect(isSalaryOrderFormComplete({ ...form, teacherContractId: "1" })).toBe(true);
    });

    it("notes the tax-free amount in the list", () => {
        expect(salaryOrderNote(salaryOrderRow({ orderType: 4, taxFreeAmount: 6000 }))).toBe(
            "წელიწადში არ იბეგრება 6000.00 ლარი"
        );
    });

    it("starts a new order empty with its type and Monday to Friday marked", () => {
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
            workingWeekDayIds: [1, 2, 3, 4, 5],
            academicYearId: "",
            studentContractId: "",
            fundingPercent: "",
            endDate: "",
            taxFreeAmount: "",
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
            workingWeekDayIds: [1, 3, 6],
            academicYearId: "",
            studentContractId: "",
            fundingPercent: "",
            endDate: "",
            taxFreeAmount: "",
        });
    });

    it("fills the form from a tuition order and sends it back", () => {
        const form = salaryOrderToForm(tuitionOrderData({ tuition: { ...tuition, endDate: "2027-05-31T00:00:00" } }));

        expect(form).toMatchObject({
            academicYearId: "11",
            studentContractId: "60",
            fundingPercent: "50",
            endDate: "2027-05-31",
            taxFreeAmount: "",
        });
        expect(salaryOrderFormToRequest(form)).toEqual({
            orderType: 3,
            orderDate: "2026-12-01",
            teacherContractId: 1,
            salaryPartTypeId: null,
            grossAmount: null,
            workingWeekDayIds: null,
            assignmentOrderId: null,
            studentContractId: 60,
            fundingPercent: 50,
            endDate: "2027-05-31",
        });
        expect(salaryOrderFormToRequest({ ...form, endDate: "" }).endDate).toBeNull();
    });

    it("needs the employee, the student and a percent for a tuition order", () => {
        const form = salaryOrderToForm(tuitionOrderData());

        expect(isSalaryOrderFormComplete(form)).toBe(true);
        for (const field of ["orderDate", "teacherContractId", "studentContractId", "fundingPercent"])
            expect(isSalaryOrderFormComplete({ ...form, [field]: "" })).toBe(false);
    });

    it.each([
        ["0", true],
        ["100", true],
        ["33.33", true],
        ["100.01", false],
        ["33.333", false],
        ["-1", false],
        ["1e1", false],
        ["", false],
    ])("checks the percent %j", (value, expected) => {
        expect(isFundingPercentValid(value)).toBe(expected);
    });

    it("lists the students' academic years from the newest and the students of one year", () => {
        expect(studentAcademicYears(salaryOrderLookups.students)).toEqual([
            { id: 11, name: "2026-2027" },
            { id: 10, name: "2025-2026" },
        ]);
        expect(studentsOfYear(salaryOrderLookups.students, 10)).toEqual([{ id: 50, name: "Delta Dea / S5.01" }]);
    });

    it("notes the student, the percent and the end of a tuition order", () => {
        expect(salaryOrderNote(salaryOrderRow({ orderType: 3, tuition }))).toBe(
            "მოსწავლე Delta Dea / S6.01, დაფინანსება 50%"
        );
        expect(
            salaryOrderNote(
                salaryOrderRow({ orderType: 3, isLocked: true, tuition: { ...tuition, endDate: "2027-05-31T00:00:00" } })
            )
        ).toBe(
            "მოსწავლე Delta Dea / S6.01, დაფინანსება 50%, 31.05.2027-ის ჩათვლით; ხელფასი გაცემულია, აღარ იცვლება"
        );
    });

    //სერვერი ასეთ დანიშვნას ორშაბათი–პარასკევით ითვლის
    it("marks Monday to Friday for an assignment issued before the working days", () => {
        const form = salaryOrderToForm(salaryOrderData({ workingWeekDayIds: [] }));

        expect(form.workingWeekDayIds).toEqual([1, 2, 3, 4, 5]);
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

    it("sends the employee, salary type, gross and working days of an assignment", () => {
        expect(salaryOrderFormToRequest(assignmentForm())).toEqual({
            orderType: 1,
            orderDate: "2026-12-01",
            teacherContractId: 1,
            salaryPartTypeId: 8,
            grossAmount: 1250,
            workingWeekDayIds: [1, 3, 6],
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
            workingWeekDayIds: null,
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
        expect(isSalaryOrderFormComplete({ ...assignmentForm(), workingWeekDayIds: [] })).toBe(false);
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
