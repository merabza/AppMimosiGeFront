//salaryOrderAmounts.test.ts

import { describe, expect, it } from "vitest";
import { amountsFromNetBase, netBaseFrom, netBaseOfGross, salaryOrderAmounts } from "./salaryOrderAmounts";

//იგივე მნიშვნელობები, რაც backend-ის SalaryOrderAmountsTests-ში (D225)
describe("salaryOrderAmounts", () => {
    it("computes all five amounts from the gross of a pension participant", () => {
        expect(salaryOrderAmounts("grossAmount", "1000", true)).toEqual({
            grossAmount: 1000,
            netBase: 800,
            pension2: 20,
            incomeTax: 196,
            netAmount: 784,
        });
    });

    it("computes all five amounts from the gross of a non-participant", () => {
        expect(salaryOrderAmounts("grossAmount", "1000", false)).toEqual({
            grossAmount: 1000,
            netBase: 800,
            pension2: 0,
            incomeTax: 200,
            netAmount: 800,
        });
    });

    //N = 987.2 → 988: უწყისის „მთლიანი ნამუშევარი“ საპენსიოში ჩართულისთვის 2-ის ჯერადია
    it("rounds a pension participant's gross up to the statement grid", () => {
        expect(salaryOrderAmounts("grossAmount", "1234", true)).toEqual({
            grossAmount: 1235,
            netBase: 988,
            pension2: 24.7,
            incomeTax: 242.06,
            netAmount: 968.24,
        });
    });

    //N = 987.648 → 987.68 (0.04-ის ჯერადი)
    it("rounds a non-participant's gross up to 0.04 of the net base", () => {
        expect(salaryOrderAmounts("grossAmount", "1234.56", false)?.grossAmount).toBe(1234.6);
    });

    //საპენსიოში ჩართულს ზუსტად 1000 ხელზე ვერ ექნება: 1000 / 0.98 = 1020.41 → 1022
    it("computes from the net amount", () => {
        expect(salaryOrderAmounts("netAmount", "1000", true)).toEqual({
            grossAmount: 1277.5,
            netBase: 1022,
            pension2: 25.55,
            incomeTax: 250.39,
            netAmount: 1001.56,
        });
        expect(salaryOrderAmounts("netAmount", "800", false)).toEqual({
            grossAmount: 1000,
            netBase: 800,
            pension2: 0,
            incomeTax: 200,
            netAmount: 800,
        });
    });

    //„თანხა“ თავად N-ია: საპენსიოში ჩართულისთვის 2-ის ჯერადამდე, სხვებისთვის 0.04-ის ჯერადამდე მრგვალდება
    it("computes from the amount without pension", () => {
        expect(salaryOrderAmounts("netBase", "1001", true)).toEqual({
            grossAmount: 1252.5,
            netBase: 1002,
            pension2: 25.05,
            incomeTax: 245.49,
            netAmount: 981.96,
        });
        expect(salaryOrderAmounts("netBase", "1000.01", false)).toEqual({
            grossAmount: 1250.05,
            netBase: 1000.04,
            pension2: 0,
            incomeTax: 250.01,
            netAmount: 1000.04,
        });
    });

    it("keeps an amount without pension that is on the grid", () => {
        expect(salaryOrderAmounts("netBase", "1000", true)?.grossAmount).toBe(1250);
        expect(salaryOrderAmounts("netBase", "800.04", false)?.grossAmount).toBe(1000.05);
    });

    //980 / 0.98 ათწილადებით 1000.0000000000001-ია: თეთრების ანგარიში მას 1002-მდე არ ასწევს
    it("keeps an exact net amount on the grid", () => {
        expect(salaryOrderAmounts("netAmount", "980", true)?.grossAmount).toBe(1250);
        expect(salaryOrderAmounts("netAmount", "784", true)?.grossAmount).toBe(1000);
    });

    it("computes from the income tax", () => {
        expect(salaryOrderAmounts("incomeTax", "245", true)?.grossAmount).toBe(1250);
        expect(salaryOrderAmounts("incomeTax", "250", false)?.grossAmount).toBe(1250);
    });

    it("computes from the pension of a participant only", () => {
        expect(salaryOrderAmounts("pension2", "25", true)?.grossAmount).toBe(1250);
        expect(salaryOrderAmounts("pension2", "25", false)).toBeNull();
    });

    it.each(["", " ", "abc", "0", "-5", "0.001"])("computes nothing from %j", (value) => {
        expect(salaryOrderAmounts("grossAmount", value, true)).toBeNull();
    });

    it("works in whole tetri", () => {
        expect(netBaseFrom("grossAmount", 1250, true)).toBe(100000);
        expect(netBaseFrom("netBase", 1000, true)).toBe(100000);
        expect(netBaseFrom("netAmount", 0.04, false)).toBe(4);
        expect(amountsFromNetBase(200, true)).toEqual({
            grossAmount: 2.5,
            netBase: 2,
            pension2: 0.05,
            incomeTax: 0.49,
            netAmount: 1.96,
        });
    });

    //შენახული დარიცხულის ოთხი მეხუთედი ზუსტად, ბადეზე დამრგვალების გარეშე
    it("takes four fifths of a saved gross", () => {
        expect(netBaseOfGross(1250)).toBe(1000);
        expect(netBaseOfGross(1000.05)).toBe(800.04);
        expect(netBaseOfGross(1277.5)).toBe(1022);
    });
});
