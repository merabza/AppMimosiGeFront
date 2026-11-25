//groupOrdersListFilter.ts

import type { IFilterField } from "../appcarcass/grid/GridViewTypes";

//სიის ფილტრი. ცარიელი მნიშვნელობა ფილტრის არქონას ნიშნავს: ცარიელი წელი ყველა წელია. თარიღები "YYYY-MM-DD"-ია,
//ბრძანების თარიღის (a) შუალედი, ორივე ჩათვლით (D216); isPaused "true" ან "false"
export interface IGroupOrdersListFilter {
    academicYearId: string;
    orderType: string;
    groupId: string;
    dateFrom: string;
    dateTo: string;
    isPaused: string;
}

//ბმულის ფილტრი: academicYearId null-ია, როცა ბმულში წელი არ არის (მენიუდან გახსნისას)
export type GroupOrdersUrlFilter = Omit<IGroupOrdersListFilter, "academicYearId"> & {
    academicYearId: string | null;
};

//ფილტრი ბმულის პარამეტრებშია, რომ ბრძანების ფორმიდან დაბრუნებისას შენარჩუნდეს
export function filterFromSearchParams(params: URLSearchParams): GroupOrdersUrlFilter {
    return {
        academicYearId: params.get("academicYearId"),
        orderType: params.get("orderType") ?? "",
        groupId: params.get("groupId") ?? "",
        dateFrom: params.get("dateFrom") ?? "",
        dateTo: params.get("dateTo") ?? "",
        isPaused: params.get("isPaused") ?? "",
    };
}

//ბმულში წლის გარეშე წელი ნაგულისხმევია (useDefaultAcademicYearId); მის გარეშე ყველა წელი
export function withDefaultAcademicYear(
    filter: GroupOrdersUrlFilter,
    defaultAcademicYearId: number | null
): IGroupOrdersListFilter {
    return {
        ...filter,
        academicYearId: filter.academicYearId ?? defaultAcademicYearId?.toString() ?? "",
    };
}

//ყველა გასაღები იწერება, ცარიელიც: ასე არჩეული "ყველა წელი" ნაგულისხმევ წელს აღარ აბრუნებს
export function filterToSearchParams(filter: IGroupOrdersListFilter): URLSearchParams {
    return new URLSearchParams({
        academicYearId: filter.academicYearId,
        orderType: filter.orderType,
        groupId: filter.groupId,
        dateFrom: filter.dateFrom,
        dateTo: filter.dateTo,
        isPaused: filter.isPaused,
    });
}

//სიის ფილტრი GridView-ის filterFields-ად (სახელები backend-ის GroupOrdersListQueryFactory-ისაა)
export function buildGroupOrdersFilterFields(filter: IGroupOrdersListFilter): IFilterField[] {
    return [
        { fieldName: "academicYearId", value: filter.academicYearId },
        { fieldName: "orderType", value: filter.orderType },
        { fieldName: "groupId", value: filter.groupId },
        { fieldName: "dateFrom", value: filter.dateFrom },
        { fieldName: "dateTo", value: filter.dateTo },
        { fieldName: "isPaused", value: filter.isPaused },
    ].filter((f) => f.value !== "");
}

//დაწყება დასრულებაზე გვიან: სერვერი ასეთ ფილტრს არ იღებს. "YYYY-MM-DD" სტრიქონებად შედარდება;
//ცარიელი დაწყება არცერთ თარიღზე გვიან არ არის, ცარიელი დასრულება კი შეზღუდვის არქონაა
export function isDateRangeInvalid(filter: IGroupOrdersListFilter): boolean {
    return filter.dateTo !== "" && filter.dateFrom > filter.dateTo;
}
