//groupOrderEditability.test.ts

import { describe, expect, it } from "vitest";
import type { IGroupOrder } from "../redux/types/groupOrdersTypes";
import { groupOrderEditability } from "./groupOrderEditability";

const today = "2026-11-25";

function order(orderDate: string, changes: Partial<IGroupOrder> = {}): IGroupOrder {
    return {
        id: 31,
        orderType: 3,
        number: "26.15",
        issueDate: "2026-11-20T00:00:00",
        orderDate: `${orderDate}T00:00:00`,
        isPaused: false,
        academicYearId: 11,
        groupId: 5,
        targetGroupId: null,
        groupCode: null,
        courseId: null,
        groupSizeId: null,
        studentStatusId: null,
        voidDate: null,
        organizationName: null,
        signerTitle: null,
        signerName: null,
        createdByUserName: "manager",
        createdAt: "2026-11-20T10:00:00",
        changedByUserName: null,
        changedAt: null,
        teachers: [],
        students: [],
        dayTimePlaces: [],
        ...changes,
    };
}

const pastOrderReason =
    "ბრძანების თარიღი დღევანდელზე ადრეა: წარსული თარიღის ბრძანების შეცვლა და წაშლა მხოლოდ სპეციალური უფლებით შეიძლება";

describe("groupOrderEditability", () => {
    // D184: without the right an order is saved only with today's or a later date
    it("lets a new order be saved from today on without the right", () => {
        expect(groupOrderEditability(undefined, today, false)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: today,
            canDelete: false,
        });
    });

    it("lets a new order have any date with the right", () => {
        expect(groupOrderEditability(undefined, today, true)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: undefined,
            canDelete: false,
        });
    });

    it.each([today, "2026-12-01"])("lets an order of %s be changed and deleted without the right", (orderDate) => {
        expect(groupOrderEditability(order(orderDate), today, false)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: today,
            canDelete: true,
        });
    });

    it("shows a past order only, without the right", () => {
        expect(groupOrderEditability(order("2026-11-24"), today, false)).toEqual({
            readOnly: true,
            reason: pastOrderReason,
            minOrderDate: undefined,
            canDelete: false,
        });
    });

    it("lets a past order be changed and deleted with the right", () => {
        expect(groupOrderEditability(order("2026-11-24"), today, true)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: undefined,
            canDelete: true,
        });
    });

    // D210, D211: a paused order opens with its old date and is deleted with it, but is saved only from today on
    it("lets a past paused order be changed from today on and deleted, without the right", () => {
        expect(groupOrderEditability(order("2026-11-01", { orderType: 1, isPaused: true }), today, false)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: today,
            canDelete: true,
        });
    });

    // D196: only the wizards create and delete the initial order; with the right it changes whatever its date
    it("shows an initial order only, without the right", () => {
        expect(groupOrderEditability(order("2026-12-01", { orderType: 0, number: null }), today, false)).toEqual({
            readOnly: true,
            reason: "საწყისი ბრძანების შეცვლა მხოლოდ სპეციალური უფლებით შეიძლება",
            minOrderDate: undefined,
            canDelete: false,
        });
    });

    it("lets an initial order of any date be changed with the right, never deleted", () => {
        expect(groupOrderEditability(order("2026-09-01", { orderType: 0, number: null }), today, true)).toEqual({
            readOnly: false,
            reason: null,
            minOrderDate: undefined,
            canDelete: false,
        });
    });
});
