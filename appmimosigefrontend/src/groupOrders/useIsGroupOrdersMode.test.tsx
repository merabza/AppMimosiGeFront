//useIsGroupOrdersMode.test.tsx

import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { createGroupOrdersStore, type GroupOrdersStore } from "../testUtils/groupOrdersTestStore";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import { useIsGroupOrdersMode } from "./useIsGroupOrdersMode";

const modeUrl = `${testBaseUrl}/grouporders/mode`;

function serveMode(isOrdersMode: boolean) {
    return mockFetch(() => ({
        status: 200,
        body: { isOrdersMode, transitionDate: null, switchedByUserName: null, switchedAt: null },
    }));
}

function renderMode(store: GroupOrdersStore) {
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    return renderHook(useIsGroupOrdersMode, { wrapper });
}

// lets started requests reach the mocked fetch
async function flush() {
    for (let i = 0; i < 5; i++) await act(async () => {});
}

describe("useIsGroupOrdersMode", () => {
    it("is true in the orders mode", async () => {
        const calls = serveMode(true);

        const { result } = renderMode(createGroupOrdersStore());

        await waitFor(() => expect(result.current).toBe(true));
        expect(calls.map((c) => c.url)).toEqual([modeUrl]);
    });

    it("is false in the groups mode", async () => {
        serveMode(false);

        const { result } = renderMode(createGroupOrdersStore());

        await waitFor(() => expect(result.current).toBe(false));
    });

    it("is undefined while the mode loads", async () => {
        mockFetch(() => new Promise<FetchReply>(() => {}));

        const { result } = renderMode(createGroupOrdersStore());
        await flush();

        expect(result.current).toBeUndefined();
    });

    // the mode endpoint checks the orders right; without it the group pages work as in the groups mode
    it("is false without the orders right and asks nothing", async () => {
        const calls = serveMode(true);

        const { result } = renderMode(createGroupOrdersStore("withoutRight"));
        await flush();

        expect(result.current).toBe(false);
        expect(calls).toHaveLength(0);
    });

    it("is undefined while the menu loads and asks nothing", async () => {
        const calls = serveMode(true);

        const { result } = renderMode(createGroupOrdersStore("loading"));
        await flush();

        expect(result.current).toBeUndefined();
        expect(calls).toHaveLength(0);
    });

    // an Admin may switch the mode while the cache still holds the old one
    it("loads the mode again when a page opens", async () => {
        const calls = serveMode(false);
        const store = createGroupOrdersStore();
        const first = renderMode(store);
        await waitFor(() => expect(first.result.current).toBe(false));
        first.unmount();

        renderMode(store);

        await waitFor(() => expect(calls).toHaveLength(2));
    });
});
