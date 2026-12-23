//weekDaysOrdersTestStore.tsx

import { configureStore } from "@reduxjs/toolkit";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import alertReducer from "../appcarcass/redux/slices/alertSlice";
import appParametersReducer from "../appcarcass/redux/slices/appParametersSlice";
import navMenuReducer, { setMenuLoading, setNavMenu } from "../appcarcass/redux/slices/navMenuSlice";
import userReducer, { setUser } from "../appcarcass/redux/slices/userSlice";
import type { IAppUser } from "../appcarcass/redux/types/authenticationTypes";
import { weekDaysOrdersApi } from "../redux/api/weekDaysOrdersApi";
import type {
    IWeekDaysOrder,
    IWeekDaysOrderDay,
    IWeekDaysOrderPrint,
} from "../redux/types/weekDaysOrdersTypes";
import LocationProbe, { BackButton } from "./LocationProbe";
import { mainMenu, type MenuState } from "./studentContractsTestStore";
import { testBaseUrl } from "./testStore";

// a store with a logged-in user and the main menu in the requested state; "withRight" has the week days orders item,
// "withoutRight" only the salary page
export function createWeekDaysOrdersStore(menu: MenuState = "withRight") {
    const store = configureStore({
        reducer: {
            [weekDaysOrdersApi.reducerPath]: weekDaysOrdersApi.reducer,
            alertState: alertReducer,
            appParametersState: appParametersReducer,
            navMenuState: navMenuReducer,
            userState: userReducer,
        },
        preloadedState: {
            appParametersState: { appName: "test", baseUrl: testBaseUrl },
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({ serializableCheck: false }).concat(weekDaysOrdersApi.middleware),
    });
    store.dispatch(setUser({ token: "token" } as unknown as IAppUser));
    if (menu === "withRight") store.dispatch(setNavMenu(mainMenu("salary", "weekDaysOrders")));
    if (menu === "withoutRight") store.dispatch(setNavMenu(mainMenu("salary")));
    if (menu === "loading") store.dispatch(setMenuLoading(true));
    return store;
}

export type WeekDaysOrdersStore = ReturnType<typeof createWeekDaysOrdersStore>;

// renders the element on the given route; the other page routes render a marker text
export function renderWeekDaysOrdersOnRoute(
    element: ReactElement,
    store: WeekDaysOrdersStore,
    path: string,
    ...urls: string[]
) {
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={urls} initialIndex={urls.length - 1}>
                <Routes>
                    <Route path={path} element={element} />
                    <Route path="/weekDaysOrders" element={<div>list page</div>} />
                    <Route path="/weekDaysOrderEdit/:orderId" element={<div>edit page</div>} />
                </Routes>
                <LocationProbe />
                <BackButton />
            </MemoryRouter>
        </Provider>
    );
}

// the official rest is Sunday, the own rest is Saturday and Sunday
export const orderDays: IWeekDaysOrderDay[] = [1, 2, 3, 4, 5, 6, 7].map((weekDayId) => ({
    weekDayId,
    isOfficial: weekDayId === 7,
    isOwn: weekDayId > 5,
}));

export function weekDaysOrderData(changes: Partial<IWeekDaysOrder> = {}): IWeekDaysOrder {
    return {
        id: 12,
        number: "26.12",
        issueDate: "2026-12-10T00:00:00",
        effectiveDate: "2027-01-01T00:00:00",
        days: orderDays,
        isLocked: false,
        ...changes,
    };
}

export function weekDaysOrderPrintData(changes: Partial<IWeekDaysOrderPrint> = {}): IWeekDaysOrderPrint {
    return {
        id: 12,
        number: "26.12",
        issueDate: "2026-12-10T00:00:00",
        effectiveDate: "2027-01-01T00:00:00",
        organizationName: "ორგანიზაცია",
        signerTitle: "დირექტორი",
        signerName: "Omega Ola",
        days: orderDays,
        ...changes,
    };
}
