//salaryOrdersMenu.test.tsx

import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { createSalaryOrdersStore } from "../testUtils/salaryOrdersTestStore";
import {
    newSalaryOrderType,
    newSalaryOrderUrl,
    salaryOrderEditUrl,
    salaryOrderPrintUrl,
    salaryOrdersMenuKey,
    useHasSalaryOrdersRight,
} from "./salaryOrdersMenu";

function hasRight(menu: MenuState) {
    const store = createSalaryOrdersStore(menu);
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    return renderHook(() => useHasSalaryOrdersRight(), { wrapper }).result.current;
}

describe("salaryOrdersMenu", () => {
    it("is the backend filter's menu key", () => {
        expect(salaryOrdersMenuKey).toBe("salaryOrders");
    });

    it("knows the right from the menu", () => {
        expect(hasRight("withRight")).toBe(true);
        expect(hasRight("withoutRight")).toBe(false);
        expect(hasRight("loading")).toBeUndefined();
        expect(hasRight("notLoaded")).toBeUndefined();
    });

    it("builds the editor, new order and print urls", () => {
        expect(salaryOrderEditUrl(12)).toBe("/salaryOrderEdit/12");
        expect(newSalaryOrderUrl(2)).toBe("/salaryOrderEdit?orderType=2");
        expect(salaryOrderPrintUrl(12)).toBe("/salaryOrderPrint/12");
    });

    it.each([
        ["orderType=1", 1],
        ["orderType=2", 2],
        ["orderType=3", 3],
        ["orderType=4", 4],
        ["orderType=5", 5],
        ["orderType=6", null],
        ["orderType=0", null],
        ["orderType=abc", null],
        ["", null],
    ])("reads the new order type from %j", (search, expected) => {
        expect(newSalaryOrderType(new URLSearchParams(search))).toBe(expected);
    });
});
