//groupOrderTypes.test.ts

import { describe, expect, it } from "vitest";
import {
    editorGroupOrderTypes,
    GroupOrderType,
    groupOrderTypeName,
    groupOrderTypes,
    initialGroupOrderType,
    newGroupOrderTypes,
} from "./groupOrderTypes";

describe("groupOrderTypes", () => {
    it("lists the types 0–10 in order", () => {
        expect(groupOrderTypes).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    // the initial order (0) is made by the switch to orders only (D196)
    it("offers every type but the initial one for a new order", () => {
        expect(initialGroupOrderType).toBe(0);
        expect(newGroupOrderTypes).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    // backend's EGroupOrderType
    it("names the types like the backend", () => {
        expect(GroupOrderType).toEqual({
            Initial: 0,
            CreateGroup: 1,
            ChangeTeacher: 2,
            AddStudents: 3,
            RemoveStudents: 4,
            TransferStudents: 5,
            ChangeSchedule: 6,
            CloseGroup: 7,
            ChangeStudentFees: 8,
            ChangeSalaryScheme: 9,
            ChangeWeeklyHours: 10,
        });
    });

    it("edits the orders 1–5 and 7", () => {
        expect(editorGroupOrderTypes).toEqual([1, 2, 3, 4, 5, 7]);
    });
});

describe("groupOrderTypeName", () => {
    // the names of the manager's document
    it.each([
        [0, "საწყისი მდგომარეობა"],
        [1, "ჯგუფის შექმნა"],
        [2, "მასწავლებლის შეცვლა"],
        [3, "მოსწავლეების დამატება"],
        [4, "მოსწავლეების გაყვანა"],
        [5, "გადაყვანა"],
        [6, "განრიგის შეცვლა"],
        [7, "ჯგუფის დახურვა"],
        [8, "მოსწავლის საფასურის შეცვლა"],
        [9, "მასწავლებლის სქემის შეცვლა"],
        [10, "კვირის საათების შეცვლა"],
    ])("names type %i %s", (orderType, name) => {
        expect(groupOrderTypeName(orderType)).toBe(name);
    });

    it("shows an unknown type by its number", () => {
        expect(groupOrderTypeName(11)).toBe("11");
        expect(groupOrderTypeName(-1)).toBe("-1");
    });
});
