//weekDaysOrderForm.ts

import type { IWeekDaysOrder, IWeekDaysOrderDay, IWeekDaysOrderRequest } from "../redux/types/weekDaysOrdersTypes";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { weekDays } from "./weekDays";

//effectiveDate: "YYYY-MM-DD"; days: შვიდივე დღე კვირის რიგით
export interface IWeekDaysOrderForm {
    effectiveDate: string;
    days: IWeekDaysOrderDay[];
}

export type WeekDayMark = "isOfficial" | "isOwn";

//ახალ ბრძანებაში კვირა უკვე მონიშნულია: ბრძანების გარეშეც ეს დღე ისვენებს
export function newWeekDaysOrderForm(): IWeekDaysOrderForm {
    return {
        effectiveDate: "",
        days: weekDays.map(({ id }) => ({ weekDayId: id, isOfficial: id === 7, isOwn: id === 7 })),
    };
}

export function weekDaysOrderToForm(order: IWeekDaysOrder): IWeekDaysOrderForm {
    return { effectiveDate: toDateInputValue(order.effectiveDate), days: order.days };
}

export function markWeekDay(
    form: IWeekDaysOrderForm,
    weekDayId: number,
    mark: WeekDayMark,
    checked: boolean
): IWeekDaysOrderForm {
    return { ...form, days: form.days.map((day) => (day.weekDayId === weekDayId ? { ...day, [mark]: checked } : day)) };
}

//ცენტრს ერთი სამუშაო დღე მაინც სჭირდება: ხელფასი სამუშაო დღეებზე ნაწილდება
export function hasWorkingDay(form: IWeekDaysOrderForm): boolean {
    return form.days.some((day) => !day.isOwn);
}

export function isWeekDaysOrderFormComplete(form: IWeekDaysOrderForm): boolean {
    return form.effectiveDate !== "" && hasWorkingDay(form);
}

export function weekDaysOrderFormToRequest(form: IWeekDaysOrderForm): IWeekDaysOrderRequest {
    return { effectiveDate: form.effectiveDate, days: form.days };
}

export function weekDaysOrderDeleteQuestion(number: string): string {
    return `დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № ${number}? ნომერი თავიდან აღარ გაიცემა`;
}
