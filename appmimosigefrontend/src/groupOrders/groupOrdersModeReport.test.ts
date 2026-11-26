//groupOrdersModeReport.test.ts

import { describe, expect, it } from "vitest";
import type {
    IGroupOrdersMode,
    IGroupOrdersSwitchViolation,
    ISwitchToGroupOrders,
} from "../redux/types/groupOrdersTypes";
import {
    canSwitchToGroupOrders,
    groupOrdersModeText,
    lastSwitchText,
    splitSwitchGroups,
    switchConfirmText,
    switchReportSummary,
    switchToGroupEditingResultText,
} from "./groupOrdersModeReport";

const groupsMode: IGroupOrdersMode = {
    isOrdersMode: false,
    transitionDate: null,
    switchedByUserName: null,
    switchedAt: null,
};

const violation: IGroupOrdersSwitchViolation = {
    grpId: 5,
    groupCode: "1201",
    errorCode: "FourWeekHoursDoNotMatchSchedule",
    errorText: "hours do not match",
    date: "2026-11-26T00:00:00",
    row: "Student One",
};

// groups 1201 and 1202 get an initial order, 1103 does not
function report(changes: Partial<ISwitchToGroupOrders> = {}): ISwitchToGroupOrders {
    return {
        dryRun: true,
        switched: false,
        transitionDate: "2026-11-26T00:00:00",
        violations: [],
        groups: [
            { grpId: 5, groupCode: "1201", initialOrderDate: "2026-09-02T00:00:00" },
            { grpId: 9, groupCode: "1103", initialOrderDate: null },
            { grpId: 6, groupCode: "1202", initialOrderDate: "2026-12-01T00:00:00" },
        ],
        ...changes,
    };
}

describe("groupOrdersModeReport", () => {
    it("names the groups mode", () => {
        expect(groupOrdersModeText(groupsMode)).toEqual({
            name: "ჯგუფების რედაქტირება",
            description: "ჯგუფი ჯგუფის ფორმით იცვლება",
        });
    });

    it("names the orders mode with its transition day", () => {
        const mode = { ...groupsMode, isOrdersMode: true, transitionDate: "2026-11-26T00:00:00" };

        expect(groupOrdersModeText(mode)).toEqual({
            name: "ბრძანებები 26.11.2026-დან",
            description: "ჯგუფი მხოლოდ ბრძანებით იცვლება",
        });
    });

    it("tells who switched the mode last and when", () => {
        expect(lastSwitchText(groupsMode)).toBeNull();
        expect(
            lastSwitchText({ ...groupsMode, switchedByUserName: "admin", switchedAt: "2026-11-26T15:30:12" })
        ).toBe("ბოლოს გადართო admin, 26.11.2026 15:30");
    });

    it("splits the groups by the initial order in the server's order", () => {
        const { withInitialOrder, withoutInitialOrder } = splitSwitchGroups(report());

        expect(withInitialOrder.map((g) => g.groupCode)).toEqual(["1201", "1202"]);
        expect(withoutInitialOrder.map((g) => g.groupCode)).toEqual(["1103"]);
    });

    // D219: the real run checks again, so it is offered only after a clean check
    it("allows the switch only after a check without violations", () => {
        expect(canSwitchToGroupOrders(null)).toBe(false);
        expect(canSwitchToGroupOrders(report())).toBe(true);
        expect(canSwitchToGroupOrders(report({ violations: [violation] }))).toBe(false);
        expect(canSwitchToGroupOrders(report({ dryRun: false }))).toBe(false);
        expect(canSwitchToGroupOrders(report({ dryRun: false, switched: true }))).toBe(false);
    });

    it("sums up a clean check", () => {
        expect(switchReportSummary(report())).toEqual({
            variant: "info",
            text:
                "შემოწმება: დარღვევა არ არის. გადასვლის დღე 26.11.2026. საწყის ბრძანებას მიიღებს 2 ჯგუფი, " +
                "1 კი ვერ მიიღებს.",
        });
    });

    it("sums up a check with violations", () => {
        expect(switchReportSummary(report({ violations: [violation, violation] }))).toEqual({
            variant: "danger",
            text:
                "შემოწმება: 2 დარღვევა. გადასვლა შეუძლებელია, სანამ დარღვევები ჯგუფის ფორმით არ გასწორდება. " +
                "გადასვლის დღე 26.11.2026. საწყის ბრძანებას მიიღებს 2 ჯგუფი, 1 კი ვერ მიიღებს.",
        });
    });

    // D219: a group changed after the check
    it("sums up a real run stopped by violations", () => {
        expect(switchReportSummary(report({ dryRun: false, violations: [violation] }))).toEqual({
            variant: "danger",
            text:
                "გადასვლა არ შესრულდა: ხელახალმა შემოწმებამ 1 დარღვევა იპოვა. გადასვლა შეუძლებელია, სანამ " +
                "დარღვევები ჯგუფის ფორმით არ გასწორდება. გადასვლის დღე 26.11.2026. საწყის ბრძანებას მიიღებს 2 " +
                "ჯგუფი, 1 კი ვერ მიიღებს.",
        });
    });

    it("sums up a done switch", () => {
        expect(switchReportSummary(report({ dryRun: false, switched: true }))).toEqual({
            variant: "success",
            text: "გადასვლა შესრულდა 26.11.2026-ით: საწყისი ბრძანება შეექმნა 2 ჯგუფს.",
        });
    });

    it("asks before the switch with the groups of the check", () => {
        expect(switchConfirmText(report())).toBe(
            "საწყისი ბრძანება შეექმნება 2 ჯგუფს და ამის შემდეგ ჯგუფი მხოლოდ ბრძანებით შეიცვლება. 1 ჯგუფი " +
                "საწყის ბრძანებას ვერ მიიღებს და ბრძანებითაც ვერ შეიცვლება. გავაგრძელო?"
        );
    });

    it("does not mention groups without an initial order when there are none", () => {
        const allGroups = report({ groups: [report().groups[0]] });

        expect(switchConfirmText(allGroups)).toBe(
            "საწყისი ბრძანება შეექმნება 1 ჯგუფს და ამის შემდეგ ჯგუფი მხოლოდ ბრძანებით შეიცვლება. გავაგრძელო?"
        );
    });

    it("tells how many orders the return removed", () => {
        expect(
            switchToGroupEditingResultText({ fileName: "GroupOrders_20261126153000.json", ordersCount: 71 })
        ).toBe("ჯგუფების რედაქტირება დაბრუნდა: 71 ბრძანება ფაილში შეინახა და წაიშალა.");
    });
});
