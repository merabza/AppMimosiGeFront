//salaryDayOrderForm.ts

import type { ISalaryDayOrder, ISalaryDayOrderRequest } from "../redux/types/salaryDayOrdersTypes";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { SalaryMonthKind } from "./salaryMonthKind";
import { weekDays } from "./weekDays";

//რიცხვი ტექსტად, როგორც <input>-ში
export interface ISalaryDayOrderForm {
    orderDate: string;
    salaryDay: string;
    monthKind: number;
    officialNonWorkingWeekDayIds: number[];
    ownNonWorkingWeekDayIds: number[];
}

//ახალი ბრძანება: ოფიციალურად შაბათ-კვირა არასამუშაოა, ჩვენი არასამუშაო დღე არ არის
export const newSalaryDayOrderForm: ISalaryDayOrderForm = {
    orderDate: "",
    salaryDay: "",
    monthKind: SalaryMonthKind.Previous,
    officialNonWorkingWeekDayIds: [6, 7],
    ownNonWorkingWeekDayIds: [],
};

export function salaryDayOrderToForm(order: ISalaryDayOrder): ISalaryDayOrderForm {
    return {
        orderDate: toDateInputValue(order.orderDate),
        salaryDay: String(order.salaryDay),
        monthKind: order.monthKind,
        officialNonWorkingWeekDayIds: order.officialNonWorkingWeekDayIds,
        ownNonWorkingWeekDayIds: order.ownNonWorkingWeekDayIds,
    };
}

export function salaryDayOrderFormToRequest(form: ISalaryDayOrderForm): ISalaryDayOrderRequest {
    return { ...form, salaryDay: Number(form.salaryDay) };
}

//მთელი რიცხვი 1-დან 31-მდე
export function isSalaryDayValid(salaryDay: string): boolean {
    const day = Number(salaryDay);
    return Number.isInteger(day) && day >= 1 && day <= 31;
}

//რიცხვის შეცვლა თვესაც ირჩევს: 15-ის ჩათვლით წინა თვე, მერე მიმდინარე; ხელით არჩევა შემდეგ ისევ შეიძლება
export function withSalaryDay(form: ISalaryDayOrderForm, salaryDay: string): ISalaryDayOrderForm {
    if (!isSalaryDayValid(salaryDay)) return { ...form, salaryDay };
    return {
        ...form,
        salaryDay,
        monthKind: Number(salaryDay) <= 15 ? SalaryMonthKind.Previous : SalaryMonthKind.Current,
    };
}

export function hasOfficialWorkingWeekDay(form: ISalaryDayOrderForm): boolean {
    return form.officialNonWorkingWeekDayIds.length < weekDays.length;
}

//სერვერის წესები (SalaryDayOrderRequestValidator): მიმდინარე თვით დარიცხვა ჯერ არ კეთდება
export function isSalaryDayOrderFormComplete(form: ISalaryDayOrderForm): boolean {
    return (
        form.orderDate !== "" &&
        isSalaryDayValid(form.salaryDay) &&
        form.monthKind === SalaryMonthKind.Previous &&
        hasOfficialWorkingWeekDay(form)
    );
}
