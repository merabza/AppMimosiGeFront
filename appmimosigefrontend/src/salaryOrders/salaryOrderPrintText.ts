//salaryOrderPrintText.ts

import { georgianDateFrom } from "../groupOrders/groupOrderPrintText";
import type { ISalaryOrderPrint } from "../redux/types/salaryOrdersTypes";
import { netBaseOfGross } from "./salaryOrderAmounts";
import { SalaryOrderType } from "./salaryOrderType";
import { weekDayNames } from "./weekDays";

export function salaryOrderPrintTitle(orderType: number): string {
    return orderType === SalaryOrderType.Removal ? "ხელფასის მოხსნის შესახებ" : "ხელფასის დანიშვნის შესახებ";
}

//"2026 წლის 1 დეკემბრიდან დაენიშნოს ყოველთვიური ხელფასი:"; მოხსნის თარიღი პირველი დღეა ხელფასის გარეშე (D223).
//სახელი წინადადებაში არ ჩანს (ბრუნვის გარეშე), ის ქვემოთ, ველებშია
export function salaryOrderPrintIntro(print: ISalaryOrderPrint): string {
    const from = georgianDateFrom(print.orderDate);
    return print.orderType === SalaryOrderType.Removal
        ? `${from} მოეხსნას ბრძანებით № ${print.assignmentNumber ?? ""} დანიშნული ყოველთვიური ხელფასი:`
        : `${from} დაენიშნოს ყოველთვიური ხელფასი:`;
}

function lari(value: number): string {
    return `${value.toFixed(2)} ლარი`;
}

//ველები: თანამშრომელი, ხელფასის სახე და თანხები (მოხსნისას მოსახსნელი დანიშვნისა). „თანხა“, როგორც რედაქტორში,
//დარიცხულის ოთხი მეხუთედია. სამუშაო დღეები მოხსნას და დღეების შემოღებამდე გამოცემულ დანიშვნას არ აქვს
export function salaryOrderPrintFields(print: ISalaryOrderPrint): [string, string][] {
    const fields: [string, string][] = [
        ["თანამშრომელი", `${print.employeeName} (კონტრაქტი № ${print.contractNumber})`],
        ["ხელფასის სახე", print.salaryPartTypeName],
        ["დარიცხული", lari(print.grossAmount)],
        ["თანხა", lari(netBaseOfGross(print.grossAmount))],
        ["საპენსიო 2%", lari(print.pension2)],
        ["საშემოსავლო", lari(print.incomeTax)],
        ["ხელზე ასაღები", lari(print.netAmount)],
    ];
    if (print.workingWeekDayIds.length > 0) fields.push(["სამუშაო დღეები", weekDayNames(print.workingWeekDayIds)]);
    return fields;
}

export function salaryOrderSignatureLine(
    print: Pick<ISalaryOrderPrint, "signerTitle" | "signerName">
): string {
    return [print.signerTitle, "____________", print.signerName].filter((part) => part !== "").join(" ");
}
