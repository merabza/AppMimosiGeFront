//weekDays.ts

import type { IWeekDaysOrderDay } from "../redux/types/weekDaysOrdersTypes";

//კვირის დღეები WeekDays ცხრილის id-ებით
export const weekDays: { id: number; name: string }[] = [
    { id: 1, name: "ორშაბათი" },
    { id: 2, name: "სამშაბათი" },
    { id: 3, name: "ოთხშაბათი" },
    { id: 4, name: "ხუთშაბათი" },
    { id: 5, name: "პარასკევი" },
    { id: 6, name: "შაბათი" },
    { id: 7, name: "კვირა" },
];

//"შაბათი, კვირა": დღეები, რომლებიც პირობას აკმაყოფილებს, კვირის რიგით
export function weekDayNames(days: IWeekDaysOrderDay[], matches: (day: IWeekDaysOrderDay) => boolean): string {
    return weekDays
        .filter(({ id }) => days.some((day) => day.weekDayId === id && matches(day)))
        .map(({ name }) => name)
        .join(", ");
}
