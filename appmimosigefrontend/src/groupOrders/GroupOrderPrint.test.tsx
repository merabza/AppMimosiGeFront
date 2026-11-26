//GroupOrderPrint.test.tsx

import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { createGroupOrdersStore, renderGroupOrdersOnRoute } from "../testUtils/groupOrdersTestStore";
import { groupOrderPrint } from "../testUtils/groupOrderPrintTestData";
import GroupOrderPrint from "./GroupOrderPrint";

const printUrl = `${testBaseUrl}/grouporders/21/print`;

function serve(reply: FetchReply = { status: 200, body: groupOrderPrint(7) }) {
    return mockFetch(() => reply);
}

function renderPrint(menu: MenuState = "withRight") {
    renderGroupOrdersOnRoute(<GroupOrderPrint />, createGroupOrdersStore(menu), "/print/:orderId", "/print/21");
}

// lets started requests reach the mocked fetch
async function flush() {
    for (let i = 0; i < 5; i++) await act(async () => {});
}

describe("GroupOrderPrint", () => {
    it("tells a user without the menu right that the page is not available", async () => {
        const calls = serve();

        renderPrint("withoutRight");
        await flush();

        expect(screen.getByText("ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("waits for the menu before loading the order", async () => {
        const calls = serve();

        renderPrint("loading");
        await flush();

        expect(calls).toHaveLength(0);
        expect(screen.queryByTestId("groupOrderSheet")).not.toBeInTheDocument();
    });

    it("loads the order's print data and shows its sheet", async () => {
        const calls = serve();

        renderPrint();

        expect(await screen.findByTestId("groupOrderSheet")).toBeInTheDocument();
        expect(screen.getByText("2026 წლის 1 დეკემბრიდან დაიხუროს ჯგუფი 1205.")).toBeInTheDocument();
        expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([`GET ${printUrl}`]);
    });

    // the browser's print; the button itself is not printed (no-print)
    it("prints the page", async () => {
        serve();
        const print = vi.spyOn(window, "print").mockImplementation(() => {});

        renderPrint();
        const button = await screen.findByRole("button", { name: "ბეჭდვა" });
        expect(print).not.toHaveBeenCalled();
        fireEvent.click(button);

        expect(print).toHaveBeenCalledOnce();
        expect(button.parentElement).toHaveClass("no-print");
        expect(button.closest(".group-order-print")).not.toBeNull();
        print.mockRestore();
    });

    // D215: for example a paused order typed into the address
    it("shows the server's refusal", async () => {
        serve({
            status: 409,
            body: {
                title: "PausedOrderIsNotPrinted",
                detail: "დაპაუზებული ბრძანება არ იბეჭდება",
                status: 409,
            },
        });

        renderPrint();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
        expect(screen.getByText(/დაპაუზებული ბრძანება არ იბეჭდება/)).toBeInTheDocument();
        expect(screen.queryByTestId("groupOrderSheet")).not.toBeInTheDocument();
    });
});
