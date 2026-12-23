//Holidays.test.tsx

import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dataTypesApi } from "../appcarcass/redux/api/dataTypesApi";
import { masterdataApi } from "../appcarcass/redux/api/masterdataApi";
import alertReducer, { setAlertApiMutationError } from "../appcarcass/redux/slices/alertSlice";
import appParametersReducer from "../appcarcass/redux/slices/appParametersSlice";
import dataTypesReducer from "../appcarcass/redux/slices/dataTypesSlice";
import masterDataReducer from "../appcarcass/redux/slices/masterdataSlice";
import navMenuReducer, { setNavMenu } from "../appcarcass/redux/slices/navMenuSlice";
import userReducer, { setUser } from "../appcarcass/redux/slices/userSlice";
import type { IAppUser } from "../appcarcass/redux/types/authenticationTypes";
import type { DataTypeFfModel } from "../appcarcass/redux/types/dataTypesTypes";
import type { GridModel } from "../appcarcass/redux/types/gridTypes";
import { holidaysApi } from "../redux/api/holidaysApi";
import type { IEasterDays } from "../redux/types/holidaysTypes";
import { mainMenu } from "../testUtils/studentContractsTestStore";
import { mockFetch, testBaseUrl, type FetchReply } from "../testUtils/testStore";
import Holidays from "./Holidays";
import { easterDaysText } from "./easterDaysText";

afterEach(() => {
    vi.restoreAllMocks();
});

const dataType: DataTypeFfModel = {
    dtTable: "Holidays",
    dtName: "უქმე დღეები",
    dtNameNominative: "უქმე დღე",
    dtNameGenitive: "უქმე დღის",
    idFieldName: "id",
    keyFieldName: null,
    nameFieldName: "holidayName",
    create: true,
    update: true,
    delete: true,
};

const grid = {
    cells: [
        { typeName: "Integer", fieldName: "id", caption: null, visible: false, def: 0 },
        { typeName: "String", fieldName: "holidayName", caption: "დასახელება", visible: true },
    ],
} as unknown as GridModel;

const easterDays = (friday: boolean, sunday: boolean): IEasterDays => ({
    year: 2026,
    days: [
        { date: "2026-04-10T00:00:00", name: "დიდი პარასკევი", isAdded: friday },
        { date: "2026-04-12T00:00:00", name: "აღდგომა", isAdded: sunday },
    ],
});

function renderPage(easterReply: FetchReply | (() => FetchReply | Promise<FetchReply>), withRight = true) {
    const store = configureStore({
        reducer: {
            [dataTypesApi.reducerPath]: dataTypesApi.reducer,
            [masterdataApi.reducerPath]: masterdataApi.reducer,
            [holidaysApi.reducerPath]: holidaysApi.reducer,
            alertState: alertReducer,
            appParametersState: appParametersReducer,
            dataTypesState: dataTypesReducer,
            masterDataState: masterDataReducer,
            navMenuState: navMenuReducer,
            userState: userReducer,
        },
        preloadedState: {
            appParametersState: { appName: "test", baseUrl: testBaseUrl },
            dataTypesState: {
                dataTypes: [dataType],
                gridsDatas: {},
                gridRules: { Holidays: grid },
                dataTypesByTableNames: { Holidays: dataType },
            },
            masterDataState: {
                ...masterDataReducer(undefined, { type: "init" }),
                itemEditorTables: { Holidays: [] },
                itemEditorLookupTables: { Holidays: [] },
            },
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({ serializableCheck: false }).concat(
                dataTypesApi.middleware,
                masterdataApi.middleware,
                holidaysApi.middleware
            ),
    });
    store.dispatch(setUser({ token: "admin" } as IAppUser));
    const menu = mainMenu("salary", "mdList");
    if (withRight) menu.menuGroups[0].menu[1].menValue = "Holidays";
    store.dispatch(setNavMenu(menu));
    store.dispatch(setAlertApiMutationError([{ errorCode: "Old", errorMessage: "ძველი შეცდომა" }]));
    let easterRequested = false;
    const calls = mockFetch((call) => {
        if (call.method === "POST") {
            easterRequested = true;
            return typeof easterReply === "function" ? easterReply() : easterReply;
        }
        const rows = [{ id: 1, holidayName: easterRequested ? "აღდგომა" : "შობა" }];
        return { status: 200, body: { allRowsCount: 1, offset: 0, rows } };
    });
    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={["/mdList/Holidays"]}>
                <Routes>
                    <Route path="/mdList/Holidays" element={<Holidays />} />
                </Routes>
            </MemoryRouter>
        </Provider>
    );
    return calls;
}

const requests = (calls: ReturnType<typeof renderPage>) =>
    calls.map((c) => `${c.method} ${c.url.replace(testBaseUrl, "").split("?")[0]}`);
const load = "GET /masterdata/gettablerowsdata/Holidays";
const button = () => screen.getByRole("button", { name: "აღდგომის დღეები" });

describe("Holidays", () => {
    it("records the Easter days, tells what was added and reloads the grid", async () => {
        const calls = renderPage({ status: 200, body: easterDays(true, false) });
        expect(await screen.findByText("შობა")).toBeInTheDocument();

        fireEvent.click(button());

        expect(
            await screen.findByText(
                "2026 წლის აღდგომის დღეებიდან დაემატა: 10.04.2026 დიდი პარასკევი. უკვე იყო: 12.04.2026 აღდგომა"
            )
        ).toBeInTheDocument();
        expect(await screen.findByText("აღდგომა")).toBeInTheDocument();
        expect(requests(calls)).toEqual([load, "POST /holidays/easter", load]);
    });

    it("does not reload the grid when nothing was added", async () => {
        const calls = renderPage({ status: 200, body: easterDays(false, false) });
        await screen.findByText("შობა");

        fireEvent.click(button());

        expect(await screen.findByText(/უკვე დაფიქსირებული იყო/)).toBeInTheDocument();
        expect(requests(calls)).toEqual([load, "POST /holidays/easter"]);
    });

    it("shows a failure and keeps the grid", async () => {
        renderPage({ status: 403, body: { title: "Forbidden", detail: "უფლება არ გაქვთ", status: 403 } });
        await screen.findByText("შობა");

        fireEvent.click(button());

        expect(await screen.findByText(/უფლება არ გაქვთ/)).toBeInTheDocument();
        await waitFor(() => expect(button()).toBeEnabled());
        expect(screen.getByText("შობა")).toBeInTheDocument();
    });

    it("opens without the error of another page", async () => {
        renderPage({ status: 200, body: easterDays(true, true) });
        await screen.findByText("შობა");

        expect(screen.queryByText(/ძველი შეცდომა/)).not.toBeInTheDocument();
    });

    it("shows the request as running and clears the previous failure", async () => {
        const failure: FetchReply = { status: 403, body: { title: "Forbidden", detail: "უარი", status: 403 } };
        const replies = [failure, new Promise<FetchReply>(() => {})];
        renderPage(() => replies.shift()!);
        await screen.findByText("შობა");
        expect(button().querySelector(".spinner-border")).toBeNull();
        fireEvent.click(button());
        expect(await screen.findByText(/უარი/)).toBeInTheDocument();
        await waitFor(() => expect(button()).toBeEnabled());

        fireEvent.click(button());

        await waitFor(() => expect(button().querySelector(".spinner-border")).not.toBeNull());
        expect(button()).toBeDisabled();
        expect(screen.queryByText(/უარი/)).not.toBeInTheDocument();
    });

    it("needs the menu item", () => {
        const calls = renderPage({ status: 200, body: easterDays(true, true) }, false);

        expect(screen.getByText("უქმე დღეების ნახვის უფლება არ გაქვთ")).toBeInTheDocument();
        expect(calls).toHaveLength(0);
    });
});

describe("easterDaysText", () => {
    it("leaves out the empty part", () => {
        expect(easterDaysText(easterDays(true, true))).toBe(
            "2026 წლის აღდგომის დღეებიდან დაემატა: 10.04.2026 დიდი პარასკევი, 12.04.2026 აღდგომა"
        );
        expect(easterDaysText(easterDays(false, false))).toBe(
            "2026 წლის აღდგომის დღეები უკვე დაფიქსირებული იყო: 10.04.2026 დიდი პარასკევი, 12.04.2026 აღდგომა"
        );
    });
});
