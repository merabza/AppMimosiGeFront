//groupOrderTariff.test.ts

import { describe, expect, it } from "vitest";
import type { IGroupOrderStudentTariff } from "../redux/types/groupOrdersTypes";
import {
    afterFourWeekFeeChange,
    afterOneHourFeeChange,
    afterWeeklyHoursChange,
    formatHours,
    type IOrderTariffFields,
    orderFourWeekHours,
    parseFormNumber,
    rowTariff,
    studentTariffCaptions,
    withDefaultTariff,
} from "./groupOrderTariff";

// a line with an extra field: the functions keep the rest of the line
interface ITestLine extends IOrderTariffFields {
    key: number;
}

function line(hoursCoefficient: string, oneHourFee: string, fourWeekFee: string): ITestLine {
    return { key: 7, hoursCoefficient, oneHourFee, fourWeekFee };
}

function tariff(changes: Partial<IGroupOrderStudentTariff> = {}): IGroupOrderStudentTariff {
    return {
        studentContractId: 20,
        fourWeekHours: 12,
        fourWeekFee: 70,
        oneHourFee: 5.8333,
        hoursCoefficient: 1,
        ...changes,
    };
}

describe("parseFormNumber", () => {
    it.each([
        ["12", 12],
        ["5.8333", 5.8333],
        ["1,5", 1.5],
        ["7.", 7],
        [" 3 ", 3],
    ])("reads %j as %d", (text, value) => {
        expect(parseFormNumber(text)).toBe(value);
    });

    it.each(["", "  ", "abc", "1.2.3"])("gives null for %j", (text) => {
        expect(parseFormNumber(text)).toBeNull();
    });
});

describe("orderFourWeekHours", () => {
    // D187: 4 × coefficient × weekly hours
    it.each([
        ["1", 3, 12],
        ["0.5", 3, 6],
        ["2", 1.5, 12],
        ["1", 0, 0],
    ])("is 4 × %s × %d = %d", (coefficient, weeklyHours, hours) => {
        expect(orderFourWeekHours(coefficient, weeklyHours)).toBe(hours);
    });

    it("is unknown without weekly hours", () => {
        expect(orderFourWeekHours("1", null)).toBeNull();
    });

    it.each(["", "x"])("is unknown for the coefficient %j", (coefficient) => {
        expect(orderFourWeekHours(coefficient, 3)).toBeNull();
    });
});

describe("formatHours", () => {
    it.each([
        [12, "12"],
        [7.5, "7.5"],
        [1.98, "1.98"],
        [3.9996, "4"],
        [0, "0"],
    ])("shows %d as %j", (hours, text) => {
        expect(formatHours(hours)).toBe(text);
    });

    it("shows unknown hours as empty", () => {
        expect(formatHours(null)).toBe("");
    });
});

describe("studentTariffCaptions", () => {
    it("names the columns in the order of the cells, with the print form's words", () => {
        expect(studentTariffCaptions).toEqual([
            "კოეფიციენტი",
            "4 კვირის საათები",
            "საათის ფასი",
            "4 კვირის გადასახადი",
        ]);
    });
});

describe("afterOneHourFeeChange", () => {
    it("multiplies the one hour fee by the hours", () => {
        expect(afterOneHourFeeChange(line("1", "6", "48"), 12)).toEqual(line("1", "6", "72"));
    });

    it("rounds the fee to 4 decimals like money", () => {
        expect(afterOneHourFeeChange(line("1", "5.8333", ""), 12).fourWeekFee).toBe("69.9996");
        expect(afterOneHourFeeChange(line("1", "0.33333", ""), 1).fourWeekFee).toBe("0.3333");
    });

    it("reads a comma as the decimal point", () => {
        expect(afterOneHourFeeChange(line("1", "6,5", ""), 2).fourWeekFee).toBe("13");
    });

    // without a schedule the hours are 0: the fee stays and does not become 0
    it.each([null, 0, -1])("keeps the line for the hours %s", (hours) => {
        const unchanged = line("1", "6", "48");
        expect(afterOneHourFeeChange(unchanged, hours)).toBe(unchanged);
    });

    it("keeps the line without a one hour fee", () => {
        const unchanged = line("1", "", "48");
        expect(afterOneHourFeeChange(unchanged, 12)).toBe(unchanged);
    });

    it("keeps the same line when the fee does not change", () => {
        const unchanged = line("1", "6", "72");
        expect(afterOneHourFeeChange(unchanged, 12)).toBe(unchanged);
    });
});

describe("afterFourWeekFeeChange", () => {
    it("divides the fee by the hours", () => {
        expect(afterFourWeekFeeChange(line("1", "6", "70"), 12)).toEqual(line("1", "5.8333", "70"));
    });

    it.each([null, 0])("keeps the line for the hours %s", (hours) => {
        const unchanged = line("1", "6", "70");
        expect(afterFourWeekFeeChange(unchanged, hours)).toBe(unchanged);
    });

    it.each(["", "0", "-5"])("keeps the line for the fee %j", (fee) => {
        const unchanged = line("1", "6", fee);
        expect(afterFourWeekFeeChange(unchanged, 12)).toBe(unchanged);
    });

    it("keeps the same line when the one hour fee does not change", () => {
        const unchanged = line("1", "6", "72");
        expect(afterFourWeekFeeChange(unchanged, 12)).toBe(unchanged);
    });
});

describe("afterWeeklyHoursChange", () => {
    it("recalculates each line's fee with its own coefficient", () => {
        expect(
            afterWeeklyHoursChange([line("1", "6", "72"), line("0.5", "10", "60"), line("1", "", "50")], 2)
        ).toEqual([line("1", "6", "48"), line("0.5", "10", "40"), line("1", "", "50")]);
    });

    it("keeps the fees while the weekly hours are unknown", () => {
        const lines = [line("1", "6", "72")];
        expect(afterWeeklyHoursChange(lines, null)).toEqual(lines);
    });
});

describe("withDefaultTariff", () => {
    it("keeps the line when the contract has no default tariff", () => {
        const unchanged = line("1", "6", "48");
        expect(withDefaultTariff(unchanged, undefined, 3)).toBe(unchanged);
    });

    // GroupOrderTariffDefaults: the formula's hours equal the tariff's hours, so the contract's fee stays exact
    it("takes the tariff's fee when the formula gives the tariff's hours", () => {
        expect(withDefaultTariff(line("", "", ""), tariff(), 3)).toEqual(line("1", "5.8333", "70"));
    });

    it("recalculates the fee with the formula's hours when they differ from the tariff's", () => {
        expect(withDefaultTariff(line("", "", ""), tariff(), 2)).toEqual(line("1", "5.8333", "46.6664"));
    });

    // a transfer's fallback is the old row's tariff with its coefficient (D187)
    it("takes the tariff's coefficient", () => {
        expect(withDefaultTariff(line("1", "", ""), tariff({ hoursCoefficient: 0.5, fourWeekHours: 6 }), 3)).toEqual(
            line("0.5", "5.8333", "70")
        );
    });

    it("takes the tariff as it is while the weekly hours are unknown", () => {
        expect(withDefaultTariff(line("", "", ""), tariff(), null)).toEqual(line("1", "5.8333", "70"));
    });

    it("takes the tariff as it is when there is no schedule yet", () => {
        expect(withDefaultTariff(line("", "", ""), tariff(), 0)).toEqual(line("1", "5.8333", "70"));
    });
});

describe("rowTariff", () => {
    // D189, D209: the new tariff of a fee or weekly hours change starts as the row's
    it("takes a group row's tariff", () => {
        expect(
            rowTariff({
                id: 200,
                studentContractId: 20,
                studentContractName: "Gamma Gia / 6.001",
                fourWeekHours: 6,
                fourWeekFee: 35,
                oneHourFee: 5.8333,
                hoursCoefficient: 0.5,
                startDate: "2026-09-01T00:00:00",
                endDate: null,
                note: "old note",
            })
        ).toEqual(tariff({ fourWeekHours: 6, fourWeekFee: 35, hoursCoefficient: 0.5 }));
    });
});
