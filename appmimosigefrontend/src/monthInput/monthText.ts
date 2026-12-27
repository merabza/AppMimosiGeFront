//monthText.ts

import { monthNames } from "./monthNames";

//თვის ველის ტექსტი. ბრაუზერის <input type="month"> თვის სახელს ბრაუზერის ენით აჩვენებს, ამიტომ თვე ქართული
//სახელით იწერება: "ნოემბერი 2026". მნიშვნელობა "YYYY-MM"-ია
export const minMonthYear = 2000;
export const maxMonthYear = 2099;

export const monthTextPlaceholder = "თვე წელი";

export function monthValue(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, "0")}`;
}

//"2026-11" -> "ნოემბერი 2026"
export function formatMonthText(value: string): string {
    if (value === "") return "";
    const [year, month] = value.split("-").map(Number);
    return `${monthNames[month - 1]} ${year}`;
}

function checkedValue(year: number, month: number): string | null {
    if (year < minMonthYear || year > maxMonthYear || month < 1 || month > 12) return null;
    return monthValue(year, month);
}

//აკრეფილი ტექსტი -> "YYYY-MM"; ცარიელი -> ""; არასწორი ან დაუსრულებელი -> null.
//იღებს "ნოემბერი 2026", "ნოე 2026" (სახელის პირველი სამი ასო მაინც), "11.2026", "11/2026" და "2026-11"
export function parseMonthText(text: string): string | null {
    const trimmed = text.trim();
    if (trimmed === "") return "";

    const iso = /^(\d{4})-(\d{1,2})$/.exec(trimmed);
    if (iso) return checkedValue(Number(iso[1]), Number(iso[2]));

    const numbers = /^(\d{1,2})[./\- ](\d{4})$/.exec(trimmed);
    if (numbers) return checkedValue(Number(numbers[2]), Number(numbers[1]));

    const named = /^([ა-ჰ]{3,})[., ]*(\d{4})$/.exec(trimmed);
    if (!named) return null;
    //სახელის გარეშე 0 რჩება და checkedValue უარყოფს
    return checkedValue(Number(named[2]), monthNames.findIndex((name) => name.startsWith(named[1])) + 1);
}

//setCustomValidity-ის ტექსტი, "" თუ სწორია
export function monthTextError(text: string): string {
    return parseMonthText(text) === null ? "თვე ასე იწერება: ნოემბერი 2026 ან 11.2026" : "";
}
