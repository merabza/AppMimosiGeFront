//groupOrderMessages.test.ts

import { describe, expect, it } from "vitest";
import type { IGroupOrder } from "../redux/types/groupOrdersTypes";
import {
    createOrderPauseMessage,
    deleteOrderConfirmText,
    groupOrderStatusText,
} from "./groupOrderMessages";

function order(changes: Partial<IGroupOrder> = {}): IGroupOrder {
    return {
        id: 33,
        orderType: 1,
        number: "26.16",
        issueDate: "2026-11-24T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        isPaused: false,
        academicYearId: 11,
        groupId: 12,
        targetGroupId: null,
        groupCode: "1206",
        courseId: 3,
        groupSizeId: 4,
        studentStatusId: 2,
        voidDate: null,
        organizationName: null,
        signerTitle: null,
        signerName: null,
        createdByUserName: "manager",
        createdAt: "2026-11-24T10:00:00",
        changedByUserName: null,
        changedAt: null,
        teachers: [],
        students: [],
        dayTimePlaces: [],
        ...changes,
    };
}

describe("groupOrderStatusText", () => {
    it("calls an unsaved order new", () => {
        expect(groupOrderStatusText(undefined)).toBe("ახალი");
    });

    it("calls a paused order paused", () => {
        expect(groupOrderStatusText(order({ isPaused: true }))).toBe("დაპაუზებული");
    });

    it("calls another saved order in force", () => {
        expect(groupOrderStatusText(order())).toBe("მოქმედი");
    });
});

describe("createOrderPauseMessage", () => {
    const willPause =
        "მასწავლებლის ან განრიგის გარეშე ბრძანება დაპაუზებულად შეინახება: ჯგუფი ჯერ არ შეიქმნება, კოდი კი დაკავებული " +
        "იქნება. ბრძანება გააქტიურდება, როცა მასწავლებელი და განრიგი შეივსება";

    // D186
    it.each([undefined, true])("warns that an order saved before as %s will be paused", (savedIsPaused) => {
        expect(createOrderPauseMessage(savedIsPaused, true)).toBe(willPause);
    });

    // D213
    it("warns that an active order will be paused again and its group deleted", () => {
        expect(createOrderPauseMessage(false, true)).toBe(
            "მასწავლებლის ან განრიგის გარეშე ბრძანება ისევ დაპაუზდება: ჯგუფი წაიშლება გაკვეთილებითა და დასწრებით, " +
                "ბრძანება კი თავისი ნომრითა და კოდით დარჩება"
        );
    });

    it("tells that a paused order will be activated", () => {
        expect(createOrderPauseMessage(true, false)).toBe(
            "მასწავლებელი და განრიგი შევსებულია: შენახვისას ბრძანება გააქტიურდება და ჯგუფი შეიქმნება"
        );
    });

    it.each([undefined, false])("says nothing when an order saved before as %s stays active", (savedIsPaused) => {
        expect(createOrderPauseMessage(savedIsPaused, false)).toBeNull();
    });
});

describe("deleteOrderConfirmText", () => {
    // D191, D192
    it("warns that deleting an active create order deletes its group", () => {
        expect(deleteOrderConfirmText(order())).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.16 (ჯგუფის შექმნა)? ჯგუფი 1206 წაიშლება მისი " +
                "სტრიქონებით, გაკვეთილებით, დასწრებითა და სხვა ბრძანებებით. ბრძანების ნომერი აღარ გამოიყენება."
        );
    });

    it("asks about a paused create order, which has no group yet", () => {
        expect(deleteOrderConfirmText(order({ isPaused: true }))).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.16 (ჯგუფის შექმნა)? ბრძანების ნომერი აღარ გამოიყენება."
        );
    });

    it("asks about another order by its number and type", () => {
        expect(deleteOrderConfirmText(order({ orderType: 4, number: "26.20" }))).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № 26.20 (მოსწავლეების გაყვანა)? ბრძანების ნომერი აღარ " +
                "გამოიყენება."
        );
    });

    it("leaves out a missing number", () => {
        expect(deleteOrderConfirmText(order({ orderType: 4, number: null }))).toBe(
            "დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება (მოსწავლეების გაყვანა)?"
        );
    });
});
