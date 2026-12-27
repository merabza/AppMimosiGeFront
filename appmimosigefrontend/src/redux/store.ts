//store.ts

import { configureStore } from "@reduxjs/toolkit";

//Slices carcass
import alertReducer from "../appcarcass/redux/slices/alertSlice";
import appParametersReducer from "../appcarcass/redux/slices/appParametersSlice";
import dataTypesReducer from "../appcarcass/redux/slices/dataTypesSlice";
import masterDataReducer from "../appcarcass/redux/slices/masterdataSlice";
import navMenuReducer from "../appcarcass/redux/slices/navMenuSlice";
import rightsReducer from "../appcarcass/redux/slices/rightsSlice";
import userReducer from "../appcarcass/redux/slices/userSlice";
//Slices project
import academicYearReducer from "./slices/academicYearSlice";

//Middlewares
import { rtkQueryErrorLogger } from "../appcarcass/redux/rtkQueryErrorLogger";

//Apis - carcass
import { authenticationApi } from "../appcarcass/redux/api/authenticationApi";
import { dataTypesApi } from "../appcarcass/redux/api/dataTypesApi";
import { masterdataApi } from "../appcarcass/redux/api/masterdataApi";
import { rightsApi } from "../appcarcass/redux/api/rightsApi";
import { userRightsApi } from "../appcarcass/redux/api/userRightsApi";
//Apis - project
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

export const store = configureStore({
    reducer: {
        //reducers - carcass
        [authenticationApi.reducerPath]: authenticationApi.reducer,
        [dataTypesApi.reducerPath]: dataTypesApi.reducer,
        [masterdataApi.reducerPath]: masterdataApi.reducer,
        [rightsApi.reducerPath]: rightsApi.reducer,
        [userRightsApi.reducerPath]: userRightsApi.reducer,
        //reducers - project
        [studentContractsApi.reducerPath]: studentContractsApi.reducer,
        [teacherContractsApi.reducerPath]: teacherContractsApi.reducer,
        [groupsApi.reducerPath]: groupsApi.reducer,
        [groupOrdersApi.reducerPath]: groupOrdersApi.reducer,
        [lessonGeneratorApi.reducerPath]: lessonGeneratorApi.reducer,
        [lessonsApi.reducerPath]: lessonsApi.reducer,
        [paymentsApi.reducerPath]: paymentsApi.reducer,
        [bankTransactionsApi.reducerPath]: bankTransactionsApi.reducer,
        [chargesAndPaymentsApi.reducerPath]: chargesAndPaymentsApi.reducer,
        [depositsApi.reducerPath]: depositsApi.reducer,
        [crmCallsApi.reducerPath]: crmCallsApi.reducer,
        [workHoursApi.reducerPath]: workHoursApi.reducer,
        [salaryApi.reducerPath]: salaryApi.reducer,
        [salaryOrdersApi.reducerPath]: salaryOrdersApi.reducer,
        [salaryDayOrdersApi.reducerPath]: salaryDayOrdersApi.reducer,
        [holidaysApi.reducerPath]: holidaysApi.reducer,
        [reportsApi.reducerPath]: reportsApi.reducer,
        [academicYearApi.reducerPath]: academicYearApi.reducer,

        //states - carcass
        alertState: alertReducer,
        appParametersState: appParametersReducer,
        dataTypesState: dataTypesReducer,
        masterDataState: masterDataReducer,
        navMenuState: navMenuReducer,
        rightsState: rightsReducer,
        userState: userReducer,
        //states - project
        academicYearState: academicYearReducer,
    },
    devTools: import.meta.env.NODE_ENV === "development",
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({ serializableCheck: false }).concat([
            rtkQueryErrorLogger,
            //middlewares - carcass
            authenticationApi.middleware,
            dataTypesApi.middleware,
            masterdataApi.middleware,
            rightsApi.middleware,
            userRightsApi.middleware,
            //middlewares - project
            studentContractsApi.middleware,
            teacherContractsApi.middleware,
            groupsApi.middleware,
            groupOrdersApi.middleware,
            lessonGeneratorApi.middleware,
            lessonsApi.middleware,
            paymentsApi.middleware,
            bankTransactionsApi.middleware,
            chargesAndPaymentsApi.middleware,
            depositsApi.middleware,
            crmCallsApi.middleware,
            workHoursApi.middleware,
            salaryApi.middleware,
            salaryOrdersApi.middleware,
            salaryDayOrdersApi.middleware,
            holidaysApi.middleware,
            reportsApi.middleware,
            academicYearApi.middleware,
        ]),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
//ესენი hook-ში გადავიტანე
//export const useAppDispatch = () => useDispatch<AppDispatch>();
//export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

//ეს ჯერ არ ვიცი გამომადგება თუ არა
//export type AppThunk<ReturnType = void> = ThunkAction<
//    ReturnType,
//    RootState,
//    unknown,
//    Action<string>
//>;
