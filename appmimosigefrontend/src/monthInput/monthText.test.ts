//monthText.test.ts

import { describe, expect, it } from "vitest";
import { monthNames } from "./monthNames";
import { formatMonthText, monthTextError, parseMonthText } from "./monthText";

describe("monthText", () => {
    it("writes every month with its Georgian name and reads it back", () => {
        const values = monthNames.map((_, index) => `2026-${String(index + 1).padStart(2, "0")}`);

        expect(formatMonthText("2026-11")).toBe("ნოემბერი 2026");
        expect(values.map((value) => parseMonthText(formatMonthText(value)))).toEqual(values);
        // three letters are enough to tell the months apart
        expect(monthNames.map((name) => parseMonthText(`${name.slice(0, 3)} 2026`))).toEqual(values);
        expect(formatMonthText("")).toBe("");
    });

    it.each([
        ["11.2026", "2026-11"],
        ["1/2027", "2027-01"],
        ["11-2026", "2026-11"],
        ["2026-11", "2026-11"],
        [" ნოემბერი, 2026 ", "2026-11"],
        ["იანვარი 2000", "2000-01"],
        ["დეკემბერი 2099", "2099-12"],
        ["", ""],
        ["  ", ""],
    ])("reads %j as %j", (text, value) => {
        expect(parseMonthText(text)).toBe(value);
        expect(monthTextError(text)).toBe("");
    });

    it.each([
        "ნოემბერი",
        "ნოემბერი 202",
        "ნოემბერი 20261",
        "ნო 2026",
        "ნოემბრი 2026",
        "November 2026",
        "13.2026",
        "0.2026",
        "0002-11",
        "1999-12",
        "2100-01",
        "2026-111",
        "05.11.2026",
    ])("refuses %j", (text) => {
        expect(parseMonthText(text)).toBeNull();
        expect(monthTextError(text)).toBe("თვე ასე იწერება: ნოემბერი 2026 ან 11.2026");
    });
});
