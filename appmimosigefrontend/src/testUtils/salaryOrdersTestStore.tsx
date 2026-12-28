//salaryOrdersTestStore.tsx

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
import { salaryDayOrdersApi } from "../redux/api/salaryDayOrdersApi";
import { salaryOrdersApi } from "../redux/api/salaryOrdersApi";
import type { ISalaryDayOrder, ISalaryDayOrderPrint } from "../redux/types/salaryDayOrdersTypes";
import type {
    ISalaryOrder,
    ISalaryOrderFormLookups,
    ISalaryOrderPrint,
    ISalaryOrderRow,
    ISalaryOrderTuition,
} from "../redux/types/salaryOrdersTypes";
import LocationProbe, { BackButton } from "./LocationProbe";
import { mainMenu, type MenuState } from "./studentContractsTestStore";
import { testBaseUrl } from "./testStore";

// a store with a logged-in user and the main menu in the requested state; "withRight" has the salary orders item,
// "withoutRight" only the salary page
export function createSalaryOrdersStore(menu: MenuState = "withRight") {
    const store = configureStore({
        reducer: {
            [salaryOrdersApi.reducerPath]: salaryOrdersApi.reducer,
            [salaryDayOrdersApi.reducerPath]: salaryDayOrdersApi.reducer,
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
                salaryOrdersApi.middleware,
                salaryDayOrdersApi.middleware
            ),
    });
    store.dispatch(setUser({ token: "token" } as unknown as IAppUser));
    if (menu === "withRight") store.dispatch(setNavMenu(mainMenu("salary", "salaryOrders")));
    if (menu === "withoutRight") store.dispatch(setNavMenu(mainMenu("salary")));
    if (menu === "loading") store.dispatch(setMenuLoading(true));
    return store;
}

export type SalaryOrdersStore = ReturnType<typeof createSalaryOrdersStore>;

// renders the element on the given route; the other page routes render a marker text
export function renderSalaryOrdersOnRoute(
    element: ReactElement,
    store: SalaryOrdersStore,
    path: string,
    ...urls: string[]
) {
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={urls} initialIndex={urls.length - 1}>
                <Routes>
                    <Route path={path} element={element} />
                    <Route path="/salaryOrders" element={<div>list page</div>} />
                    <Route path="/salaryOrderEdit/:orderId" element={<div>edit page</div>} />
                    <Route path="/salaryDayOrderEdit/:orderId" element={<div>day edit page</div>} />
                </Routes>
                <LocationProbe />
                <BackButton />
            </MemoryRouter>
        </Provider>
    );
}

// employees sorted by name (1 in the pension scheme, 5 not, 7 an individual entrepreneur), two salary types and
// two assignments, the second one removed by order 9 (synthetic names)
export const salaryOrderLookups: ISalaryOrderFormLookups = {
    employees: [
        {
            id: 1,
            name: "Alpha Ann / T3.01",
            pensionScheme: true,
            indEnt: false,
            contractDate: "2026-09-01T00:00:00",
            contractEndDate: null,
        },
        {
            id: 5,
            name: "Beta Bob / T3.05",
            pensionScheme: false,
            indEnt: false,
            contractDate: "2026-09-01T00:00:00",
            contractEndDate: null,
        },
        {
            id: 7,
            name: "Gamma Gia / T3.07",
            pensionScheme: true,
            indEnt: true,
            contractDate: "2026-09-01T00:00:00",
            contractEndDate: null,
        },
    ],
    salaryTypes: [
        { id: 2, name: "ხელფასი ადმინისტრაციაში" },
        { id: 8, name: "დირექტორის ხელფასი" },
    ],
    assignments: [
        {
            id: 12,
            number: "26.12",
            orderDate: "2026-12-01T00:00:00",
            teacherContractId: 1,
            employeeName: "Alpha Ann / T3.01",
            salaryPartTypeName: "დირექტორის ხელფასი",
            grossAmount: 1250,
            removalOrderId: null,
        },
        {
            id: 7,
            number: "26.7",
            orderDate: "2026-10-01T00:00:00",
            teacherContractId: 5,
            employeeName: "Beta Bob / T3.05",
            salaryPartTypeName: "ხელფასი ადმინისტრაციაში",
            grossAmount: 500,
            removalOrderId: 9,
        },
    ],
    students: [
        { id: 60, name: "Delta Dea / S6.01", academicYearId: 11, academicYearName: "2026-2027" },
        { id: 61, name: "Omega Oto / S6.02", academicYearId: 11, academicYearName: "2026-2027" },
        { id: 50, name: "Delta Dea / S5.01", academicYearId: 10, academicYearName: "2025-2026" },
    ],
};

// order 30: the tuition of student contract 60 is withheld from employee 1, the center funds half of it
export const tuition: ISalaryOrderTuition = {
    studentContractId: 60,
    studentName: "Delta Dea",
    contractNumber: "S6.01",
    academicYearId: 11,
    academicYearName: "2026-2027",
    fundingPercent: 50,
    endDate: null,
};

export function tuitionOrderData(changes: Partial<ISalaryOrder> = {}): ISalaryOrder {
    return salaryOrderData({
        id: 30,
        orderType: 3,
        number: "26.30",
        salaryPartTypeId: null,
        grossAmount: null,
        pension2: null,
        incomeTax: null,
        netAmount: null,
        workingWeekDayIds: [],
        tuition,
        ...changes,
    });
}

export function salaryOrderRow(changes: Partial<ISalaryOrderRow> = {}): ISalaryOrderRow {
    return {
        id: 12,
        orderType: 1,
        number: "26.12",
        issueDate: "2026-12-10T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        teacherContractId: 1,
        employeeName: "Alpha Ann / T3.01",
        salaryPartTypeName: "დირექტორის ხელფასი",
        grossAmount: 1250,
        netAmount: 980,
        assignmentOrderId: null,
        assignmentNumber: null,
        removalOrderId: null,
        removalNumber: null,
        removalDate: null,
        isLocked: false,
        tuition: null,
        taxFreeAmount: null,
        ...changes,
    };
}

// assignment 12 of employee 1 (in the pension scheme): gross 1250, N = 1000; works on Mondays, Wednesdays and Saturdays
export function salaryOrderData(changes: Partial<ISalaryOrder> = {}): ISalaryOrder {
    return {
        id: 12,
        orderType: 1,
        number: "26.12",
        issueDate: "2026-12-10T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        teacherContractId: 1,
        assignmentOrderId: null,
        salaryPartTypeId: 8,
        grossAmount: 1250,
        pension2: 25,
        incomeTax: 245,
        netAmount: 980,
        workingWeekDayIds: [1, 3, 6],
        removalOrderId: null,
        isLocked: false,
        tuition: null,
        taxFreeAmount: null,
        ...changes,
    };
}

// order 7: the previous month's salary on the fifth, Saturday and Sunday officially off, Sunday off at the centre too
export function salaryDayOrderData(changes: Partial<ISalaryDayOrder> = {}): ISalaryDayOrder {
    return {
        id: 7,
        number: "26.7",
        issueDate: "2026-11-20T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        salaryDay: 5,
        monthKind: 1,
        officialNonWorkingWeekDayIds: [6, 7],
        ownNonWorkingWeekDayIds: [7],
        isLocked: false,
        ...changes,
    };
}

export function salaryDayOrderPrintData(changes: Partial<ISalaryDayOrderPrint> = {}): ISalaryDayOrderPrint {
    return {
        id: 7,
        number: "26.7",
        issueDate: "2026-11-20T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        organizationName: "ორგანიზაცია",
        signerTitle: "დირექტორი",
        signerName: "Omega Ola",
        salaryDay: 5,
        monthKind: 1,
        officialNonWorkingWeekDayIds: [6, 7],
        ownNonWorkingWeekDayIds: [],
        ...changes,
    };
}

export function salaryOrderPrintData(changes: Partial<ISalaryOrderPrint> = {}): ISalaryOrderPrint {
    return {
        id: 12,
        orderType: 1,
        number: "26.12",
        issueDate: "2026-12-10T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        organizationName: "ორგანიზაცია",
        signerTitle: "დირექტორი",
        signerName: "Omega Ola",
        employeeName: "Ann Alpha",
        contractNumber: "T3.01",
        salaryPartTypeName: "დირექტორის ხელფასი",
        grossAmount: 1250,
        pension2: 25,
        incomeTax: 245,
        netAmount: 980,
        workingWeekDayIds: [1, 3, 6],
        assignmentNumber: null,
        assignmentIssueDate: null,
        assignmentOrderDate: null,
        tuition: null,
        taxFreeAmount: null,
        ...changes,
    };
}
