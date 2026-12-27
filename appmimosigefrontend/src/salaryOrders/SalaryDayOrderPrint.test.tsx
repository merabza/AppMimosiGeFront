//SalaryDayOrderPrint.test.tsx

import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageTitleContext } from "../appcarcass/common/pageTitle";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import {
    createSalaryOrdersStore,
    renderSalaryOrdersOnRoute,
    salaryDayOrderPrintData,
} from "../testUtils/salaryOrdersTestStore";
import SalaryDayOrderPrint from "./SalaryDayOrderPrint";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(reply: FetchReply = { status: 200, body: salaryDayOrderPrintData() }) {
    return mockFetch(() => reply);
}

function renderPrint(menu: MenuState = "withRight", setPageTitle: (pageName: string | null) => void = () => undefined) {
    const store = createSalaryOrdersStore(menu);
    renderSalaryOrdersOnRoute(
        <PageTitleContext.Provider value={setPageTitle}>
            <SalaryDayOrderPrint />
        </PageTitleContext.Provider>,
        store,
        "/salaryDayOrderPrint/:orderId",
        "/salaryDayOrderPrint/7"
    );
}

describe("SalaryDayOrderPrint", () => {
    it("prints the order", async () => {
        const calls = serve();
        const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
        renderPrint();

        const sheet = within(await screen.findByTestId("salaryDayOrderSheet"));
        expect(sheet.getByText("ორგანიზაცია")).toBeInTheDocument();
        expect(sheet.getByText("ბრძანება № 26.7")).toBeInTheDocument();
        expect(sheet.getByText("2026 წლის 20 ნოემბერი")).toBeInTheDocument();
        expect(sheet.getByText("ხელფასის დარიცხვის რიცხვის შესახებ")).toBeInTheDocument();
        expect(sheet.getAllByRole("row").map((row) => row.textContent)).toEqual([
            "დარიცხვის რიცხვი:5",
            "რომელი თვის ხელფასი:წინა თვე",
            "ოფიციალურად არასამუშაო დღეები:შაბათი, კვირა",
            "ჩვენი არასამუშაო დღეები:არ არის",
        ]);
        expect(
            sheet.getByText(
                "თუ დარიცხვის დღე ოფიციალურად არასამუშაოა, ხელფასი მის წინა უახლოეს ოფიციალურ სამუშაო დღეს გადაირიცხოს."
            )
        ).toBeInTheDocument();
        expect(sheet.getByText("დირექტორი ____________ Omega Ola")).toBeInTheDocument();
        expect(calls.map((c) => c.url)).toEqual([`${testBaseUrl}/salarydayorders/7/print`]);

        fireEvent.click(screen.getByRole("button", { name: /ბეჭდვა/ }));
        expect(print).toHaveBeenCalledOnce();
    });

    // the tab title becomes the file name when the order is saved as PDF
    it("names the tab after the order once it is loaded", async () => {
        serve();
        const setPageTitle = vi.fn();
        renderPrint("withRight", setPageTitle);

        await screen.findByTestId("salaryDayOrderSheet");

        const names = setPageTitle.mock.calls.map(([name]) => name).filter((name) => name !== null);
        expect(names).toEqual(["ბრძანების ბეჭდვა", "ბრძანება № 26.7"]);
    });

    it("leaves out an empty organization", async () => {
        serve({ status: 200, body: salaryDayOrderPrintData({ organizationName: "" }) });
        renderPrint();

        const sheet = await screen.findByTestId("salaryDayOrderSheet");

        expect(sheet.querySelector(".group-order-head")!.children).toHaveLength(1);
    });

    it("waits while the order loads", async () => {
        mockFetch(() => new Promise<FetchReply>(() => undefined));
        renderPrint();

        expect(await screen.findByText("მიმდინარეობს ჩატვირთვა...")).toBeInTheDocument();
        expect(screen.queryByTestId("salaryDayOrderSheet")).not.toBeInTheDocument();
    });

    it("does not load without the right", async () => {
        const calls = serve();
        renderPrint("withoutRight");

        expect(await screen.findByText("ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        serve({ status: 404, body: { title: "NotFound", detail: "no order", status: 404 } });
        renderPrint();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
