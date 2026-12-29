//BankTransactionEdit.test.tsx

import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockFetch, testBaseUrl, type FetchCall, type FetchReply } from "../testUtils/testStore";
import type { MenuState } from "../testUtils/studentContractsTestStore";
import {
    academicYears,
    bankTransactionData,
    createBankTransactionsStore,
    renderBankTransactionsOnRoute,
    requestedYear,
    yearContracts,
} from "../testUtils/bankTransactionsTestStore";
import type { IBankTransaction } from "../redux/types/bankTransactionsTypes";
import BankTransactionEdit from "./BankTransactionEdit";

const base = `${testBaseUrl}/banktransactions`;

type ChangeReply = (call: FetchCall) => FetchReply | Promise<FetchReply>;

function serve(transaction: IBankTransaction = bankTransactionData(), change: ChangeReply = () => ({ status: 200 })) {
    return mockFetch((call) => {
        if (call.method !== "GET") return change(call);
        if (call.url.endsWith("/academicyears")) return { status: 200, body: academicYears };
        if (call.url.includes("/studentcontracts"))
            return { status: 200, body: yearContracts[requestedYear(call.url)] ?? [] };
        return { status: 200, body: transaction };
    });
}

function renderEditor(menu: MenuState = "withRight", url = "/bankTransactionEdit/7") {
    const store = createBankTransactionsStore(menu);
    renderBankTransactionsOnRoute(<BankTransactionEdit />, store, "/bankTransactionEdit/:bankTransactionId", url);
    return store;
}

const changes = (calls: FetchCall[]) => calls.filter((c) => c.method !== "GET");
const amountField = (index: number) => screen.getByLabelText("თანხა", { selector: `#shareAmount${index}` });
const contractField = (index: number) => screen.getByLabelText(`მოსწავლე ${index + 1}`) as HTMLInputElement;

async function chooseContract(index: number, name: string) {
    fireEvent.focus(contractField(index));
    fireEvent.mouseDown(await screen.findByText(name));
}

describe("BankTransactionEdit", () => {
    it("shows the transaction and its allocation", async () => {
        const calls = serve();
        renderEditor();

        expect(await screen.findByText("ბანკის ჩარიცხვის განაწილება")).toBeInTheDocument();
        expect(screen.getByTestId("transactionAmount")).toHaveTextContent("100.00 GEL");
        expect(screen.getByText("Delta Dan")).toBeInTheDocument();
        expect(screen.getByText("TBC Bank")).toBeInTheDocument();
        expect(screen.getByText("01001000100")).toBeInTheDocument();
        expect(screen.getByText("GE00TB0000000000000100")).toBeInTheDocument();
        expect(screen.getByText("tuition")).toBeInTheDocument();
        expect(screen.getByText("მოსწავლის სახელი")).toBeInTheDocument();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));
        expect(amountField(0)).toHaveValue(60);
        expect(screen.getByTestId("sharesTotal")).toHaveTextContent("განაწილებული: 60.00 · ნაშთი: 40.00");
        expect(screen.getByLabelText("არ არის მოსწავლის გადახდა")).toBeDisabled();
        expect(calls.find((c) => c.url === `${base}/7`)).toBeDefined();
    });

    it("tells a manual change", async () => {
        serve(bankTransactionData({ allocatedManually: true }));
        renderEditor();

        expect(await screen.findByText(/შეცვლილია ხელით/)).toBeInTheDocument();
    });

    // a new share starts in the current year with the remainder; the shares are saved together
    it("adds a share with the remainder and saves the allocation", async () => {
        const calls = serve();
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.click(screen.getByRole("button", { name: "მოსწავლის დამატება" }));
        expect(screen.getByLabelText("მოსწავლე 2: სასწავლო წელი")).toHaveValue("11");
        expect(amountField(1)).toHaveValue(40);
        await chooseContract(1, "Beta Bob 6.002");
        fireEvent.change(amountField(0), { target: { value: "59.5" } });
        fireEvent.change(amountField(1), { target: { value: "40.5" } });
        expect(screen.getByTestId("sharesTotal")).toHaveTextContent("განაწილებული: 100.00 · ნაშთი: 0.00");
        fireEvent.click(screen.getByRole("button", { name: "შენახვა" }));

        expect(await screen.findByTestId("savedMessage")).toHaveTextContent("განაწილება შენახულია");
        expect(changes(calls).map((c) => [c.method, c.url, c.body])).toEqual([
            [
                "PUT",
                `${base}/7/allocation`,
                {
                    shares: [
                        { studentContractId: 10, amount: 59.5 },
                        { studentContractId: 11, amount: 40.5 },
                    ],
                },
            ],
        ]);
        // the saved transaction is loaded again
        await waitFor(() => expect(calls.filter((c) => c.url === `${base}/7`)).toHaveLength(2));
    });

    it("adds an empty amount when nothing is left", async () => {
        serve(bankTransactionData({ amount: 60 }));
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.click(screen.getByRole("button", { name: "მოსწავლის დამატება" }));

        expect(amountField(1)).toHaveValue(null);
    });

    it("chooses a contract of another year", async () => {
        serve();
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.change(screen.getByLabelText("მოსწავლე 1: სასწავლო წელი"), { target: { value: "10" } });
        expect(contractField(0)).toHaveValue("");
        await chooseContract(0, "Gamma Gia 6.001");

        expect(contractField(0)).toHaveValue("Gamma Gia 6.001");
    });

    it("does not save shares above the amount", async () => {
        const calls = serve();
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.change(amountField(0), { target: { value: "100.01" } });

        expect(screen.getByTestId("sharesError")).toHaveTextContent(
            "განაწილებული ჯამი ჩარიცხულ თანხაზე მეტი ვერ იქნება"
        );
        expect(screen.getByRole("button", { name: "შენახვა" })).toBeDisabled();
        fireEvent.submit(screen.getByRole("button", { name: "შენახვა" }).closest("form")!);
        expect(changes(calls)).toHaveLength(0);
    });

    // removing every share removes the allocation
    it("removes a share and saves an empty allocation", async () => {
        const calls = serve();
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.click(screen.getByTitle("წილის წაშლა"));
        expect(screen.getByTestId("sharesTotal")).toHaveTextContent("განაწილებული: 0.00 · ნაშთი: 100.00");
        fireEvent.click(screen.getByRole("button", { name: "შენახვა" }));

        await waitFor(() => expect(changes(calls).map((c) => c.body)).toEqual([{ shares: [] }]));
    });

    it("shows a refused save", async () => {
        serve(bankTransactionData(), () => ({
            status: 409,
            body: { title: "AllocationExceedsAmount", detail: "too much", status: 409 },
        }));
        renderEditor();
        await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));

        fireEvent.click(screen.getByRole("button", { name: "შენახვა" }));

        expect(await screen.findByText(/too much|AllocationExceedsAmount/)).toBeInTheDocument();
        expect(screen.queryByTestId("savedMessage")).not.toBeInTheDocument();
    });

    it("keeps a checked allocation read only", async () => {
        serve(
            bankTransactionData({
                allocations: [{ ...bankTransactionData().allocations[0], checked: true }],
            })
        );
        renderEditor();

        expect(await screen.findByText(/განაწილება აღარ იცვლება/)).toBeInTheDocument();
        expect(amountField(0)).toBeDisabled();
        expect(screen.queryByRole("button", { name: "შენახვა" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "მოსწავლის დამატება" })).not.toBeInTheDocument();
    });

    it("marks an unallocated transaction as not a student's payment", async () => {
        const calls = serve(bankTransactionData({ allocations: [] }));
        renderEditor();

        const ignored = await screen.findByLabelText("არ არის მოსწავლის გადახდა");
        expect(ignored).toBeEnabled();
        fireEvent.click(ignored);

        await waitFor(() =>
            expect(changes(calls).map((c) => [c.method, c.url, c.body])).toEqual([
                ["PUT", `${base}/7/ignored`, { ignored: true }],
            ])
        );
    });

    it("hides the allocation of an ignored transaction and can clear the mark", async () => {
        const calls = serve(bankTransactionData({ allocations: [], ignored: true }));
        renderEditor();

        const ignored = await screen.findByLabelText("არ არის მოსწავლის გადახდა");
        expect(ignored).toBeChecked();
        expect(screen.queryByTestId("sharesTotal")).not.toBeInTheDocument();
        fireEvent.click(ignored);

        await waitFor(() => expect(changes(calls).map((c) => c.body)).toEqual([{ ignored: false }]));
    });

    describe("editing the shares", () => {
        const saveButton = () => screen.getByRole("button", { name: "შენახვა" });
        const addButton = () => screen.getByRole("button", { name: "მოსწავლის დამატება" });
        const beta = {
            paymentId: 31,
            studentContractId: 11,
            studentContractName: "Beta Bob 6.002",
            academicYearId: 11,
            amount: 30,
            checked: false,
        };
        const twoShares = () =>
            bankTransactionData({ allocations: [...bankTransactionData().allocations, beta] });

        async function renderLoaded(transaction = bankTransactionData()) {
            const calls = serve(transaction);
            renderEditor();
            await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));
            return calls;
        }

        // the server's allocation replaces the typed one after the save
        it("shows the allocation the server returns after the save", async () => {
            let transaction = bankTransactionData();
            mockFetch((call) => {
                if (call.method === "PUT") {
                    transaction = twoShares();
                    return { status: 200 };
                }
                if (call.url.endsWith("/academicyears")) return { status: 200, body: academicYears };
                if (call.url.includes("/studentcontracts"))
                    return { status: 200, body: yearContracts[requestedYear(call.url)] ?? [] };
                return { status: 200, body: transaction };
            });
            renderEditor();
            await waitFor(() => expect(amountField(0)).toHaveValue(60));

            fireEvent.change(amountField(0), { target: { value: "50" } });
            fireEvent.click(saveButton());

            await waitFor(() => expect(amountField(0)).toHaveValue(60));
            expect(contractField(1)).toHaveValue("Beta Bob 6.002");
            expect(amountField(1)).toHaveValue(30);
        });

        it.each<[string, () => void]>([
            ["changing a share", () => fireEvent.change(amountField(0), { target: { value: "50" } })],
            ["adding a share", () => fireEvent.click(addButton())],
            ["removing a share", () => fireEvent.click(screen.getByTitle("წილის წაშლა"))],
        ])("hides the saved message after %s", async (_, change) => {
            await renderLoaded();
            fireEvent.click(saveButton());
            await screen.findByTestId("savedMessage");

            change();

            expect(screen.queryByTestId("savedMessage")).not.toBeInTheDocument();
        });

        it("changes only its own share when several are added", async () => {
            await renderLoaded();
            fireEvent.click(addButton());
            fireEvent.click(addButton());

            fireEvent.change(amountField(2), { target: { value: "7" } });

            expect([0, 1, 2].map((i) => (amountField(i) as HTMLInputElement).value)).toEqual(["60", "40", "7"]);
        });

        it("removes only the chosen share", async () => {
            await renderLoaded(twoShares());

            fireEvent.click(screen.getAllByTitle("წილის წაშლა")[0]);

            expect(contractField(0)).toHaveValue("Beta Bob 6.002");
            expect(amountField(0)).toHaveValue(30);
            expect(screen.getAllByTitle("წილის წაშლა")).toHaveLength(1);
        });

        it("asks for the student of an added share", async () => {
            await renderLoaded();
            expect(screen.queryByTestId("sharesError")).not.toBeInTheDocument();

            fireEvent.click(addButton());

            expect(screen.getByTestId("sharesError")).toHaveTextContent("ყველა სტრიქონში აირჩიეთ მოსწავლის კონტრაქტი");
        });

        it("adds a share without a year when there are no academic years", async () => {
            mockFetch((call) =>
                call.url.endsWith("/academicyears")
                    ? { status: 200, body: { academicYears: [], currentAcademicYearId: null } }
                    : { status: 200, body: call.url.includes("/studentcontracts") ? [] : bankTransactionData() }
            );
            renderEditor();
            await screen.findByTestId("sharesTotal");

            fireEvent.click(addButton());

            expect(contractField(1)).toHaveValue("");
            expect(amountField(1)).toHaveValue(40);
        });

        // the submit is stopped by the page itself, so the browser does not reload it
        it("sends only the valid submit", async () => {
            const calls = await renderLoaded();
            const form = saveButton().closest("form")!;

            fireEvent.change(amountField(0), { target: { value: "100.01" } });
            expect(fireEvent.submit(form)).toBe(false);
            fireEvent.change(amountField(0), { target: { value: "99" } });
            fireEvent.submit(form);

            await screen.findByTestId("savedMessage");
            expect(changes(calls).map((c) => c.body)).toEqual([{ shares: [{ studentContractId: 10, amount: 99 }] }]);
        });

        it("waits for the save", async () => {
            let finish: (reply: FetchReply) => void = () => undefined;
            serve(bankTransactionData(), () => new Promise<FetchReply>((resolve) => (finish = resolve)));
            renderEditor();
            await waitFor(() => expect(contractField(0)).toHaveValue("Alpha Ann 6.001"));
            expect(saveButton().querySelector(".spinner-border")).toBeNull();

            fireEvent.click(saveButton());

            await waitFor(() => expect(saveButton()).toBeDisabled());
            expect(saveButton().querySelector(".spinner-border")).not.toBeNull();
            finish({ status: 200 });
            await waitFor(() => expect(saveButton()).toBeEnabled());
            expect(saveButton().querySelector(".spinner-border")).toBeNull();
        });

        it("shows no error of a locked allocation", async () => {
            const { allocations } = bankTransactionData();
            await renderLoaded(bankTransactionData({ amount: 50, allocations: [{ ...allocations[0], checked: true }] }));

            expect(screen.queryByTestId("sharesError")).not.toBeInTheDocument();
        });

        it("tells why an allocated receipt can't be ignored", async () => {
            await renderLoaded();

            expect(screen.getByText("არ არის მოსწავლის გადახდა")).toHaveAttribute(
                "title",
                "განაწილებული ჩარიცხვის მოსანიშნად ჯერ განაწილება წაშალეთ"
            );
        });

        it("gives no reason when the receipt can be ignored", async () => {
            serve(bankTransactionData({ allocations: [] }));
            renderEditor();

            expect(await screen.findByText("არ არის მოსწავლის გადახდა")).toHaveProperty("title", "");
        });
    });

    describe("the checked flag of the payments", () => {
        const flag = (index: number) => document.getElementById(`shareChecked${index}`) as HTMLInputElement | null;
        const allocation = (index: number, checked: boolean) => ({
            paymentId: 30 + index,
            studentContractId: 10 + index,
            studentContractName: ["Alpha Ann 6.001", "Beta Bob 6.002"][index],
            academicYearId: 11,
            amount: 40,
            checked,
        });

        // the server keeps the flags: the transaction loaded after a PUT has the new value
        function serveChecked(flags: boolean[], refuse = false) {
            const state = [...flags];
            return mockFetch((call) => {
                if (call.method === "PUT" && call.url.includes("/payments/")) {
                    if (refuse)
                        return { status: 404, body: { title: "PaymentNotFound", detail: "no payment", status: 404 } };
                    const paymentId = Number(/payments\/(\d+)\/checked$/.exec(call.url)![1]);
                    state[paymentId - 30] = (call.body as { checked: boolean }).checked;
                    return { status: 200 };
                }
                if (call.url.endsWith("/academicyears")) return { status: 200, body: academicYears };
                if (call.url.includes("/studentcontracts"))
                    return { status: 200, body: yearContracts[requestedYear(call.url)] ?? [] };
                return {
                    status: 200,
                    body: bankTransactionData({ allocations: state.map((c, i) => allocation(i, c)) }),
                };
            });
        }

        function renderChecker(claims = ["CheckPayments"], menuKeys = ["bankTransactions", "payments"]) {
            renderBankTransactionsOnRoute(
                <BankTransactionEdit />,
                createBankTransactionsStore("withRight", claims, menuKeys),
                "/bankTransactionEdit/:bankTransactionId",
                "/bankTransactionEdit/7"
            );
        }

        it("clears the flag and unlocks the allocation", async () => {
            const calls = serveChecked([true]);
            renderChecker();

            expect(await screen.findByText(/გასასწორებლად ყველა წილს მოხსენით/)).toBeInTheDocument();
            expect(flag(0)).toBeChecked();
            expect(amountField(0)).toBeDisabled();
            fireEvent.click(flag(0)!);

            await waitFor(() => expect(amountField(0)).toBeEnabled());
            expect(flag(0)).not.toBeChecked();
            expect(screen.getByRole("button", { name: "შენახვა" })).toBeEnabled();
            expect(changes(calls).map((c) => [c.method, c.url, c.body])).toEqual([
                ["PUT", `${testBaseUrl}/payments/30/checked`, { checked: false }],
            ]);
        });

        it("sets the flag and locks the allocation", async () => {
            const calls = serveChecked([false]);
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeInTheDocument());

            fireEvent.click(flag(0)!);

            await waitFor(() => expect(amountField(0)).toBeDisabled());
            expect(flag(0)).toBeChecked();
            expect(changes(calls).map((c) => c.body)).toEqual([{ checked: true }]);
        });

        it("stays locked until every payment is cleared", async () => {
            const calls = serveChecked([true, true]);
            renderChecker();
            await waitFor(() => expect(flag(1)).toBeChecked());

            fireEvent.click(flag(1)!);
            await waitFor(() => expect(flag(1)).not.toBeChecked());
            expect(flag(0)).toBeChecked();
            expect(amountField(1)).toBeDisabled();

            await waitFor(() => expect(flag(0)).toBeEnabled());
            fireEvent.click(flag(0)!);
            await waitFor(() => expect(amountField(1)).toBeEnabled());
            expect(changes(calls).map((c) => c.url)).toEqual([
                `${testBaseUrl}/payments/31/checked`,
                `${testBaseUrl}/payments/30/checked`,
            ]);
        });

        // changing the flag loads the transaction again, which would drop the unsaved shares
        it("is disabled while the shares are not saved", async () => {
            serveChecked([false]);
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeEnabled());

            fireEvent.change(amountField(0), { target: { value: "41" } });
            expect(flag(0)).toBeDisabled();
            fireEvent.change(amountField(0), { target: { value: "40" } });
            expect(flag(0)).toBeEnabled();

            fireEvent.click(screen.getByRole("button", { name: "მოსწავლის დამატება" }));
            expect(flag(0)).toBeDisabled();
            expect(flag(1)).toBeNull();
        });

        it("shows a refused change and stays locked", async () => {
            serveChecked([true], true);
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeInTheDocument());

            fireEvent.click(flag(0)!);

            expect(await screen.findByText(/no payment/)).toBeInTheDocument();
            expect(flag(0)).toBeChecked();
            expect(amountField(0)).toBeDisabled();
        });

        it("drops the old error when the change succeeds", async () => {
            let refuse = true;
            const { allocations } = bankTransactionData();
            serve(bankTransactionData({ allocations: [{ ...allocations[0], checked: true }] }), () =>
                refuse
                    ? { status: 404, body: { title: "PaymentNotFound", detail: "no payment", status: 404 } }
                    : { status: 200 }
            );
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeInTheDocument());
            fireEvent.click(flag(0)!);
            await screen.findByText(/no payment/);
            await waitFor(() => expect(flag(0)).toBeEnabled());

            refuse = false;
            fireEvent.click(flag(0)!);

            await waitFor(() => expect(screen.queryByText(/no payment/)).not.toBeInTheDocument());
        });

        it("waits for the change of the flag", async () => {
            let finish: (reply: FetchReply) => void = () => undefined;
            serve(bankTransactionData(), () => new Promise<FetchReply>((resolve) => (finish = resolve)));
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeEnabled());

            fireEvent.click(flag(0)!);

            await waitFor(() => expect(flag(0)).toBeDisabled());
            expect(screen.getByRole("button", { name: "შენახვა" })).toBeDisabled();
            finish({ status: 200 });
            await waitFor(() => expect(flag(0)).toBeEnabled());
        });

        it("is disabled while the allocation is being saved", async () => {
            let finish: (reply: FetchReply) => void = () => undefined;
            serve(bankTransactionData(), () => new Promise<FetchReply>((resolve) => (finish = resolve)));
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeEnabled());

            fireEvent.click(screen.getByRole("button", { name: "შენახვა" }));

            await waitFor(() => expect(flag(0)).toBeDisabled());
            finish({ status: 200 });
            await waitFor(() => expect(flag(0)).toBeEnabled());
        });

        it("hides the saved message and tells why it is disabled", async () => {
            serveChecked([false]);
            renderChecker();
            await waitFor(() => expect(flag(0)).toBeEnabled());
            expect(screen.getByText("შემოწმებულია")).toHaveProperty("title", "");
            fireEvent.click(screen.getByRole("button", { name: "შენახვა" }));
            await screen.findByTestId("savedMessage");
            await waitFor(() => expect(flag(0)).toBeEnabled());

            fireEvent.click(flag(0)!);
            await waitFor(() => expect(screen.queryByTestId("savedMessage")).not.toBeInTheDocument());

            await waitFor(() => expect(flag(0)).toBeChecked());
            fireEvent.click(flag(0)!);
            await waitFor(() => expect(amountField(0)).toBeEnabled());
            fireEvent.change(amountField(0), { target: { value: "41" } });
            expect(screen.getByText("შემოწმებულია")).toHaveAttribute("title", "ჯერ განაწილება შეინახეთ");
        });

        // the endpoint checks both rights
        it.each([
            ["the check right", [], ["bankTransactions", "payments"]],
            ["the payments menu", ["CheckPayments"], ["bankTransactions"]],
        ])("is hidden without %s", async (_, claims, menuKeys) => {
            serveChecked([true]);
            renderChecker(claims, menuKeys);

            expect(await screen.findByText(/განაწილება აღარ იცვლება/)).toBeInTheDocument();
            expect(flag(0)).toBeNull();
        });
    });

    it("goes back to the list", async () => {
        serve();
        renderEditor();

        fireEvent.click(await screen.findByText("ჩარიცხვების სია"));

        expect(screen.getByTestId("location")).toHaveTextContent("/bankTransactions");
    });

    it("shows a failed load", async () => {
        mockFetch(() => ({ status: 404, body: { title: "BankTransactionNotFound", detail: "none", status: 404 } }));
        renderEditor();

        expect(await screen.findByText("ჩატვირთვის პრობლემა")).toBeInTheDocument();
    });

    it.each<[MenuState, string]>([
        ["withoutRight", "ბანკის ჩარიცხვების ნახვის უფლება არ გაქვთ"],
        ["loading", "მიმდინარეობს ჩატვირთვა"],
    ])("with the menu %s asks nothing", async (menu, text) => {
        const calls = serve();
        renderEditor(menu);

        expect(await screen.findByText(new RegExp(text))).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });

    it("asks nothing for an id that is not a number", async () => {
        const calls = serve();
        renderEditor("withRight", "/bankTransactionEdit/x");

        await waitFor(() => expect(calls.some((c) => c.url.endsWith("/academicyears"))).toBe(true));
        expect(calls.filter((c) => c.url.startsWith(`${base}/`))).toHaveLength(0);
        expect(screen.getByText(/მიმდინარეობს ჩატვირთვა/)).toBeInTheDocument();
    });
});
