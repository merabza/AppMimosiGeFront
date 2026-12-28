//SalaryLines.test.tsx

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { salaryHeaderData } from "../testUtils/salaryTestStore";
import SalaryLines from "./SalaryLines";

const { lines, details } = salaryHeaderData();
const grandTotalCaption = "სულ (გადასარიცხი + საშემოსავლო + საპენსიოს 4%)";

// the lines table is the first one, the details table the second
const linesRows = () => within(screen.getAllByRole("table")[0]).getAllByRole("row");
const cellTexts = (row: HTMLElement) => Array.from(row.querySelectorAll("th,td"), (c) => c.textContent);
const firstCellText = (row: HTMLElement) => cellTexts(row)[0];

// the row's cells by the column each one starts in: a cell spanning several columns moves the next ones
function cellsByColumn(row: HTMLElement): Map<number, string> {
    const cells = new Map<number, string>();
    let column = 0;
    for (const cell of Array.from(row.querySelectorAll<HTMLTableCellElement>("th,td"))) {
        cells.set(column, cell.textContent ?? "");
        column += cell.colSpan;
    }
    return cells;
}

describe("SalaryLines", () => {
    it("shows the totals above the column headers and the grand total below the lines", () => {
        render(<SalaryLines lines={lines} details={details} />);

        expect(linesRows().map(firstCellText)).toEqual([
            "ჯამი",
            "თანამშრომელი",
            "Alpha Ann / T3.01",
            "Beta Bob / T3.05",
            grandTotalCaption,
        ]);
    });

    it("puts every total under its own column header", () => {
        render(<SalaryLines lines={lines} details={details} />);
        const rows = linesRows();
        const [totals, headers] = rows;
        const grandTotal = rows[rows.length - 1];
        const headerOf = cellsByColumn(headers);
        const underHeaders = (row: HTMLElement) =>
            Object.fromEntries(
                Array.from(cellsByColumn(row), ([column, text]) => [headerOf.get(column) ?? `column ${column}`, text] as const)
            );

        expect(underHeaders(totals)).toEqual({
            "თანამშრომელი": "ჯამი",
            "ნამუშევარი (დამრგვალებული)": "900.00",
            "დარიცხული": "1125.00",
            "საპენსიო 2%": "2.50",
            "დარიცხულს გამოკლებული საპენსიო": "1122.50",
            "დაუბეგრავი": "0.00",
            "საშემოსავლო": "224.50",
            "ინდ. საშემოსავლო": "0.00",
            "გამოქვითვა": "10.00",
            "საპენსიო 4%": "5.00",
            "გადასარიცხი": "888.00",
        });
        expect(underHeaders(grandTotal)).toEqual({
            "თანამშრომელი": grandTotalCaption,
            "გადასარიცხი": "1117.50",
        });
    });

    //AppMimosiGe#17
    it("shows and totals the amount free of income tax", () => {
        render(<SalaryLines lines={lines.map((l) => ({ ...l, saTaxFreeAmount: 1100.5 }))} details={[]} />);

        const column = linesRows().map((row) => cellsByColumn(row).get(6));
        expect(column).toEqual(["2201.00", "დაუბეგრავი", "1100.50", "1100.50", undefined]);
    });

    it("shows zero totals above the headers and a zero grand total below when nothing is calculated yet", () => {
        render(<SalaryLines lines={[]} details={[]} />);
        const rows = linesRows();

        expect(rows.map(firstCellText)).toEqual([
            "ჯამი",
            "თანამშრომელი",
            "სტრიქონები არ არის: უწყისი ჯერ არ გამოთვლილა",
            grandTotalCaption,
        ]);
        expect(cellTexts(rows[0])).toEqual(["ჯამი", ...Array<string>(10).fill("0.00")]);
        expect(cellTexts(rows[3])).toEqual([grandTotalCaption, "0.00"]);
    });
});
