//salaryOrderPrintText.test.ts

import { describe, expect, it } from "vitest";
import { salaryOrderPrintData } from "../testUtils/salaryOrdersTestStore";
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
