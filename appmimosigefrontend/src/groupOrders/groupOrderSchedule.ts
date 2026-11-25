//groupOrderSchedule.ts

import type { IGroupDayTimePlace } from "../redux/types/groupsTypes";
import { type IDayTimePlaceFormRow, newDayTimePlaceRow } from "../groups/groupForm";
import { hoursTolerance, parseFormNumber } from "./groupOrderTariff";

//განრიგის ბრძანებები (6, 10; D188): ახალი განრიგი ნაგულისხმევად მოქმედია, მოქმედს არ უნდა ემთხვეოდეს და ბრძანების
//თარიღის კვირის დღე მის ერთ-ერთ დღეს უნდა ემთხვეოდეს. ამას სერვერი ამოწმებს (GroupScheduleOrderEffects), რედაქტორი კი
//წინასწარ აფრთხილებს

//ჯგუფის მოქმედი განრიგი ახალი განრიგის სტრიქონებად: ბრძანების ახალი ხაზები, თარიღების გარეშე
export function scheduleRowsFrom(current: IGroupDayTimePlace[]): IDayTimePlaceFormRow[] {
    return current.map((d) => ({
        ...newDayTimePlaceRow(""),
        weekDayId: d.weekDayId.toString(),
        lessonStartTimeId: d.lessonStartTimeId.toString(),
        hoursCount: d.hoursCount.toString(),
        roomId: d.roomId.toString(),
    }));
}

//ახალი განრიგი მოქმედს ემთხვევა: იგივე დღეები, დროები, ოთახები და საათები, რიგის მიუხედავად (საათები ზღვრით, D153),
//როგორც სერვერის IsSameSchedule-ში
export function isSameSchedule(rows: IDayTimePlaceFormRow[], current: IGroupDayTimePlace[]): boolean {
    if (rows.length !== current.length) return false;
    const unmatched = [...current];
    for (const row of rows) {
        const hours = parseFormNumber(row.hoursCount);
        const index = unmatched.findIndex(
            (d) =>
                d.weekDayId.toString() === row.weekDayId &&
                d.lessonStartTimeId.toString() === row.lessonStartTimeId &&
                d.roomId.toString() === row.roomId &&
                hours !== null &&
                Math.abs(d.hoursCount - hours) <= hoursTolerance
        );
        if (index < 0) return false;
        unmatched.splice(index, 1);
    }
    return true;
}

//თარიღის ("YYYY-MM-DD") კვირის დღის ID (WeekDays): 1 = ორშაბათი … 7 = კვირა, როგორც სერვერზე; null არასწორი თარიღისთვის
export function weekDayIdOf(date: string): number | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const [year, month, day] = date.split("-").map(Number);
    return ((new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7) + 1;
}

//ახალ განრიგში ბრძანების თარიღის კვირის დღეა თუ არა; უცნობი თარიღი ჯერ არ მოწმდება
export function scheduleHasOrderWeekDay(rows: IDayTimePlaceFormRow[], orderDate: string): boolean {
    const weekDayId = weekDayIdOf(orderDate);
    return weekDayId === null || rows.some((row) => row.weekDayId === weekDayId.toString());
}
