//salaryOrderPrintText.test.ts

import { describe, expect, it } from "vitest";
import { salaryOrderPrintData, tuition } from "../testUtils/salaryOrdersTestStore";
import {
    salaryOrderPrintFields,
    salaryOrderPrintIntro,
    salaryOrderPrintTitle,
    salaryOrderSignatureLine,
} from "./salaryOrderPrintText";
import { salaryOrderTypeName } from "./salaryOrderType";

const removal = () =>
    salaryOrderPrintData({
        orderType: 2,
        number: "27.1",
        orderDate: "2027-01-01T00:00:00",
        assignmentNumber: "26.12",
        assignmentIssueDate: "2026-12-10T00:00:00",
        assignmentOrderDate: "2026-12-01T00:00:00",
    });

describe("salaryOrderPrintText", () => {
    it("titles the order by its type", () => {
        expect(salaryOrderPrintTitle(1)).toBe("ხელფასის დანიშვნის შესახებ");
        expect(salaryOrderPrintTitle(2)).toBe("ხელფასის მოხსნის შესახებ");
        expect(salaryOrderTypeName(1)).toBe("დანიშვნა");
        expect(salaryOrderTypeName(2)).toBe("მოხსნა");
        expect(salaryOrderPrintTitle(3)).toBe("სწავლის საფასურის ხელფასიდან დაკავების შესახებ");
        expect(salaryOrderTypeName(3)).toBe("სწავლის საფასური");
    });

    //AppMimosiGe#17
    it("sets and cancels the tax-free minimum", () => {
        const minimum = salaryOrderPrintData({ orderType: 4, taxFreeAmount: 6000 });
        const cancellation = salaryOrderPrintData({ orderType: 5 });

        expect(salaryOrderPrintTitle(4)).toBe("დაუბეგრავი მინიმუმის დაწესების შესახებ");
        expect(salaryOrderPrintTitle(5)).toBe("დაუბეგრავი მინიმუმის გაუქმების შესახებ");
        expect(salaryOrderTypeName(4)).toBe("დაუბეგრავი მინიმუმი");
        expect(salaryOrderTypeName(5)).toBe("დაუბეგრავი მინიმუმის გაუქმება");
        expect(salaryOrderPrintIntro(minimum)).toBe(
            "2026 წლის 1 დეკემბრიდან თანამშრომლის ხელფასი საშემოსავლო გადასახადით არ დაიბეგროს წლიური თანხის ფარგლებში:"
        );
        expect(salaryOrderPrintIntro(cancellation)).toBe(
            "2026 წლის 1 დეკემბრიდან გაუქმდეს თანამშრომლის დაუბეგრავი მინიმუმი:"
        );
        expect(salaryOrderPrintFields(minimum)).toEqual([
            ["თანამშრომელი", "Ann Alpha (კონტრაქტი № T3.01)"],
            ["წლიური დაუბეგრავი თანხა", "6000.00 ლარი"],
        ]);
        expect(salaryOrderPrintFields(cancellation)).toEqual([["თანამშრომელი", "Ann Alpha (კონტრაქტი № T3.01)"]]);
    });

    it("withholds the tuition of the student with the center's share", () => {
        const print = salaryOrderPrintData({ orderType: 3, tuition: { ...tuition, studentName: "Dea Delta" } });

        expect(salaryOrderPrintIntro(print)).toBe(
            "2026 წლის 1 დეკემბრიდან თანამშრომლის ხელფასიდან დაკავდეს მოსწავლის სწავლის საფასური:"
        );
        expect(salaryOrderPrintFields(print)).toEqual([
            ["თანამშრომელი", "Ann Alpha (კონტრაქტი № T3.01)"],
            ["მოსწავლე", "Dea Delta (კონტრაქტი № S6.01)"],
            ["სასწავლო წელი", "2026-2027"],
            ["ცენტრის დაფინანსება", "საფასურის 50%"],
            ["დასრულება", "სასწავლო წლის ბოლოს"],
        ]);
        const ended = salaryOrderPrintData({ orderType: 3, tuition: { ...tuition, endDate: "2027-05-31T00:00:00" } });
        expect(salaryOrderPrintFields(ended)[4]).toEqual(["დასრულება", "2027 წლის 31 მაისი"]);
    });

    it("assigns from the order date", () => {
        expect(salaryOrderPrintIntro(salaryOrderPrintData())).toBe(
            "2026 წლის 1 დეკემბრიდან დაენიშნოს ყოველთვიური ხელფასი:"
        );
    });

    it("removes the salary of the named assignment from the order date", () => {
        expect(salaryOrderPrintIntro(removal())).toBe(
            "2027 წლის 1 იანვრიდან მოეხსნას ბრძანებით № 26.12 დანიშნული ყოველთვიური ხელფასი:"
        );
    });

    it("lists the employee, the salary type, the amounts in lari and the working days", () => {
        expect(salaryOrderPrintFields(salaryOrderPrintData())).toEqual([
            ["თანამშრომელი", "Ann Alpha (კონტრაქტი № T3.01)"],
            ["ხელფასის სახე", "დირექტორის ხელფასი"],
            ["დარიცხული", "1250.00 ლარი"],
            ["თანხა", "1000.00 ლარი"],
            ["საპენსიო 2%", "25.00 ლარი"],
            ["საშემოსავლო", "245.00 ლარი"],
            ["ხელზე ასაღები", "980.00 ლარი"],
            ["სამუშაო დღეები", "ორშაბათი, ოთხშაბათი, შაბათი"],
        ]);
    });

    it("prints the amount without pension as exactly four fifths of the gross", () => {
        expect(salaryOrderPrintFields(salaryOrderPrintData({ grossAmount: 1000.05 }))[3]).toEqual([
            "თანხა",
            "800.04 ლარი",
        ]);
    });

    it("signs with the signer of the order", () => {
        expect(salaryOrderSignatureLine(salaryOrderPrintData())).toBe("დირექტორი ____________ Omega Ola");
        expect(salaryOrderSignatureLine(salaryOrderPrintData({ signerTitle: "", signerName: "" }))).toBe(
            "____________"
        );
    });
});
