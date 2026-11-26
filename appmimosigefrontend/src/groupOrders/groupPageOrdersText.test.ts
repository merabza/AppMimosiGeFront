//groupPageOrdersText.test.ts

import { describe, expect, it } from "vitest";
import { groupOrderRow } from "../testUtils/groupOrdersTestStore";
import {
    groupPageOrderTypes,
    groupPageOrderTypeText,
    groupPageOrdersFilterFields,
    groupPageReadOnlyText,
} from "./groupPageOrdersText";

describe("groupPageOrdersText", () => {
    // order 0 comes only from the switch (D196), order 1 only for a new group (D199)
    it("offers the orders 2 to 10 on the group page", () => {
        expect(groupPageOrderTypes).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it("filters the list by the group", () => {
        expect(groupPageOrdersFilterFields(7)).toEqual([{ fieldName: "groupId", value: "7" }]);
    });

    it("names an order by its type", () => {
        expect(groupPageOrderTypeText(groupOrderRow({ orderType: 3 }))).toBe("მოსწავლეების დამატება");
        expect(groupPageOrderTypeText(groupOrderRow({ orderType: 0, number: null }))).toBe(
            "საწყისი მდგომარეობა"
        );
    });

    // a transfer is listed for both groups
    it("adds the direction to a transfer", () => {
        const transfer = groupOrderRow({
            orderType: 5,
            groupCode: "1201",
            targetGroupId: 6,
            targetGroupCode: "1202",
        });

        expect(groupPageOrderTypeText(transfer)).toBe("გადაყვანა: 1201 → 1202");
    });

    it("tells why the form is read-only", () => {
        const text = "ჯგუფის ყოველი ცვლილება ბრძანებით კეთდება, ამიტომ ფორმა მხოლოდ სანახავია.";

        expect(groupPageReadOnlyText(true)).toBe(text);
        expect(groupPageReadOnlyText(undefined)).toBe(text);
        expect(groupPageReadOnlyText(false)).toBe(
            `${text} ამ ჯგუფს საწყისი ან შექმნის ბრძანება არ აქვს და ბრძანებით ვერ შეიცვლება.`
        );
    });
});
