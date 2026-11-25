//groupOrdersMenu.test.tsx

import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { createGroupOrdersStore } from "../testUtils/groupOrdersTestStore";
import {
    groupOrderEditRoute,
    groupOrderEditUrl,
    groupOrdersMenuKey,
    newGroupOrderUrl,
    useHasGroupOrdersRight,
} from "./groupOrdersMenu";

function renderWith<T>(hook: () => T, menu: MenuState) {
    const store = createGroupOrdersStore(menu);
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

describe("route keys", () => {
    it("match the backend menu item and the editor route", () => {
        expect(groupOrdersMenuKey).toBe("groupOrders");
        expect(groupOrderEditRoute).toBe("groupOrderEdit");
    });

    it("builds the editor address of an order", () => {
        expect(groupOrderEditUrl(21)).toBe("/groupOrderEdit/21");
    });

    it("builds the editor address of a new order of a type", () => {
        expect(newGroupOrderUrl(3)).toBe("/groupOrderEdit?orderType=3");
        expect(newGroupOrderUrl(10)).toBe("/groupOrderEdit?orderType=10");
    });
});
