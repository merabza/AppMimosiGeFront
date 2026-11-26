//groupOrderPrintText.test.ts

import { describe, expect, it } from "vitest";
import {
    groupOrderPrint,
    printDay,
    printStudent,
    printTeacher,
} from "../testUtils/groupOrderPrintTestData";
import {
    georgianDate,
    georgianDateFrom,
    groupOrderPrintIntro,
    groupOrderPrintTitle,
    isGroupOrderPrintable,
    scheduleWeeklyHours,
    signatureLine,
    teacherWithScheme,
} from "./groupOrderPrintText";

describe("georgianDate", () => {
    it.each([
        ["2027-01-05T00:00:00", "2027 წლის 5 იანვარი"],
        ["2027-02-10T00:00:00", "2027 წლის 10 თებერვალი"],
        ["2027-03-01T00:00:00", "2027 წლის 1 მარტი"],
        ["2027-04-01T00:00:00", "2027 წლის 1 აპრილი"],
        ["2027-05-01T00:00:00", "2027 წლის 1 მაისი"],
        ["2027-06-01T00:00:00", "2027 წლის 1 ივნისი"],
        ["2027-07-01T00:00:00", "2027 წლის 1 ივლისი"],
        ["2027-08-31T00:00:00", "2027 წლის 31 აგვისტო"],
        ["2026-09-01T00:00:00", "2026 წლის 1 სექტემბერი"],
        ["2026-10-15T00:00:00", "2026 წლის 15 ოქტომბერი"],
        ["2026-11-19T00:00:00", "2026 წლის 19 ნოემბერი"],
        ["2026-12-31T00:00:00", "2026 წლის 31 დეკემბერი"],
    ])("writes %s as %s", (value, text) => {
        expect(georgianDate(value)).toBe(text);
    });

    // the API's dates have no time zone: the day stays the same at any time of that day
    it("ignores the time of the day", () => {
        expect(georgianDate("2026-11-19T23:59:59")).toBe("2026 წლის 19 ნოემბერი");
    });
});

describe("georgianDateFrom", () => {
    it.each([
        ["2027-01-05T00:00:00", "2027 წლის 5 იანვრიდან"],
        ["2027-02-10T00:00:00", "2027 წლის 10 თებერვლიდან"],
        ["2027-03-01T00:00:00", "2027 წლის 1 მარტიდან"],
        ["2027-04-01T00:00:00", "2027 წლის 1 აპრილიდან"],
        ["2027-05-01T00:00:00", "2027 წლის 1 მაისიდან"],
        ["2027-06-01T00:00:00", "2027 წლის 1 ივნისიდან"],
        ["2027-07-01T00:00:00", "2027 წლის 1 ივლისიდან"],
        ["2027-08-31T00:00:00", "2027 წლის 31 აგვისტოდან"],
        ["2026-09-01T00:00:00", "2026 წლის 1 სექტემბრიდან"],
        ["2026-10-15T00:00:00", "2026 წლის 15 ოქტომბრიდან"],
        ["2026-11-19T00:00:00", "2026 წლის 19 ნოემბრიდან"],
        ["2026-12-01T00:00:00", "2026 წლის 1 დეკემბრიდან"],
    ])("writes %s as %s", (value, text) => {
        expect(georgianDateFrom(value)).toBe(text);
    });
});

describe("isGroupOrderPrintable", () => {
    // D193: the initial order has no number and no print form
    it("does not print the initial order", () => {
        expect(isGroupOrderPrintable({ orderType: 0, isPaused: false })).toBe(false);
    });

    // D215: a paused create order does not act yet
    it("does not print a paused order", () => {
        expect(isGroupOrderPrintable({ orderType: 1, isPaused: true })).toBe(false);
    });

    it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])("prints an order of type %i", (orderType) => {
        expect(isGroupOrderPrintable({ orderType, isPaused: false })).toBe(true);
    });
});

describe("groupOrderPrintTitle", () => {
    // GROUP_ORDERS.md §7
    it.each([
        [1, "ჯგუფის შექმნის შესახებ"],
        [2, "ჯგუფის მასწავლებლის შეცვლის შესახებ"],
        [3, "ჯგუფში მოსწავლეების დამატების შესახებ"],
        [4, "ჯგუფიდან მოსწავლეების გაყვანის შესახებ"],
        [5, "მოსწავლეების ჯგუფიდან ჯგუფში გადაყვანის შესახებ"],
        [6, "ჯგუფის განრიგის შეცვლის შესახებ"],
        [7, "ჯგუფის დახურვის შესახებ"],
        [8, "მოსწავლის საფასურის შეცვლის შესახებ"],
        [9, "მასწავლებლის ხელფასის სქემის შეცვლის შესახებ"],
        [10, "ჯგუფის საათების შეცვლის შესახებ"],
    ])("titles type %i %s", (orderType, title) => {
        expect(groupOrderPrintTitle(orderType)).toBe(title);
    });

    it("titles an unknown type by its number", () => {
        expect(groupOrderPrintTitle(11)).toBe("11");
    });
});

describe("groupOrderPrintIntro", () => {
    const ann = printStudent("Alpha Ann");
    const bob = printStudent("Beta Bob");
    const newTeacher = printTeacher("Gamma Gia", "ძირითადი");
    const oldTeacher = printTeacher("Delta Dan", "საათობრივი");

    it("creates the group", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(1, { teacher: newTeacher }))).toBe(
            "2026 წლის 1 დეკემბრიდან შეიქმნას ჯგუფი 1205:"
        );
    });

    // GROUP_ORDERS.md §7
    it("replaces the current teacher with the new one", () => {
        expect(
            groupOrderPrintIntro(groupOrderPrint(2, { teacher: newTeacher, previousTeacher: oldTeacher }))
        ).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებელი Delta Dan შეიცვალოს მასწავლებლით Gamma Gia " +
                "(ხელფასის სქემა „ძირითადი“)."
        );
    });

    // D190: without a current teacher the order just appoints the new one
    it("appoints the new teacher of a group without one", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(2, { teacher: newTeacher }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებლად დაინიშნოს Gamma Gia (ხელფასის სქემა „ძირითადი“)."
        );
    });

    it("adds students", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(3, { students: [ann, bob] }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფში 1205 დაემატონ მოსწავლეები:"
        );
    });

    it("adds one student", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(3, { students: [ann] }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფში 1205 დაემატოს მოსწავლე:"
        );
    });

    it("removes students", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(4, { students: [ann, bob] }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 გავიდნენ მოსწავლეები:"
        );
    });

    it("removes one student", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(4, { students: [ann] }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 გავიდეს მოსწავლე:"
        );
    });

    // GROUP_ORDERS.md §7
    it("transfers students to the target group", () => {
        expect(
            groupOrderPrintIntro(groupOrderPrint(5, { targetGroupCode: "1206", students: [ann, bob] }))
        ).toBe("2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 ჯგუფში 1206 გადავიდნენ:");
    });

    it("transfers one student to the target group", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(5, { targetGroupCode: "1206", students: [ann] }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფიდან 1205 ჯგუფში 1206 გადავიდეს:"
        );
    });

    it("changes the schedule", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(6))).toBe(
            "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის განრიგი:"
        );
    });

    // GROUP_ORDERS.md §7
    it("closes the group", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(7))).toBe("2026 წლის 1 დეკემბრიდან დაიხუროს ჯგუფი 1205.");
    });

    it("changes the fees of students", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(8, { students: [ann, bob] }))).toBe(
            "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის მოსწავლეების საფასური:"
        );
    });

    it("changes the fee of one student", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(8, { students: [ann] }))).toBe(
            "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის მოსწავლის საფასური:"
        );
    });

    it("replaces the salary scheme of the teacher", () => {
        expect(
            groupOrderPrintIntro(
                groupOrderPrint(9, {
                    teacher: printTeacher("Delta Dan", "ძირითადი"),
                    previousTeacher: oldTeacher,
                })
            )
        ).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებლის ხელფასის სქემა „საათობრივი“ შეიცვალოს სქემით " +
                "„ძირითადი“ (მასწავლებელი Delta Dan)."
        );
    });

    // the server always finds the teacher whose scheme changes; without it the old scheme is just left out
    it("names only the new salary scheme without the current teacher", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(9, { teacher: printTeacher("Delta Dan", "ძირითადი") }))).toBe(
            "2026 წლის 1 დეკემბრიდან ჯგუფ 1205-ის მასწავლებლის ხელფასის სქემა შეიცვალოს სქემით „ძირითადი“ " +
                "(მასწავლებელი Delta Dan)."
        );
    });

    it("changes the weekly hours", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(10, { students: [ann] }))).toBe(
            "2026 წლის 1 დეკემბრიდან შეიცვალოს ჯგუფ 1205-ის კვირის საათები:"
        );
    });

    it("has no text for an unknown type", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(11))).toBeNull();
    });

    it("dates the text by the order date", () => {
        expect(groupOrderPrintIntro(groupOrderPrint(7, { orderDate: "2027-01-10T00:00:00" }))).toBe(
            "2027 წლის 10 იანვრიდან დაიხუროს ჯგუფი 1205."
        );
    });
});

describe("teacherWithScheme", () => {
    it("adds the salary scheme to the teacher's name", () => {
        expect(teacherWithScheme(printTeacher("Gamma Gia", "ძირითადი"))).toBe(
            "Gamma Gia (ხელფასის სქემა „ძირითადი“)"
        );
    });
});

describe("signatureLine", () => {
    // D193: the signer comes from the order
    it("signs with the title, a line and the name", () => {
        expect(signatureLine(groupOrderPrint(7))).toBe("დირექტორი ____________ ნატალია ჭყონია");
    });

    it("leaves only the line without a signer", () => {
        expect(signatureLine(groupOrderPrint(7, { signerTitle: "", signerName: "" }))).toBe("____________");
    });
});

describe("scheduleWeeklyHours", () => {
    it("sums the hours of the schedule", () => {
        expect(
            scheduleWeeklyHours([printDay("ორშაბათი", "15:00", 1.5, "1"), printDay("ხუთშაბათი", "16:00", 2, "2")])
        ).toBe(3.5);
    });

    it("is 0 without a schedule", () => {
        expect(scheduleWeeklyHours([])).toBe(0);
    });
});
