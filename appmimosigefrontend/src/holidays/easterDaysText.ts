//easterDaysText.ts

import type { IEasterDay, IEasterDays } from "../redux/types/holidaysTypes";
import { formatDate } from "../studentContracts/dateFormat";

function dayTexts(days: IEasterDay[]): string {
    return days.map((day) => `${formatDate(day.date)} ${day.name}`).join(", ");
}

//რა დაემატა და რა იყო უკვე დაფიქსირებული; ცარიელი ნაწილი არ ჩანს
export function easterDaysText({ year, days }: IEasterDays): string {
    const added = days.filter((day) => day.isAdded);
    const existing = days.filter((day) => !day.isAdded);
    if (added.length === 0) return `${year} წლის აღდგომის დღეები უკვე დაფიქსირებული იყო: ${dayTexts(existing)}`;
    const addedText = `${year} წლის აღდგომის დღეებიდან დაემატა: ${dayTexts(added)}`;
    return existing.length === 0 ? addedText : `${addedText}. უკვე იყო: ${dayTexts(existing)}`;
}
