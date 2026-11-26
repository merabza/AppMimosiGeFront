//GroupOrderPrintSheet.test.tsx

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { IGroupOrderPrint } from "../redux/types/groupOrdersTypes";
import {
    groupOrderPrint,
    printDay,
    printStudent,
    printTeacher,
} from "../testUtils/groupOrderPrintTestData";
import GroupOrderPrintSheet from "./GroupOrderPrintSheet";

function renderSheet(print: IGroupOrderPrint): HTMLElement {
    render(<GroupOrderPrintSheet print={print} />);
    return screen.getByTestId("groupOrderSheet");
}

// the texts of the sheet's parts (paragraphs, head lines and tables) in their order
const parts = (sheet: HTMLElement) =>
    Array.from(sheet.querySelectorAll(":scope > p, :scope > .group-order-head > div, :scope > table")).map((e) =>
        e.tagName === "TABLE" ? "<table>" : e.textContent
    );

// every row of a table as the texts of its cells
const cells = (table: HTMLElement) =>
    within(table)
        .getAllByRole("row")
        .map((row) => Array.from(row.querySelectorAll("th, td")).map((cell) => cell.textContent));

const lastRow = (table: HTMLElement) => {
    const rows = cells(table);
    return rows[rows.length - 1];
};

const tables = () => screen.queryAllByRole("table");

const monday = printDay("ორშაბათი", "15:00", 1.5, "ოთახი 1");
const thursday = printDay("ხუთშაბათი", "16:30", 2, "ოთახი 2");
const saturday = printDay("შაბათი", "11:00", 3, "ოთახი 3");

describe("GroupOrderPrintSheet", () => {
    describe("head and signature", () => {
        // GROUP_ORDERS.md §7: the organization and the number, the issue date, the title, the text, the signature
        it("heads the order and signs it", () => {
            const sheet = renderSheet(groupOrderPrint(7));

            expect(parts(sheet)).toEqual([
                "ცოდნის სახლი მიმოსი",
                "ბრძანება № 26.15",
                "2026 წლის 19 ნოემბერი",
                "ჯგუფის დახურვის შესახებ",
                "2026 წლის 1 დეკემბრიდან დაიხუროს ჯგუფი 1205.",
                "დირექტორი ____________ ნატალია ჭყონია",
            ]);
        });

        // the print CSS aligns them: the head and the title in the middle, the issue date on the right
        it("marks the parts the print CSS places", () => {
            renderSheet(groupOrderPrint(7));

            expect(screen.getByText("ბრძანება № 26.15").parentElement).toHaveClass("group-order-head");
            expect(screen.getByText("2026 წლის 19 ნოემბერი")).toHaveClass("group-order-date");
            expect(screen.getByText("ჯგუფის დახურვის შესახებ")).toHaveClass("group-order-title");
            expect(screen.getByText("დირექტორი ____________ ნატალია ჭყონია")).toHaveClass("group-order-signature");
        });

        it("leaves out an empty organization", () => {
            const sheet = renderSheet(groupOrderPrint(7, { organizationName: "" }));

            expect(parts(sheet)[0]).toBe("ბრძანება № 26.15");
        });

        // D193: the signer was copied into the order when it was issued
        it("signs with the order's signer", () => {
            renderSheet(groupOrderPrint(7, { signerTitle: "დირექტორის მოადგილე", signerName: "Omega Ola" }));

            expect(screen.getByText("დირექტორის მოადგილე ____________ Omega Ola")).toBeInTheDocument();
        });

        // a type of a newer server: its title, no text and no tables
        it("prints an unknown type with its head and signature only", () => {
            const sheet = renderSheet(groupOrderPrint(11, { students: [printStudent("Alpha Ann")] }));

            expect(parts(sheet)).toEqual([
                "ცოდნის სახლი მიმოსი",
                "ბრძანება № 26.15",
                "2026 წლის 19 ნოემბერი",
                "11",
                "დირექტორი ____________ ნატალია ჭყონია",
            ]);
            expect(tables()).toHaveLength(0);
        });
    });

    describe("create order (1)", () => {
        const print = groupOrderPrint(1, {
            teacher: printTeacher("Gamma Gia", "ძირითადი"),
            dayTimePlaces: [monday, thursday],
            students: [
                printStudent("Alpha Ann", { note: "ფასდაკლებით" }),
                printStudent("Beta Bob", { fourWeekHours: 14, oneHourFee: 5, fourWeekFee: 70 }),
            ],
        });

        it("lists the group's data with the teacher, then the schedule and the students", () => {
            const sheet = renderSheet(print);

            expect(parts(sheet)).toEqual([
                "ცოდნის სახლი მიმოსი",
                "ბრძანება № 26.15",
                "2026 წლის 19 ნოემბერი",
                "ჯგუფის შექმნის შესახებ",
                "2026 წლის 1 დეკემბრიდან შეიქმნას ჯგუფი 1205:",
                "<table>",
                "განრიგი:",
                "<table>",
                "მოსწავლეები:",
                "<table>",
                "დირექტორი ____________ ნატალია ჭყონია",
            ]);
            expect(cells(tables()[0])).toEqual([
                ["სასწავლო წელი:", "2026-2027"],
                ["საგანი:", "English"],
                ["ზომა:", "4-small"],
                ["მოსწავლის სტატუსი:", "XII"],
                ["მასწავლებელი:", "Gamma Gia (ხელფასის სქემა „ძირითადი“)"],
            ]);
        });

        // the schedule's weekly hours under it (D187)
        it("prints the schedule with its weekly hours", () => {
            renderSheet(print);

            expect(cells(tables()[1])).toEqual([
                ["დღე", "დაწყება", "საათები", "ოთახი"],
                ["ორშაბათი", "15:00", "1.5", "ოთახი 1"],
                ["ხუთშაბათი", "16:30", "2", "ოთახი 2"],
                ["კვირაში სულ", "3.5", ""],
            ]);
        });

        // D193: the prices are printed
        it("prints the students with their prices", () => {
            renderSheet(print);

            expect(cells(tables()[2])).toEqual([
                ["№", "მოსწავლე", "საათის ფასი", "4 კვირაში საათები", "4 კვირის გადასახადი", "შენიშვნა"],
                ["1", "Alpha Ann", "5.25", "12", "63.00", "ფასდაკლებით"],
                ["2", "Beta Bob", "5.00", "14", "70.00", ""],
            ]);
        });

        it("leaves out the teacher's line without a teacher", () => {
            renderSheet({ ...print, teacher: null });

            expect(cells(tables()[0]).map((row) => row[0])).not.toContain("მასწავლებელი:");
        });
    });

    describe("teacher change (2)", () => {
        it("prints the text only", () => {
            const sheet = renderSheet(
                groupOrderPrint(2, {
                    teacher: printTeacher("Gamma Gia", "ძირითადი"),
                    previousTeacher: printTeacher("Delta Dan", "ძირითადი"),
                })
            );

            expect(screen.getByText("ჯგუფის მასწავლებლის შეცვლის შესახებ")).toBeInTheDocument();
            expect(
                screen.getByText(
                    "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებელი Delta Dan შეიცვალოს მასწავლებლით Gamma Gia " +
                        "(ხელფასის სქემა „ძირითადი“)."
                )
            ).toBeInTheDocument();
            expect(tables()).toHaveLength(0);
            expect(parts(sheet)).toHaveLength(6);
        });
    });

    describe("adding students (3)", () => {
        it("prints the students with their prices", () => {
            const sheet = renderSheet(
                groupOrderPrint(3, {
                    students: [printStudent("Alpha Ann", { fourWeekHours: 8.5, oneHourFee: 6, fourWeekFee: 51 })],
                })
            );

            expect(parts(sheet)).toContain("2026 წლის 1 დეკემბრიდან ჯგუფში 1205 დაემატოს მოსწავლე:");
            expect(cells(tables()[0])).toEqual([
                ["№", "მოსწავლე", "საათის ფასი", "4 კვირაში საათები", "4 კვირის გადასახადი", "შენიშვნა"],
                ["1", "Alpha Ann", "6.00", "8.5", "51.00", ""],
            ]);
            expect(tables()).toHaveLength(1);
        });
    });

    describe("removing students (4)", () => {
        // a removal line has no tariff
        it("lists the students with their notes, without prices", () => {
            const sheet = renderSheet(
                groupOrderPrint(4, {
                    students: [
                        printStudent("Alpha Ann", {
                            fourWeekHours: null,
                            oneHourFee: null,
                            fourWeekFee: null,
                            note: "წავიდა",
                        }),
                        printStudent("Beta Bob", { fourWeekHours: null, oneHourFee: null, fourWeekFee: null }),
                    ],
                })
            );

            expect(parts(sheet)).toContain("2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 გავიდნენ მოსწავლეები:");
            expect(cells(tables()[0])).toEqual([
                ["№", "მოსწავლე", "შენიშვნა"],
                ["1", "Alpha Ann", "წავიდა"],
                ["2", "Beta Bob", ""],
            ]);
        });
    });

    describe("transfer (5)", () => {
        it("prints the moved students with their new prices", () => {
            const sheet = renderSheet(
                groupOrderPrint(5, {
                    targetGroupCode: "1206",
                    students: [printStudent("Alpha Ann"), printStudent("Beta Bob", { note: "გადაყვანა" })],
                })
            );

            expect(parts(sheet)).toContain("2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 ჯგუფში 1206 გადავიდნენ:");
            expect(cells(tables()[0])).toEqual([
                ["№", "მოსწავლე", "საათის ფასი", "4 კვირაში საათები", "4 კვირის გადასახადი", "შენიშვნა"],
                ["1", "Alpha Ann", "5.25", "12", "63.00", ""],
                ["2", "Beta Bob", "5.25", "12", "63.00", "გადაყვანა"],
            ]);
        });
    });

    describe("schedule change (6)", () => {
        it("prints the old and the new schedule", () => {
            const sheet = renderSheet(
                groupOrderPrint(6, { previousDayTimePlaces: [monday, thursday], dayTimePlaces: [saturday, monday] })
            );

            expect(parts(sheet)).toEqual([
                "ცოდნის სახლი მიმოსი",
                "ბრძანება № 26.15",
                "2026 წლის 19 ნოემბერი",
                "ჯგუფის განრიგის შეცვლის შესახებ",
                "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის განრიგი:",
                "ძველი განრიგი:",
                "<table>",
                "ახალი განრიგი:",
                "<table>",
                "დირექტორი ____________ ნატალია ჭყონია",
            ]);
            expect(cells(tables()[0]).slice(1)).toEqual([
                ["ორშაბათი", "15:00", "1.5", "ოთახი 1"],
                ["ხუთშაბათი", "16:30", "2", "ოთახი 2"],
                ["კვირაში სულ", "3.5", ""],
            ]);
            expect(cells(tables()[1]).slice(1)).toEqual([
                ["შაბათი", "11:00", "3", "ოთახი 3"],
                ["ორშაბათი", "15:00", "1.5", "ოთახი 1"],
                ["კვირაში სულ", "4.5", ""],
            ]);
        });

        it("prints only the new schedule when the group had none", () => {
            renderSheet(groupOrderPrint(6, { dayTimePlaces: [saturday] }));

            expect(screen.queryByText("ძველი განრიგი:")).not.toBeInTheDocument();
            expect(screen.getByText("ახალი განრიგი:")).toBeInTheDocument();
            expect(tables()).toHaveLength(1);
        });
    });

    describe("closing (7)", () => {
        it("prints the text only", () => {
            renderSheet(groupOrderPrint(7));

            expect(tables()).toHaveLength(0);
        });
    });

    describe("student fees change (8)", () => {
        it("prints every value old and new side by side", () => {
            const sheet = renderSheet(
                groupOrderPrint(8, {
                    students: [
                        printStudent("Alpha Ann", {
                            fourWeekHours: 16,
                            oneHourFee: 6,
                            fourWeekFee: 96,
                            note: "კოეფიციენტი",
                            previousFourWeekHours: 12,
                            previousOneHourFee: 5.25,
                            previousFourWeekFee: 63,
                        }),
                    ],
                })
            );

            expect(parts(sheet)).toContain("2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის მოსწავლის საფასური:");
            expect(cells(tables()[0])).toEqual([
                ["№", "მოსწავლე", "საათის ფასი", "4 კვირაში საათები", "4 კვირის გადასახადი", "შენიშვნა"],
                ["ძველი", "ახალი", "ძველი", "ახალი", "ძველი", "ახალი"],
                ["1", "Alpha Ann", "5.25", "6.00", "12", "16", "63.00", "96.00", "კოეფიციენტი"],
            ]);
            expect(tables()).toHaveLength(1);
        });

        // the first header row spans the old and the new column of every value
        it("spans the header over the old and the new columns", () => {
            renderSheet(groupOrderPrint(8, { students: [printStudent("Alpha Ann")] }));

            const header = within(tables()[0]).getAllByRole("row")[0];
            expect(
                Array.from(header.querySelectorAll("th")).map((th) => [th.rowSpan, th.colSpan])
            ).toEqual([
                [2, 1],
                [2, 1],
                [1, 2],
                [1, 2],
                [1, 2],
                [2, 1],
            ]);
        });
    });

    describe("salary scheme change (9)", () => {
        it("prints the text only", () => {
            renderSheet(
                groupOrderPrint(9, {
                    teacher: printTeacher("Delta Dan", "ძირითადი"),
                    previousTeacher: printTeacher("Delta Dan", "საათობრივი"),
                })
            );

            expect(screen.getByText("მასწავლებლის ხელფასის სქემის შეცვლის შესახებ")).toBeInTheDocument();
            expect(
                screen.getByText(
                    "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებლის ხელფასის სქემა „საათობრივი“ შეიცვალოს სქემით " +
                        "„ძირითადი“ (მასწავლებელი Delta Dan)."
                )
            ).toBeInTheDocument();
            expect(tables()).toHaveLength(0);
        });
    });

    describe("weekly hours change (10)", () => {
        it("prints the old and the new schedule and the students' old and new hours and prices", () => {
            const sheet = renderSheet(
                groupOrderPrint(10, {
                    previousDayTimePlaces: [saturday],
                    dayTimePlaces: [printDay("შაბათი", "11:00", 4, "ოთახი 3")],
                    students: [
                        printStudent("Alpha Ann", {
                            fourWeekHours: 16,
                            oneHourFee: 5.25,
                            fourWeekFee: 84,
                            previousFourWeekHours: 12,
                            previousOneHourFee: 5.25,
                            previousFourWeekFee: 63,
                        }),
                    ],
                })
            );

            expect(parts(sheet)).toEqual([
                "ცოდნის სახლი მიმოსი",
                "ბრძანება № 26.15",
                "2026 წლის 19 ნოემბერი",
                "ჯგუფის საათების შეცვლის შესახებ",
                "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის კვირის საათები:",
                "ძველი განრიგი:",
                "<table>",
                "ახალი განრიგი:",
                "<table>",
                "მოსწავლეების საათები და ფასები:",
                "<table>",
                "დირექტორი ____________ ნატალია ჭყონია",
            ]);
            expect(lastRow(tables()[0])).toEqual(["კვირაში სულ", "3", ""]);
            expect(lastRow(tables()[1])).toEqual(["კვირაში სულ", "4", ""]);
            expect(lastRow(tables()[2])).toEqual([
                "1",
                "Alpha Ann",
                "5.25",
                "5.25",
                "12",
                "16",
                "63.00",
                "84.00",
                "",
            ]);
        });
    });
});
