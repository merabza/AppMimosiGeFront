//weekDaysOrdersMenu.test.tsx

import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { createWeekDaysOrdersStore } from "../testUtils/weekDaysOrdersTestStore";
import {
    weekDaysOrderEditUrl,
    weekDaysOrderPrintUrl,
    weekDaysOrdersMenuKey,
    useHasWeekDaysOrdersRight,
} from "./weekDaysOrdersMenu";

function hasRight(menu: MenuState) {
    const store = createWeekDaysOrdersStore(menu);
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    return renderHook(() => useHasWeekDaysOrdersRight(), { wrapper }).result.current;
}

describe("weekDaysOrdersMenu", () => {
    it("is the backend filter's menu key", () => {
        expect(weekDaysOrdersMenuKey).toBe("weekDaysOrders");
    });

    it("knows the right from the menu", () => {
        expect(hasRight("withRight")).toBe(true);
        expect(hasRight("withoutRight")).toBe(false);
        expect(hasRight("loading")).toBeUndefined();
        expect(hasRight("notLoaded")).toBeUndefined();
    });

    it("builds the editor and print urls", () => {
        expect(weekDaysOrderEditUrl(12)).toBe("/weekDaysOrderEdit/12");
        expect(weekDaysOrderPrintUrl(12)).toBe("/weekDaysOrderPrint/12");
    });
});
