//GroupOrdersMode.test.tsx

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import { setNavMenu } from "../appcarcass/redux/slices/navMenuSlice";
import type {
    IGroupOrdersMode,
    IGroupOrdersSwitchViolation,
    ISwitchToGroupOrders,
} from "../redux/types/groupOrdersTypes";
import { createGroupOrdersStore, type GroupOrdersStore } from "../testUtils/groupOrdersTestStore";
import { captureDownloads } from "../testUtils/salaryTestStore";
import { mainMenu, type MenuState } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl, type FetchCall, type FetchReply } from "../testUtils/testStore";
import GroupOrdersMode from "./GroupOrdersMode";

const modeUrl = `${testBaseUrl}/grouporders/mode`;
const fileName = "GroupOrders_20261127090000.json";

const groupsMode: IGroupOrdersMode = {
    isOrdersMode: false,
    transitionDate: null,
    switchedByUserName: null,
    switchedAt: null,
};

const ordersMode: IGroupOrdersMode = {
    isOrdersMode: true,
    transitionDate: "2026-11-26T00:00:00",
    switchedByUserName: "admin",
    switchedAt: "2026-11-26T15:30:00",
};

const violation: IGroupOrdersSwitchViolation = {
    grpId: 5,
    groupCode: "1201",
    errorCode: "FourWeekHoursDoNotMatchSchedule",
    errorText: "hours do not match the schedule",
    date: "2026-11-26T00:00:00",
    row: "Student One",
};

// groups 1201 and 1202 get an initial order, 1103 does not
function switchReport(changes: Partial<ISwitchToGroupOrders> = {}): ISwitchToGroupOrders {
    return {
        dryRun: true,
        switched: false,
        transitionDate: "2026-11-26T00:00:00",
        violations: [],
        groups: [
            { grpId: 5, groupCode: "1201", initialOrderDate: "2026-09-02T00:00:00" },
            { grpId: 9, groupCode: "1103", initialOrderDate: null },
            { grpId: 6, groupCode: "1202", initialOrderDate: "2026-12-01T00:00:00" },
        ],
        ...changes,
    };
}

interface IServer {
    mode: IGroupOrdersMode | FetchReply;
    //the reply to the mode's later loads instead of the mode
    reloadMode?: () => Promise<FetchReply>;
    check?: () => FetchReply | Promise<FetchReply>;
    switch?: () => FetchReply | Promise<FetchReply>;
    return?: () => FetchReply | Promise<FetchReply>;
}

const pending = (): Promise<FetchReply> => new Promise<FetchReply>(() => {});

const failure = (status: number, title: string, detail: string): FetchReply => ({
    status,
    body: { title, detail, status },
});

// the server: a real run of a wizard changes the mode it answers afterwards
function serve(server: IServer): FetchCall[] {
    let modeLoadsCount = 0;
    return mockFetch(async (call) => {
        if (call.method === "GET" && call.url === modeUrl) {
            modeLoadsCount++;
            if (modeLoadsCount > 1 && server.reloadMode) return server.reloadMode();
            return "status" in server.mode ? server.mode : { status: 200, body: server.mode };
        }
        if (call.url === `${modeUrl}/toorders?dryRun=true`)
            return server.check?.() ?? { status: 200, body: switchReport() };
        if (call.url === `${modeUrl}/toorders?dryRun=false`) {
            const reply = await (server.switch?.() ?? {
                status: 200,
                body: switchReport({ dryRun: false, switched: true }),
            });
            if (reply.status === 200 && (reply.body as ISwitchToGroupOrders).switched)
                server.mode = ordersMode;
            return reply;
        }
        if (call.url === `${modeUrl}/togroups`) {
            const reply = await (server.return?.() ?? { status: 200, body: { fileName, ordersCount: 3 } });
            if (reply.status === 200)
                server.mode = { ...groupsMode, switchedByUserName: "admin", switchedAt: "2026-11-27T09:00:00" };
            return reply;
        }
        if (call.url === `${modeUrl}/files/${fileName}`) return { status: 200, body: { groupOrders: [] } };
        return { status: 404, body: {} };
    });
}

// "withRight": the orders and the wizards items; "withoutRight": the orders item only
function renderPage(menu: MenuState = "withRight"): GroupOrdersStore {
    const store = createGroupOrdersStore(menu);
    if (menu === "withRight") store.dispatch(setNavMenu(mainMenu("groupOrders", "groupOrdersMode")));
    render(
        <Provider store={store}>
            <MemoryRouter>
                <GroupOrdersMode />
            </MemoryRouter>
        </Provider>
    );
    return store;
}

const button = (name: RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const posts = (calls: FetchCall[]) => calls.filter((c) => c.method === "POST").map((c) => c.url);
const modeLoads = (calls: FetchCall[]) => calls.filter((c) => c.method === "GET" && c.url === modeUrl);

async function answer(name: "დიახ" | "არა") {
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name }));
}

async function check() {
    fireEvent.click(button(/შემოწმება/));
    await screen.findByText(/^შემოწმება:|^გადასვლა არ შესრულდა/);
}

const codes = (tableName: string) =>
    within(screen.getByRole("table", { name: tableName }))
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));

describe("GroupOrdersMode", () => {
    it("says so without the right and loads nothing", async () => {
        const calls = serve({ mode: groupsMode });
        const store = renderPage("withoutRight");

        expect(await screen.findByText("ბრძანებების რეჟიმის შეცვლის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(store.getState().groupOrdersApi.queries).toEqual({});
        expect(calls).toHaveLength(0);
    });

    it("waits for the menu before loading anything", async () => {
        const calls = serve({ mode: groupsMode });
        const store = renderPage("loading");

        expect(screen.getByRole("status")).toBeInTheDocument();
        expect(store.getState().groupOrdersApi.queries).toEqual({});
        expect(calls).toHaveLength(0);
    });

    it("shows a load error", async () => {
        serve({ mode: failure(500, "Boom", "server failed") });
        renderPage();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });

    // an error left by another page is not shown here
    it("clears an old mutation error when it opens", async () => {
        serve({ mode: groupsMode });
        const store = createGroupOrdersStore();
        store.dispatch(setNavMenu(mainMenu("groupOrders", "groupOrdersMode")));
        store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "old error" }]));
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <GroupOrdersMode />
                </MemoryRouter>
            </Provider>
        );

        await screen.findByText("ბრძანებებზე გადასვლა");
        expect(screen.queryByText("old error")).not.toBeInTheDocument();
    });

    describe("in the groups mode", () => {
        it("offers the check; the switch waits for it", async () => {
            const calls = serve({ mode: groupsMode });
            renderPage();

            expect(await screen.findByText("ბრძანებებზე გადასვლა")).toBeInTheDocument();
            expect(screen.getByText("ჯგუფების რედაქტირება").tagName).toBe("STRONG");
            expect(screen.getByText("ჯგუფების რედაქტირება").parentElement).toHaveTextContent(
                /^მიმდინარე რეჟიმი: ჯგუფების რედაქტირება\. ჯგუფი ჯგუფის ფორმით იცვლება\.$/
            );
            expect(screen.queryByText(/ბოლოს გადართო/)).not.toBeInTheDocument();
            expect(button(/შემოწმება/)).toBeEnabled();
            expect(button(/გადასვლა/)).toBeDisabled();
            expect(screen.queryByRole("button", { name: /დაბრუნება/ })).not.toBeInTheDocument();
            expect(calls.map((c) => [c.method, c.url])).toEqual([["GET", modeUrl]]);
        });

        // D194: the report lists the groups by their initial order and changes nothing
        it("checks without switching and shows the report", async () => {
            const calls = serve({ mode: groupsMode });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            await check();

            expect(posts(calls)).toEqual([`${modeUrl}/toorders?dryRun=true`]);
            expect(
                screen.getByText(
                    "შემოწმება: დარღვევა არ არის. გადასვლის დღე 26.11.2026. საწყის ბრძანებას მიიღებს 2 ჯგუფი, " +
                        "1 კი ვერ მიიღებს."
                )
            ).toBeInTheDocument();
            expect(codes("ჯგუფები საწყისი ბრძანებით")).toEqual([
                ["1201", "02.09.2026"],
                ["1202", "01.12.2026"],
            ]);
            expect(codes("ჯგუფები საწყისი ბრძანების გარეშე")).toEqual([["1103"]]);
            expect(screen.getByText(/გადასვლის დღიდან არცერთ დღეს არ არის მოქმედი/)).toBeInTheDocument();
            expect(screen.queryByRole("table", { name: "დარღვევები" })).not.toBeInTheDocument();
            expect(button(/გადასვლა/)).toBeEnabled();
            //a check changes nothing, so the mode is not loaded again
            expect(modeLoads(calls)).toHaveLength(1);
        });

        // a group opens in a new tab, so the report stays while it is fixed
        it("links the groups to their pages in a new tab", async () => {
            serve({ mode: groupsMode });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            await check();

            const link = screen.getByRole("link", { name: "1103" });
            expect(link).toHaveAttribute("href", "/groupEdit/9");
            expect(link).toHaveAttribute("target", "_blank");
        });

        it("lists the violations and keeps the switch off", async () => {
            serve({
                mode: groupsMode,
                check: () => ({ status: 200, body: switchReport({ violations: [violation] }) }),
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            await check();

            expect(screen.getByText(/^შემოწმება: 1 დარღვევა\. გადასვლა შეუძლებელია/)).toBeInTheDocument();
            expect(codes("დარღვევები")).toEqual([
                ["1201", "hours do not match the schedule", "26.11.2026", "Student One"],
            ]);
            expect(screen.getByRole("cell", { name: "hours do not match the schedule" })).toHaveAttribute(
                "title",
                "FourWeekHoursDoNotMatchSchedule"
            );
            expect(within(screen.getByRole("table", { name: "დარღვევები" })).getByRole("link", { name: "1201" }))
                .toHaveAttribute("href", "/groupEdit/5");
            expect(button(/გადასვლა/)).toBeDisabled();
        });

        it("lists no groups without an initial order when every group gets one", async () => {
            serve({
                mode: groupsMode,
                check: () => ({ status: 200, body: switchReport({ groups: [switchReport().groups[0]] }) }),
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            await check();

            expect(codes("ჯგუფები საწყისი ბრძანებით")).toEqual([["1201", "02.09.2026"]]);
            expect(screen.queryByText(/^ჯგუფები საწყისი ბრძანების გარეშე/)).not.toBeInTheDocument();
            expect(screen.queryByText(/არცერთ დღეს არ არის მოქმედი/)).not.toBeInTheDocument();
        });

        // a violation of the whole group has no day and no row
        it("leaves the day and the row of a whole-group violation empty", async () => {
            serve({
                mode: groupsMode,
                check: () => ({
                    status: 200,
                    body: switchReport({ violations: [{ ...violation, date: null, row: null }] }),
                }),
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            await check();

            expect(codes("დარღვევები")).toEqual([["1201", "hours do not match the schedule", "", ""]]);
        });

        it("switches after the confirmation and then shows the orders mode", async () => {
            const calls = serve({ mode: groupsMode });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            expect(within(await screen.findByRole("dialog")).getByText(/^საწყისი ბრძანება შეექმნება 2 ჯგუფს/))
                .toBeInTheDocument();
            await answer("დიახ");

            expect(
                await screen.findByText("გადასვლა შესრულდა 26.11.2026-ით: საწყისი ბრძანება შეექმნა 2 ჯგუფს.")
            ).toBeInTheDocument();
            expect(posts(calls)).toEqual([
                `${modeUrl}/toorders?dryRun=true`,
                `${modeUrl}/toorders?dryRun=false`,
            ]);
            //the mode is loaded again and the page offers the return
            expect(await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება")).toBeInTheDocument();
            expect(modeLoads(calls)).toHaveLength(2);
            expect(screen.queryByRole("button", { name: /შემოწმება/ })).not.toBeInTheDocument();
            expect(screen.queryByRole("table", { name: "ჯგუფები საწყისი ბრძანებით" })).not.toBeInTheDocument();
        });

        // the report's own summary would repeat the message while the page still shows the groups mode
        it("shows the done switch once, without the report, while the mode loads again", async () => {
            serve({ mode: groupsMode, reloadMode: pending });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            await answer("დიახ");

            expect(
                await screen.findByText("გადასვლა შესრულდა 26.11.2026-ით: საწყისი ბრძანება შეექმნა 2 ჯგუფს.")
            ).toBeInTheDocument();
            expect(screen.getByText("ბრძანებებზე გადასვლა")).toBeInTheDocument();
            expect(screen.queryByRole("table", { name: "ჯგუფები საწყისი ბრძანებით" })).not.toBeInTheDocument();
            expect(button(/გადასვლა/)).toBeDisabled();
        });

        it("does not switch when the question is answered no, and asks again", async () => {
            const calls = serve({ mode: groupsMode });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            await answer("არა");
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            fireEvent.click(button(/გადასვლა/));

            expect(await screen.findByRole("dialog")).toBeInTheDocument();
            expect(posts(calls)).toEqual([`${modeUrl}/toorders?dryRun=true`]);
        });

        // D219: a group changed after the check, so the real run finds a violation and changes nothing
        it("shows the new report when the switch finds violations", async () => {
            const calls = serve({
                mode: groupsMode,
                switch: () => ({
                    status: 200,
                    body: switchReport({ dryRun: false, violations: [violation] }),
                }),
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            await answer("დიახ");

            expect(
                await screen.findByText(/^გადასვლა არ შესრულდა: ხელახალმა შემოწმებამ 1 დარღვევა იპოვა/)
            ).toBeInTheDocument();
            expect(codes("დარღვევები")).toHaveLength(1);
            expect(button(/გადასვლა/)).toBeDisabled();
            expect(screen.getByText("ბრძანებებზე გადასვლა")).toBeInTheDocument();
            await waitFor(() => expect(modeLoads(calls)).toHaveLength(2));
            expect(screen.queryByText("ჯგუფების რედაქტირებაზე დაბრუნება")).not.toBeInTheDocument();
        });

        // D221: another run switched in the meantime
        it("shows the server's error of a switch", async () => {
            serve({
                mode: groupsMode,
                switch: () => failure(409, "ModeSwitchedConcurrently", "the mode was switched meanwhile"),
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            await answer("დიახ");

            expect(await screen.findByText("the mode was switched meanwhile")).toBeInTheDocument();
            //the check's report stays, so the switch can be asked for again
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            fireEvent.click(button(/გადასვლა/));
            expect(await screen.findByRole("dialog")).toBeInTheDocument();
        });

        it("clears the old error when it checks again", async () => {
            let checks = 0;
            serve({
                mode: groupsMode,
                check: () => {
                    checks++;
                    return checks === 1
                        ? failure(409, "CheckFailed", "the check failed")
                        : { status: 200, body: switchReport() };
                },
            });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            fireEvent.click(button(/შემოწმება/));
            expect(await screen.findByText("the check failed")).toBeInTheDocument();

            await check();

            expect(screen.queryByText("the check failed")).not.toBeInTheDocument();
        });

        it("shows the spinner only on the running button", async () => {
            serve({ mode: groupsMode, check: pending });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");

            fireEvent.click(button(/შემოწმება/));

            await waitFor(() => expect(button(/შემოწმება/).querySelector(".spinner-border")).not.toBeNull());
            expect(button(/შემოწმება/)).toBeDisabled();
            expect(button(/გადასვლა/).querySelector(".spinner-border")).toBeNull();
        });

        it("shows the spinner on the switch while it runs", async () => {
            serve({ mode: groupsMode, switch: pending });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();

            fireEvent.click(button(/გადასვლა/));
            await answer("დიახ");

            await waitFor(() => expect(button(/გადასვლა/).querySelector(".spinner-border")).not.toBeNull());
            expect(button(/გადასვლა/)).toBeDisabled();
            expect(button(/შემოწმება/)).toBeDisabled();
            expect(button(/შემოწმება/).querySelector(".spinner-border")).toBeNull();
        });
    });

    describe("in the orders mode", () => {
        it("offers the return with its warning", async () => {
            const calls = serve({ mode: ordersMode });
            renderPage();

            expect(await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება")).toBeInTheDocument();
            expect(screen.getByText("ბრძანებები 26.11.2026-დან").parentElement).toHaveTextContent(
                "მიმდინარე რეჟიმი: ბრძანებები 26.11.2026-დან. ჯგუფი მხოლოდ ბრძანებით იცვლება. ბოლოს გადართო " +
                    "admin, 26.11.2026 15:30."
            );
            expect(screen.getByText(/^დაბრუნება ყველა ბრძანებას, დაპაუზებულების ჩათვლით/)).toBeInTheDocument();
            expect(button(/დაბრუნება/)).toBeEnabled();
            expect(screen.queryByRole("button", { name: /შემოწმება/ })).not.toBeInTheDocument();
            expect(screen.queryByText("ბრძანებებზე გადასვლა")).not.toBeInTheDocument();
            expect(calls).toHaveLength(1);
        });

        it("returns after the confirmation and shows the file", async () => {
            const calls = serve({ mode: ordersMode });
            renderPage();
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");

            fireEvent.click(button(/დაბრუნება/));
            expect(
                within(await screen.findByRole("dialog")).getByText(
                    "ყველა ბრძანება წაიშლება და ჯგუფი ისევ ჯგუფის ფორმით შეიცვლება. გავაგრძელო?"
                )
            ).toBeInTheDocument();
            await answer("დიახ");

            expect(
                await screen.findByText(/ჯგუფების რედაქტირება დაბრუნდა: 3 ბრძანება ფაილში შეინახა და წაიშალა/)
            ).toBeInTheDocument();
            expect(button(new RegExp(fileName))).toBeEnabled();
            expect(posts(calls)).toEqual([`${modeUrl}/togroups`]);
            //the mode is loaded again: the file stays offered in the groups mode
            expect(await screen.findByText("ბრძანებებზე გადასვლა")).toBeInTheDocument();
            expect(modeLoads(calls)).toHaveLength(2);
            expect(screen.getByText(/ბოლოს გადართო admin, 27\.11\.2026 09:00/)).toBeInTheDocument();
            expect(button(new RegExp(fileName))).toBeInTheDocument();
        });

        it("downloads the file of the return", async () => {
            const saved = captureDownloads();
            const calls = serve({ mode: ordersMode });
            renderPage();
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");
            fireEvent.click(button(/დაბრუნება/));
            await answer("დიახ");
            await screen.findByText(/ჯგუფების რედაქტირება დაბრუნდა/);

            fireEvent.click(button(new RegExp(fileName)));

            await waitFor(() => expect(saved.map((s) => s.fileName)).toEqual([fileName]));
            const download = calls.find((c) => c.url === `${modeUrl}/files/${fileName}`);
            expect(download?.method).toBe("GET");
            expect(download?.authorization).toBe("Bearer token");
        });

        // D195: without the file nothing is deleted
        it("keeps the orders mode when the return fails", async () => {
            const calls = serve({
                mode: ordersMode,
                return: () => failure(400, "ExportFolderIsNotConfigured", "the folder is not configured"),
            });
            renderPage();
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");

            fireEvent.click(button(/დაბრუნება/));
            await answer("დიახ");

            expect(await screen.findByText("the folder is not configured")).toBeInTheDocument();
            expect(screen.queryByText(/ჯგუფების რედაქტირება დაბრუნდა/)).not.toBeInTheDocument();
            await waitFor(() => expect(modeLoads(calls)).toHaveLength(2));
            expect(screen.getByText("ჯგუფების რედაქტირებაზე დაბრუნება")).toBeInTheDocument();
            //once fixed, the return can be asked for again
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            fireEvent.click(button(/დაბრუნება/));
            expect(await screen.findByRole("dialog")).toBeInTheDocument();
        });

        it("does not return when the question is answered no, and asks again", async () => {
            const calls = serve({ mode: ordersMode });
            renderPage();
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");

            fireEvent.click(button(/დაბრუნება/));
            await answer("არა");
            await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
            fireEvent.click(button(/დაბრუნება/));

            expect(await screen.findByRole("dialog")).toBeInTheDocument();
            expect(posts(calls)).toEqual([]);
        });

        it("shows the spinner on the return while it runs", async () => {
            serve({ mode: ordersMode, return: pending });
            renderPage();
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");

            fireEvent.click(button(/დაბრუნება/));
            await answer("დიახ");

            await waitFor(() => expect(button(/დაბრუნება/).querySelector(".spinner-border")).not.toBeNull());
            expect(button(/დაბრუნება/)).toBeDisabled();
        });

        // after a switch and a return the switch's message is gone, the file stays
        it("replaces the switch's message with the return's", async () => {
            serve({ mode: groupsMode });
            renderPage();
            await screen.findByText("ბრძანებებზე გადასვლა");
            await check();
            fireEvent.click(button(/გადასვლა/));
            await answer("დიახ");
            await screen.findByText("ჯგუფების რედაქტირებაზე დაბრუნება");

            fireEvent.click(button(/დაბრუნება/));
            await answer("დიახ");

            expect(await screen.findByText(/ჯგუფების რედაქტირება დაბრუნდა/)).toBeInTheDocument();
            expect(screen.queryByText(/^გადასვლა შესრულდა/)).not.toBeInTheDocument();
            expect(await screen.findByText("ბრძანებებზე გადასვლა")).toBeInTheDocument();
            expect(button(/გადასვლა/)).toBeDisabled();
        });
    });
});
