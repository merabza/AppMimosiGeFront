//groupOrdersTestStore.tsx

import { configureStore } from "@reduxjs/toolkit";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import alertReducer from "../appcarcass/redux/slices/alertSlice";
import academicYearReducer from "../redux/slices/academicYearSlice";
import appParametersReducer from "../appcarcass/redux/slices/appParametersSlice";
import navMenuReducer, {
    setMenuLoading,
    setNavMenu,
} from "../appcarcass/redux/slices/navMenuSlice";
import userReducer, { setUser } from "../appcarcass/redux/slices/userSlice";
import type { IAppUser } from "../appcarcass/redux/types/authenticationTypes";
import { groupOrdersApi } from "../redux/api/groupOrdersApi";
import type {
    IGroupOrderFormLookups,
    IGroupOrderGroupLookup,
    IGroupOrderRow,
} from "../redux/types/groupOrdersTypes";
import LocationProbe, { BackButton } from "./LocationProbe";
import { mainMenu, type MenuState } from "./studentContractsTestStore";
import { testBaseUrl } from "./testStore";

// a store with a logged-in user (with the given special rights) and the main menu in the requested state;
// "withRight" has the orders item, "withoutRight" only the groups page
export function createGroupOrdersStore(menu: MenuState = "withRight", appClaims?: string[]) {
    const store = configureStore({
        reducer: {
            [groupOrdersApi.reducerPath]: groupOrdersApi.reducer,
            //the global academic year (part 20): a test chooses one in localStorage before it creates the store
            academicYearState: academicYearReducer,
            alertState: alertReducer,
            appParametersState: appParametersReducer,
            navMenuState: navMenuReducer,
            userState: userReducer,
        },
        preloadedState: {
            appParametersState: { appName: "test", baseUrl: testBaseUrl },
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({ serializableCheck: false }).concat(
                groupOrdersApi.middleware
            ),
    });
    store.dispatch(setUser({ token: "token", appClaims } as IAppUser));
    if (menu === "withRight") store.dispatch(setNavMenu(mainMenu("groups", "groupOrders")));
    if (menu === "withoutRight") store.dispatch(setNavMenu(mainMenu("groups")));
    if (menu === "loading") store.dispatch(setMenuLoading(true));
    return store;
}

export type GroupOrdersStore = ReturnType<typeof createGroupOrdersStore>;

// renders the element on the given route (several entries make a history to go back in); the other page routes
// render a marker text
export function renderGroupOrdersOnRoute(
    element: ReactElement,
    store: GroupOrdersStore,
    path: string,
    ...urls: string[]
) {
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={urls} initialIndex={urls.length - 1}>
                <Routes>
                    <Route path={path} element={element} />
                    <Route path="/groupOrders" element={<div>list page</div>} />
                    <Route path="/groupOrderEdit/:orderId" element={<div>edit page</div>} />
                    <Route path="/groupOrderEdit" element={<div>new page</div>} />
                </Routes>
                <LocationProbe />
                <BackButton />
            </MemoryRouter>
        </Provider>
    );
}

// the lookups without an academic year: the year lists only, no groups
export const groupOrderLookups: IGroupOrderFormLookups = {
    currentAcademicYearId: 11,
    academicYears: [
        { id: 10, name: "2025-2026" },
        { id: 11, name: "2026-2027" },
    ],
    courses: [{ id: 3, name: "English" }],
    groupSizes: [{ id: 4, name: "4-small" }],
    studentStatuses: [{ id: 2, name: "XII" }],
    teacherContracts: [],
    salarySchemes: [],
    weekDays: [],
    lessonStartTimes: [],
    rooms: [],
    groups: [],
    studentContracts: [],
    studentTariffs: [],
    group: null,
    targetGroup: null,
    suggestedGroupCode: null,
};

export function groupLookup(grpId: number, groupCode: string, academicYearId: number): IGroupOrderGroupLookup {
    return {
        grpId,
        groupCode,
        academicYearId,
        courseId: 3,
        groupSizeId: 4,
        voidDate: null,
        canHaveOrders: true,
    };
}

// the groups of each year
export const yearGroups: Record<number, IGroupOrderGroupLookup[]> = {
    10: [groupLookup(3, "901", 10)],
    11: [groupLookup(5, "1201", 11), groupLookup(6, "1202", 11)],
};

// the lookups the server returns for a formlookups request: with an academic year, that year's groups
export function lookupsFor(url: string): IGroupOrderFormLookups {
    const academicYearId = new URL(url).searchParams.get("academicYearId");
    return {
        ...groupOrderLookups,
        groups: academicYearId === null ? [] : (yearGroups[Number(academicYearId)] ?? []),
    };
}

// an order adding students to group 1201 (2026-2027)
export function groupOrderRow(changes: Partial<IGroupOrderRow> = {}): IGroupOrderRow {
    return {
        id: 21,
        orderType: 3,
        number: "26.15",
        issueDate: "2026-11-24T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        isPaused: false,
        academicYearId: 11,
        academicYearName: "2026-2027",
        groupId: 5,
        groupCode: "1201",
        targetGroupId: null,
        targetGroupCode: null,
        ...changes,
    };
}
