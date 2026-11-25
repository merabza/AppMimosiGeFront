//groupOrdersListFilter.test.ts

import { describe, expect, it } from "vitest";
import {
    buildGroupOrdersFilterFields,
    filterFromSearchParams,
    filterToSearchParams,
    isDateRangeInvalid,
    withDefaultAcademicYear,
    type IGroupOrdersListFilter,
} from "./groupOrdersListFilter";

const filter: IGroupOrdersListFilter = {
    academicYearId: "11",
    orderType: "3",
    groupId: "5",
    dateFrom: "2026-09-01",
    dateTo: "2026-09-30",
    isPaused: "false",
};

const emptyFilter = {
    orderType: "",
    groupId: "",
    dateFrom: "",
    dateTo: "",
    isPaused: "",
};

describe("filterFromSearchParams", () => {
    // opened from the menu: the year is the default one, the rest is not filtered
    it("has no year and no filter without parameters", () => {
        expect(filterFromSearchParams(new URLSearchParams())).toEqual({ academicYearId: null, ...emptyFilter });
    });

    it("reads every key from the address", () => {
        expect(filterFromSearchParams(filterToSearchParams(filter))).toEqual(filter);
    });

    // an empty year in the address is the choice of all years, not the default year
    it("keeps an empty year", () => {
        expect(filterFromSearchParams(new URLSearchParams({ academicYearId: "" })).academicYearId).toBe("");
    });

    it.each(["orderType", "groupId", "dateFrom", "dateTo", "isPaused"])(
        "takes a filter with only %s as it is",
        (key) => {
            expect(filterFromSearchParams(new URLSearchParams({ [key]: "7" }))).toEqual({
                academicYearId: null,
                ...emptyFilter,
                [key]: "7",
            });
        }
    );
});

describe("withDefaultAcademicYear", () => {
    it("takes the default year when the address has none", () => {
        expect(withDefaultAcademicYear({ ...filter, academicYearId: null }, 10)).toEqual({
            ...filter,
            academicYearId: "10",
        });
    });

    it("keeps the year of the address", () => {
        expect(withDefaultAcademicYear(filter, 10)).toEqual(filter);
    });

    it("keeps all years chosen in the address", () => {
        expect(withDefaultAcademicYear({ ...filter, academicYearId: "" }, 10).academicYearId).toBe("");
    });

    it("lists all years without a default year", () => {
        expect(withDefaultAcademicYear({ ...filter, academicYearId: null }, null).academicYearId).toBe("");
    });
});

describe("filterToSearchParams", () => {
    // a chosen "all years" is kept as an empty key, so the default year does not come back
    it("writes every key, the empty ones too", () => {
        expect(filterToSearchParams({ ...filter, academicYearId: "", groupId: "", dateTo: "" }).toString()).toBe(
            "academicYearId=&orderType=3&groupId=&dateFrom=2026-09-01&dateTo=&isPaused=false"
        );
    });
});

describe("buildGroupOrdersFilterFields", () => {
    it("sends every filter with the backend's names", () => {
        expect(buildGroupOrdersFilterFields(filter)).toEqual([
            { fieldName: "academicYearId", value: "11" },
            { fieldName: "orderType", value: "3" },
            { fieldName: "groupId", value: "5" },
            { fieldName: "dateFrom", value: "2026-09-01" },
            { fieldName: "dateTo", value: "2026-09-30" },
            { fieldName: "isPaused", value: "false" },
        ]);
    });

    // type 0 is the initial order: a filter, not an empty value
    it("sends the initial order type", () => {
        expect(buildGroupOrdersFilterFields({ ...filter, orderType: "0" })).toContainEqual({
            fieldName: "orderType",
            value: "0",
        });
    });

    it("leaves the empty values out", () => {
        expect(buildGroupOrdersFilterFields({ academicYearId: "", ...emptyFilter, isPaused: "true" })).toEqual([
            { fieldName: "isPaused", value: "true" },
        ]);
    });
});

describe("isDateRangeInvalid", () => {
    it.each([
        ["2026-09-02", "2026-09-01", true],
        ["2026-09-01", "2026-09-01", false],
        ["2026-09-01", "2026-09-02", false],
        ["2026-09-02", "", false],
        ["", "2026-09-01", false],
        ["", "", false],
    ])("from %s to %s is invalid: %s", (dateFrom, dateTo, expected) => {
        expect(isDateRangeInvalid({ ...filter, dateFrom, dateTo })).toBe(expected);
    });
});
