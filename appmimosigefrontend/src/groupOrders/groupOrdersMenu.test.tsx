//groupOrdersMenu.test.tsx

import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { setNavMenu } from "../appcarcass/redux/slices/navMenuSlice";
import { mainMenu, type MenuState } from "../testUtils/studentContractsTestStore";
import { createGroupOrdersStore } from "../testUtils/groupOrdersTestStore";
import {
    changePastGroupOrdersClaim,
    groupOrderEditRoute,
    groupOrderEditUrl,
    groupOrderPrintRoute,
    groupOrderPrintUrl,
    groupOrdersMenuKey,
    groupOrdersModeMenuKey,
    newGroupOrderParams,
    newGroupOrderUrl,
    useCanChangePastGroupOrders,
    useHasGroupOrdersModeRight,
    useHasGroupOrdersRight,
} from "./groupOrdersMenu";

// menKeys: the main menu's items instead of the menu state's
function renderWith<T>(hook: () => T, menu: MenuState, ...menKeys: string[]) {
    const store = createGroupOrdersStore(menu);
    if (menKeys.length > 0) store.dispatch(setNavMenu(mainMenu(...menKeys)));
    const wrapper = ({ children }: { children: ReactNode }) => (
        <Provider store={store}>{children}</Provider>
    );
    return renderHook(hook, { wrapper }).result.current;
}

describe("useHasGroupOrdersRight", () => {
    it("is true when the main menu has the orders item", () => {
        expect(renderWith(useHasGroupOrdersRight, "withRight")).toBe(true);
    });

    it("is false when the main menu lacks the item", () => {
        expect(renderWith(useHasGroupOrdersRight, "withoutRight")).toBe(false);
    });

    it("is undefined while the menu is loading", () => {
        expect(renderWith(useHasGroupOrdersRight, "loading")).toBeUndefined();
    });

    it("is undefined before the menu is loaded", () => {
        expect(renderWith(useHasGroupOrdersRight, "notLoaded")).toBeUndefined();
    });
});

// the wizards' item is Admin's only, apart from the orders item
describe("useHasGroupOrdersModeRight", () => {
    it("is true when the main menu has the wizards' item", () => {
        expect(renderWith(useHasGroupOrdersModeRight, "withRight", "groupOrdersMode")).toBe(true);
    });

    it("is false with the orders item only", () => {
        expect(renderWith(useHasGroupOrdersModeRight, "withRight")).toBe(false);
    });

    it("is undefined while the menu is loading", () => {
        expect(renderWith(useHasGroupOrdersModeRight, "loading")).toBeUndefined();
    });

    it("is undefined before the menu is loaded", () => {
        expect(renderWith(useHasGroupOrdersModeRight, "notLoaded")).toBeUndefined();
    });
});

describe("route keys", () => {
    it("match the backend menu item and the editor route", () => {
        expect(groupOrdersMenuKey).toBe("groupOrders");
        expect(groupOrderEditRoute).toBe("groupOrderEdit");
    });

    //the backend's UserMustHaveGroupOrdersModeRightsFilter.MenuKey
    it("matches the backend menu item of the wizards", () => {
        expect(groupOrdersModeMenuKey).toBe("groupOrdersMode");
    });

    it("builds the editor address of an order", () => {
        expect(groupOrderEditUrl(21)).toBe("/groupOrderEdit/21");
    });

    it("builds the editor address of a new order of a type", () => {
        expect(newGroupOrderUrl(3)).toBe("/groupOrderEdit?orderType=3");
        expect(newGroupOrderUrl(10)).toBe("/groupOrderEdit?orderType=10");
    });

    it("builds the editor address of a new order of a group", () => {
        expect(newGroupOrderUrl(7, 5)).toBe("/groupOrderEdit?orderType=7&groupId=5");
    });

    it("builds the print form address of an order", () => {
        expect(groupOrderPrintRoute).toBe("groupOrderPrint");
        expect(groupOrderPrintUrl(21)).toBe("/groupOrderPrint/21");
    });
});

describe("newGroupOrderParams", () => {
    const params = (query: string) => newGroupOrderParams(new URLSearchParams(query));

    it("reads the type and the group of a new order's address", () => {
        expect(params("orderType=5&groupId=12")).toEqual({ orderType: 5, groupId: 12 });
    });

    it("reads a new order without a group", () => {
        expect(params("orderType=1")).toEqual({ orderType: 1, groupId: null });
    });

    // D196: the initial order is created by the transition only
    it.each(["", "orderType=", "orderType=0", "orderType=11", "orderType=x", "orderType=2.5"])(
        "has no type for %j",
        (query) => {
            expect(params(query).orderType).toBeNull();
        }
    );

    it.each(["groupId=", "groupId=0", "groupId=-3", "groupId=1.5", "groupId=x"])("has no group for %j", (query) => {
        expect(params(`orderType=3&${query}`).groupId).toBeNull();
    });
});

describe("useCanChangePastGroupOrders", () => {
    function renderWithClaims(appClaims?: string[]) {
        const store = createGroupOrdersStore("withRight", appClaims);
        const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
        return renderHook(useCanChangePastGroupOrders, { wrapper }).result.current;
    }

    it("is true with the special right", () => {
        expect(changePastGroupOrdersClaim).toBe("ChangePastGroupOrders");
        expect(renderWithClaims(["CheckPayments", "ChangePastGroupOrders"])).toBe(true);
    });

    it("is false without it", () => {
        expect(renderWithClaims(["CheckPayments"])).toBe(false);
        expect(renderWithClaims()).toBe(false);
    });
});
