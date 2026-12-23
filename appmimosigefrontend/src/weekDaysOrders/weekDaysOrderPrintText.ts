//weekDaysOrderPrintText.ts

import { georgianDateFrom } from "../groupOrders/groupOrderPrintText";
import type { IWeekDaysOrderPrint } from "../redux/types/weekDaysOrdersTypes";
import { weekDayNames } from "./weekDays";

export const weekDaysOrderPrintTitle = "კვირის დასვენების დღეების შესახებ";

//"2026 წლის 1 დეკემბრიდან განისაზღვროს კვირის დასვენების დღეები:"
export function weekDaysOrderPrintIntro(print: IWeekDaysOrderPrint): string {
    return `${georgianDateFrom(print.effectiveDate)} განისაზღვროს კვირის დასვენების დღეები:`;
}

export function weekDaysOrderPrintFields(print: IWeekDaysOrderPrint): [string, string][] {
    return [
        ["ოფიციალური დასვენების დღეები", weekDayNames(print.days, (day) => day.isOfficial) || "არ არის"],
        ["ცენტრის დასვენების დღეები", weekDayNames(print.days, (day) => day.isOwn) || "არ არის"],
        ["ცენტრის სამუშაო დღეები", weekDayNames(print.days, (day) => !day.isOwn)],
    ];
}

export function weekDaysOrderSignatureLine(print: IWeekDaysOrderPrint): string {
    return [print.signerTitle, "____________", print.signerName].filter((part) => part !== "").join(" ");
}
