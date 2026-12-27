//store.test.ts

import { beforeEach, describe, expect, it, vi } from "vitest";

import { authenticationApi } from "../appcarcass/redux/api/authenticationApi";
import { dataTypesApi } from "../appcarcass/redux/api/dataTypesApi";
import { masterdataApi } from "../appcarcass/redux/api/masterdataApi";
import { rightsApi } from "../appcarcass/redux/api/rightsApi";
import { userRightsApi } from "../appcarcass/redux/api/userRightsApi";
import { studentContractsApi } from "./api/studentContractsApi";
import { teacherContractsApi } from "./api/teacherContractsApi";
import { groupsApi } from "./api/groupsApi";
import { groupOrdersApi } from "./api/groupOrdersApi";
import { lessonGeneratorApi } from "./api/lessonGeneratorApi";
import { lessonsApi } from "./api/lessonsApi";
import { paymentsApi } from "./api/paymentsApi";
import { bankTransactionsApi } from "./api/bankTransactionsApi";
import { chargesAndPaymentsApi } from "./api/chargesAndPaymentsApi";
import { depositsApi } from "./api/depositsApi";
import { crmCallsApi } from "./api/crmCallsApi";
import { workHoursApi } from "./api/workHoursApi";
import { salaryApi } from "./api/salaryApi";
import { salaryOrdersApi } from "./api/salaryOrdersApi";
import { salaryDayOrdersApi } from "./api/salaryDayOrdersApi";
import { holidaysApi } from "./api/holidaysApi";
import { reportsApi } from "./api/reportsApi";
import { academicYearApi } from "./api/academicYearApi";
import { store } from "./store";

//Redux Toolkit looks for the browser extension once, when it loads, so the extension is there before every import
const devToolsCompose = vi.hoisted(() => {
    const compose = vi.fn(() => () => (enhancer: unknown) => enhancer);
    Object.assign(window, { __REDUX_DEVTOOLS_EXTENSION_COMPOSE__: compose });
    return compose;
});

const apis = [
    authenticationApi,
    dataTypesApi,
    masterdataApi,
    rightsApi,
    userRightsApi,
    studentContractsApi,
    teacherContractsApi,
    groupsApi,
    groupOrdersApi,
    lessonGeneratorApi,
    lessonsApi,
    paymentsApi,
    bankTransactionsApi,
    chargesAndPaymentsApi,
    depositsApi,
    crmCallsApi,
    workHoursApi,
    salaryApi,
    salaryOrdersApi,
    salaryDayOrdersApi,
    holidaysApi,
    reportsApi,
    academicYearApi,
];

describe("store", () => {
    beforeEach(() => {
        vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    });

    it("holds the state of every api and slice", () => {
        expect(Object.keys(store.getState()).sort()).toEqual(
            [
                ...apis.map((api) => api.reducerPath),
                "alertState",
                "appParametersState",
                "dataTypesState",
                "masterDataState",
                "navMenuState",
                "rightsState",
                "userState",
                "academicYearState",
            ].sort()
        );
    });

    //RTK Query refuses a request of an api whose middleware the store does not have
    it.each(apis.map((api) => [api.reducerPath, api] as const))("runs the middleware of %s", (_, api) => {
        const [endpoint] = Object.values(api.endpoints) as unknown as {
            initiate: (arg: object) => Parameters<typeof store.dispatch>[0];
        }[];

        expect(() => store.dispatch(endpoint.initiate({}))).not.toThrow();
    });

    //The state keeps values such as dates, so the serializable check of Redux Toolkit is off
    it("takes a value that is not serializable without a warning", () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

        store.dispatch({ type: "test", payload: new Date() });

        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it("connects to the Redux DevTools only when NODE_ENV is development", async () => {
        expect(devToolsCompose).not.toHaveBeenCalled();
        vi.stubEnv("NODE_ENV", "development");
        vi.resetModules();

        await import("./store");

        expect(devToolsCompose).toHaveBeenCalled();
        vi.unstubAllEnvs();
    });
});
