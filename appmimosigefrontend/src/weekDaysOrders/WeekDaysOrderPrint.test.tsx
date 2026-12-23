//WeekDaysOrderPrint.test.tsx

import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageTitleContext } from "../appcarcass/common/pageTitle";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import {
    createWeekDaysOrdersStore,
    orderDays,
    renderWeekDaysOrdersOnRoute,
    weekDaysOrderPrintData,
} from "../testUtils/weekDaysOrdersTestStore";
import WeekDaysOrderPrint from "./WeekDaysOrderPrint";
import WeekDaysOrderPrintSheet from "./WeekDaysOrderPrintSheet";

afterEach(() => {
    vi.restoreAllMocks();
});

function serve(reply: FetchReply = { status: 200, body: weekDaysOrderPrintData() }) {
    return mockFetch(() => reply);
}

function renderPrint(menu: MenuState = "withRight") {
    renderWeekDaysOrdersOnRoute(
        <WeekDaysOrderPrint />,
        createWeekDaysOrdersStore(menu),
        "/weekDaysOrderPrint/:orderId",
        "/weekDaysOrderPrint/12"
    );
}

describe("WeekDaysOrderPrintSheet", () => {
    it("prints the head, title, text, days and signature", () => {
        render(<WeekDaysOrderPrintSheet print={weekDaysOrderPrintData()} />);

        const sheet = screen.getByTestId("weekDaysOrderSheet");
        expect(within(sheet).getByText("ორგანიზაცია")).toBeInTheDocument();
        expect(within(sheet).getByText("ბრძანება № 26.12")).toBeInTheDocument();
        expect(within(sheet).getByText("2026 წლის 10 დეკემბერი")).toBeInTheDocument();
        expect(within(sheet).getByText("კვირის დასვენების დღეების შესახებ")).toBeInTheDocument();
        expect(
            within(sheet).getByText("2027 წლის 1 იანვრიდან განისაზღვროს კვირის დასვენების დღეები:")
        ).toBeInTheDocument();
        expect(within(sheet).getAllByRole("row").map((row) => row.textContent)).toEqual([
            "ოფიციალური დასვენების დღეები:კვირა",
            "ცენტრის დასვენების დღეები:შაბათი, კვირა",
            "ცენტრის სამუშაო დღეები:ორშაბათი, სამშაბათი, ოთხშაბათი, ხუთშაბათი, პარასკევი",
        ]);
        expect(within(sheet).getByText("დირექტორი ____________ Omega Ola")).toBeInTheDocument();
    });

    it("leaves out an empty organization, title and name", () => {
        render(
            <WeekDaysOrderPrintSheet
                print={weekDaysOrderPrintData({ organizationName: "", signerTitle: "", signerName: "" })}
            />
        );

        expect(screen.getByText("ბრძანება № 26.12").parentElement?.children).toHaveLength(1);
        expect(screen.getByText(/____________/).textContent).toBe("____________");
    });

    it("says when there are no rest days", () => {
        const days = orderDays.map((day) => ({ ...day, isOfficial: false, isOwn: false }));
        render(<WeekDaysOrderPrintSheet print={weekDaysOrderPrintData({ days })} />);

        expect(screen.getAllByText("არ არის")).toHaveLength(2);
    });
});

describe("WeekDaysOrderPrint", () => {
    it("loads the order's print data and opens the print dialog", async () => {
        const calls = serve();
        const print = vi.spyOn(window, "print").mockImplementation(() => {});
        renderPrint();

        fireEvent.click(await screen.findByRole("button", { name: /ბეჭდვა/ }));

        expect(print).toHaveBeenCalledOnce();
        expect(calls.map((c) => c.url)).toEqual([`${testBaseUrl}/weekdaysorders/12/print`]);
    });

    //the title of the tab is the file name of a saved PDF
    it("titles the page with the number of the order", async () => {
        serve();
        const setTitle = vi.fn();
        renderWeekDaysOrdersOnRoute(
            <PageTitleContext.Provider value={setTitle}>
                <WeekDaysOrderPrint />
            </PageTitleContext.Provider>,
            createWeekDaysOrdersStore(),
            "/weekDaysOrderPrint/:orderId",
            "/weekDaysOrderPrint/12"
        );
        expect(setTitle).toHaveBeenLastCalledWith("ბრძანების ბეჭდვა");

        await screen.findByTestId("weekDaysOrderSheet");

        expect(setTitle).toHaveBeenLastCalledWith("ბრძანება № 26.12");
    });

    it("does not load without the right", async () => {
        const calls = serve();
        renderPrint("withoutRight");

        expect(await screen.findByText("კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        serve({ status: 404, body: { title: "Not found", detail: "ვერ მოიძებნა", status: 404 } });
        renderPrint();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });
});
