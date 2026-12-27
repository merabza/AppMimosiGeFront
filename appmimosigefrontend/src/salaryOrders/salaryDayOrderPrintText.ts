//salaryDayOrderPrintText.ts

import { georgianDateFrom } from "../groupOrders/groupOrderPrintText";
import type { ISalaryDayOrderPrint } from "../redux/types/salaryDayOrdersTypes";
import { salaryMonthKindName } from "./salaryMonthKind";
import { weekDayNames } from "./weekDays";

export const salaryDayOrderPrintTitle = "ხელფასის დარიცხვის რიცხვის შესახებ";

//"2026 წლის 1 დეკემბრიდან დამტკიცდეს ხელფასის ყოველთვიური დარიცხვის რიცხვი:"
export function salaryDayOrderPrintIntro(print: ISalaryDayOrderPrint): string {
    return `${georgianDateFrom(print.orderDate)} დამტკიცდეს ხელფასის ყოველთვიური დარიცხვის რიცხვი:`;
}

function dayNames(weekDayIds: number[]): string {
    return weekDayIds.length === 0 ? "არ არის" : weekDayNames(weekDayIds);
}

//29, 30 და 31 რიცხვი ყველა თვეს არ აქვს: ასეთ თვეში ბოლო დღე მოქმედებს
export function salaryDayOrderPrintFields(print: ISalaryDayOrderPrint): [string, string][] {
    return [
        ["დარიცხვის რიცხვი", `${print.salaryDay}${print.salaryDay > 28 ? " (უფრო მოკლე თვეში თვის ბოლო დღე)" : ""}`],
        ["რომელი თვის ხელფასი", salaryMonthKindName(print.monthKind)],
        ["ოფიციალურად არასამუშაო დღეები", dayNames(print.officialNonWorkingWeekDayIds)],
        ["ჩვენი არასამუშაო დღეები", dayNames(print.ownNonWorkingWeekDayIds)],
    ];
}

export const salaryDayOrderPrintTransfer =
    "თუ დარიცხვის დღე ოფიციალურად არასამუშაოა, ხელფასი მის წინა უახლოეს ოფიციალურ სამუშაო დღეს გადაირიცხოს.";
