//SalaryOrderPrint.test.tsx

import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import {
    createSalaryOrdersStore,
    renderSalaryOrdersOnRoute,
    salaryOrderPrintData,
} from "../testUtils/salaryOrdersTestStore";
import SalaryOrderPrint from "./SalaryOrderPrint";
import SalaryOrderPrintSheet from "./SalaryOrderPrintSheet";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(reply: FetchReply = { status: 200, body: salaryOrderPrintData() }) {
    return mockFetch(() => reply);
}

function renderPrint(menu: MenuState = "withRight") {
    const store = createSalaryOrdersStore(menu);
    renderSalaryOrdersOnRoute(<SalaryOrderPrint />, store, "/salaryOrderPrint/:orderId", "/salaryOrderPrint/12");
    return store;
}

describe("SalaryOrderPrintSheet", () => {
    it("prints the head, title, text, fields and signature of an assignment", () => {
        render(<SalaryOrderPrintSheet print={salaryOrderPrintData()} />);

        const sheet = screen.getByTestId("salaryOrderSheet");
        expect(within(sheet).getByText("ორგანიზაცია")).toBeInTheDocument();
        expect(within(sheet).getByText("ბრძანება № 26.12")).toBeInTheDocument();
        expect(within(sheet).getByText("2026 წლის 10 დეკემბერი")).toBeInTheDocument();
        expect(within(sheet).getByText("ხელფასის დანიშვნის შესახებ")).toBeInTheDocument();
        expect(within(sheet).getByText("2026 წლის 1 დეკემბრიდან დაენიშნოს ყოველთვიური ხელფასი:")).toBeInTheDocument();
        const rows = within(sheet).getAllByRole("row").map((row) => row.textContent);
        expect(rows).toEqual([
            "თანამშრომელი:Ann Alpha (კონტრაქტი № T3.01)",
            "ხელფასის სახე:დირექტორის ხელფასი",
            "დარიცხული:1250.00 ლარი",
            "თანხა:1000.00 ლარი",
            "საპენსიო 2%:25.00 ლარი",
            "საშემოსავლო:245.00 ლარი",
            "ხელზე ასაღები:980.00 ლარი",
            "სამუშაო დღეები:ორშაბათი, ოთხშაბათი, შაბათი",
        ]);
        expect(within(sheet).getByText("დირექტორი ____________ Omega Ola")).toBeInTheDocument();
    });

    it("prints a removal with its assignment", () => {
        render(
            <SalaryOrderPrintSheet
                print={salaryOrderPrintData({ orderType: 2, orderDate: "2027-01-01T00:00:00", assignmentNumber: "26.7" })}
            />
        );

        expect(screen.getByText("ხელფასის მოხსნის შესახებ")).toBeInTheDocument();
        expect(
            screen.getByText("2027 წლის 1 იანვრიდან მოეხსნას ბრძანებით № 26.7 დანიშნული ყოველთვიური ხელფასი:")
        ).toBeInTheDocument();
    });

    it("leaves out the working days an order does not have", () => {
        render(<SalaryOrderPrintSheet print={salaryOrderPrintData({ workingWeekDayIds: [] })} />);

        expect(screen.getAllByRole("row")).toHaveLength(7);
        expect(screen.queryByText("სამუშაო დღეები:")).not.toBeInTheDocument();
    });

    it("leaves out an empty organization", () => {
        render(<SalaryOrderPrintSheet print={salaryOrderPrintData({ organizationName: "" })} />);

        const head = screen.getByText("ბრძანება № 26.12").parentElement!;
        expect(head.children).toHaveLength(1);
    });
});

describe("SalaryOrderPrint", () => {
    it("loads the order's print data", async () => {
        const calls = serve();
        renderPrint();

        expect(await screen.findByTestId("salaryOrderSheet")).toBeInTheDocument();
        expect(calls.map((c) => c.url)).toEqual([`${testBaseUrl}/salaryorders/12/print`]);
    });

    it("opens the browser's print dialog", async () => {
        serve();
        const print = vi.spyOn(window, "print").mockImplementation(() => {});
        renderPrint();

        fireEvent.click(await screen.findByRole("button", { name: /ბეჭდვა/ }));

        expect(print).toHaveBeenCalledOnce();
    });

    it("does not load without the right", async () => {
        const calls = serve();
        renderPrint("withoutRight");

        expect(await screen.findByText("ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        serve({ status: 404, body: { title: "Not found", detail: "ხელფასის ბრძანება ვერ მოიძებნა", status: 404 } });
        renderPrint();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
