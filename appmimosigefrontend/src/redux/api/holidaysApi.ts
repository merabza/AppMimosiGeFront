//holidaysApi.ts

import { createApi } from "@reduxjs/toolkit/query/react";
import { jwtBaseQuery } from "../../appcarcass/redux/api/jwtBaseQuery";
import { setAlertApiMutationError } from "../../appcarcass/redux/slices/alertSlice";
import { setAddedMasterDataRecord } from "../../appcarcass/redux/slices/masterdataSlice";
import { buildErrorMessage } from "../../appcarcass/redux/types/errorTypes";
import type { IEasterDays } from "../types/holidaysTypes";

export const holidaysTableName = "Holidays";

//უქმე დღეები (AppMimosiGe#16): თავად ცხრილს carcass-ის masterdataApi ემსახურება
export const holidaysApi = createApi({
    reducerPath: "holidaysApi",
    baseQuery: jwtBaseQuery,
    endpoints: (builder) => ({
        registerEasterDays: builder.mutation<IEasterDays, void>({
            query: () => ({ url: "/holidays/easter", method: "POST" }),
            async onQueryStarted(_, { dispatch, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    //ახალი ჩანაწერის დამატების მსგავსად ცხრილის ჩატვირთული სტრიქონები იშლება და grid მათ თავიდან ითხოვს
                    if (data.days.some((day) => day.isAdded))
                        dispatch(setAddedMasterDataRecord({ tableName: holidaysTableName, mdItem: {} }));
                } catch (error) {
                    dispatch(setAlertApiMutationError(buildErrorMessage(error)));
                }
            },
        }),
    }),
});

export const { useRegisterEasterDaysMutation } = holidaysApi;
