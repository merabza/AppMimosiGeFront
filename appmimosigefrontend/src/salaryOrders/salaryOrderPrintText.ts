//salaryOrderPrintText.ts

import { georgianDate, georgianDateFrom } from "../groupOrders/groupOrderPrintText";
import type { ISalaryOrderPrint, ISalaryOrderTuition } from "../redux/types/salaryOrdersTypes";
import { netBaseOfGross } from "./salaryOrderAmounts";
import { isTaxFreeOrderType, SalaryOrderType } from "./salaryOrderType";
import { weekDayNames } from "./weekDays";

export function salaryOrderPrintTitle(orderType: number): string {
    if (orderType === SalaryOrderType.TuitionDeduction) return "სწავლის საფასურის ხელფასიდან დაკავების შესახებ";
    if (orderType === SalaryOrderType.TaxFreeMinimum) return "დაუბეგრავი მინიმუმის დაწესების შესახებ";
    if (orderType === SalaryOrderType.TaxFreeMinimumCancellation) return "დაუბეგრავი მინიმუმის გაუქმების შესახებ";
    return orderType === SalaryOrderType.Removal ? "ხელფასის მოხსნის შესახებ" : "ხელფასის დანიშვნის შესახებ";
}

//"2026 წლის 1 დეკემბრიდან დაენიშნოს ყოველთვიური ხელფასი:"; მოხსნის თარიღი პირველი დღეა ხელფასის გარეშე (D223).
//სახელი წინადადებაში არ ჩანს (ბრუნვის გარეშე), ის ქვემოთ, ველებშია
export function salaryOrderPrintIntro(print: ISalaryOrderPrint): string {
    const from = georgianDateFrom(print.orderDate);
    if (print.orderType === SalaryOrderType.TuitionDeduction)
        return `${from} თანამშრომლის ხელფასიდან დაკავდეს მოსწავლის სწავლის საფასური:`;
    if (print.orderType === SalaryOrderType.TaxFreeMinimum)
        return `${from} თანამშრომლის ხელფასი საშემოსავლო გადასახადით არ დაიბეგროს წლიური თანხის ფარგლებში:`;
    if (print.orderType === SalaryOrderType.TaxFreeMinimumCancellation)
        return `${from} გაუქმდეს თანამშრომლის დაუბეგრავი მინიმუმი:`;
    return print.orderType === SalaryOrderType.Removal
        ? `${from} მოეხსნას ბრძანებით № ${print.assignmentNumber ?? ""} დანიშნული ყოველთვიური ხელფასი:`
        : `${from} დაენიშნოს ყოველთვიური ხელფასი:`;
}

//სწავლის საფასურის დაკავება (AppMimosiGe#14)
function tuitionFields(tuition: ISalaryOrderTuition): [string, string][] {
    return [
        ["მოსწავლე", `${tuition.studentName} (კონტრაქტი № ${tuition.contractNumber})`],
        ["სასწავლო წელი", tuition.academicYearName],
        ["ცენტრის დაფინანსება", `საფასურის ${tuition.fundingPercent}%`],
        ["დასრულება", tuition.endDate === null ? "სასწავლო წლის ბოლოს" : georgianDate(tuition.endDate)],
    ];
}

function lari(value: number): string {
    return `${value.toFixed(2)} ლარი`;
}

//ველები: თანამშრომელი, ხელფასის სახე და თანხები (მოხსნისას მოსახსნელი დანიშვნისა). „თანხა“, როგორც რედაქტორში,
//დარიცხულის ოთხი მეხუთედია. სამუშაო დღეები მოხსნას და დღეების შემოღებამდე გამოცემულ დანიშვნას არ აქვს
export function salaryOrderPrintFields(print: ISalaryOrderPrint): [string, string][] {
    const employee: [string, string] = [
        "თანამშრომელი",
        `${print.employeeName} (კონტრაქტი № ${print.contractNumber})`,
    ];
    if (print.tuition !== null) return [employee, ...tuitionFields(print.tuition)];
    if (print.taxFreeAmount !== null) return [employee, ["წლიური დაუბეგრავი თანხა", lari(print.taxFreeAmount)]];
    if (isTaxFreeOrderType(print.orderType)) return [employee];
    const fields: [string, string][] = [
        employee,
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
