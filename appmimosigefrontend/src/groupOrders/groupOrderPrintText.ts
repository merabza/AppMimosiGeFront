//groupOrderPrintText.ts

import type {
    IGroupOrderPrint,
    IGroupOrderPrintDayTimePlace,
} from "../redux/types/groupOrdersTypes";
import { GroupOrderType, groupOrderTypeName } from "./groupOrderTypes";

//თვეები სახელობითში („19 ნოემბერი“) და „-დან“ ფორმით („1 დეკემბრიდან“)
const monthNames = [
    "იანვარი",
    "თებერვალი",
    "მარტი",
    "აპრილი",
    "მაისი",
    "ივნისი",
    "ივლისი",
    "აგვისტო",
    "სექტემბერი",
    "ოქტომბერი",
    "ნოემბერი",
    "დეკემბერი",
];
const monthNamesFrom = [
    "იანვრიდან",
    "თებერვლიდან",
    "მარტიდან",
    "აპრილიდან",
    "მაისიდან",
    "ივნისიდან",
    "ივლისიდან",
    "აგვისტოდან",
    "სექტემბრიდან",
    "ოქტომბრიდან",
    "ნოემბრიდან",
    "დეკემბრიდან",
];

//API-ის თარიღი "YYYY-MM-DDTHH:mm:ss"-ია: Date-ად არ გარდაიქმნება, რომ დღე სარტყლის გამო არ გადაიწიოს (dateFormat.ts)
function georgianDateWith(value: string, months: string[]): string {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return `${year} წლის ${day} ${months[month - 1]}`;
}

//გამოცემის თარიღი: "2026-11-19T00:00:00" -> "2026 წლის 19 ნოემბერი"
export function georgianDate(value: string): string {
    return georgianDateWith(value, monthNames);
}

//ბრძანების თარიღი (a): "2026-12-01T00:00:00" -> "2026 წლის 1 დეკემბრიდან"
export function georgianDateFrom(value: string): string {
    return georgianDateWith(value, monthNamesFrom);
}

//საწყისი ბრძანება (D193) და დაპაუზებული შექმნის ბრძანება (D215) არ იბეჭდება
export function isGroupOrderPrintable(order: { orderType: number; isPaused: boolean }): boolean {
    return order.orderType !== GroupOrderType.Initial && !order.isPaused;
}

//სათაურები ტიპის მიხედვით (GROUP_ORDERS.md §7)
const printTitles: Readonly<Record<number, string>> = {
    [GroupOrderType.CreateGroup]: "ჯგუფის შექმნის შესახებ",
    [GroupOrderType.ChangeTeacher]: "ჯგუფის მასწავლებლის შეცვლის შესახებ",
    [GroupOrderType.AddStudents]: "ჯგუფში მოსწავლეების დამატების შესახებ",
    [GroupOrderType.RemoveStudents]: "ჯგუფიდან მოსწავლეების გაყვანის შესახებ",
    [GroupOrderType.TransferStudents]: "მოსწავლეების ჯგუფიდან ჯგუფში გადაყვანის შესახებ",
    [GroupOrderType.ChangeSchedule]: "ჯგუფის განრიგის შეცვლის შესახებ",
    [GroupOrderType.CloseGroup]: "ჯგუფის დახურვის შესახებ",
    [GroupOrderType.ChangeStudentFees]: "მოსწავლის საფასურის შეცვლის შესახებ",
    [GroupOrderType.ChangeSalaryScheme]: "მასწავლებლის ხელფასის სქემის შეცვლის შესახებ",
    [GroupOrderType.ChangeWeeklyHours]: "ჯგუფის საათების შეცვლის შესახებ",
};

//უცნობი ტიპი (ახალი სერვერიდან) თავისი სახელით
export function groupOrderPrintTitle(orderType: number): string {
    return printTitles[orderType] ?? groupOrderTypeName(orderType);
}

//„ხელფასის სქემა „ძირითადი““
const scheme = (name: string | undefined) => `ხელფასის სქემა „${name ?? ""}“`;

//ბრძანების ტექსტი „2026 წლის 1 დეკემბრიდან …“ (GROUP_ORDERS.md §7). სახელები არ იბრუნვის: ისინი სახელობითშია ან
//მსაზღვრელს მისდევს („მასწავლებლით Y“). ცხრილის წინ წინადადება ორწერტილით მთავრდება, ერთ მოსწავლეზე ზმნა
//მხოლობითშია. უცნობ ტიპს ტექსტი არ აქვს
export function groupOrderPrintIntro(print: IGroupOrderPrint): string | null {
    const from = georgianDateFrom(print.orderDate);
    const code = print.groupCode;
    const one = print.students.length === 1;
    const teacher = print.teacher;
    const previous = print.previousTeacher;
    switch (print.orderType) {
        case GroupOrderType.CreateGroup:
            return `${from} შეიქმნას ჯგუფი ${code}:`;
        case GroupOrderType.ChangeTeacher:
            //მოქმედი მასწავლებლის გარეშე ბრძანება ახალს უბრალოდ ნიშნავს (D190)
            return previous
                ? `${from} ჯგუფ ${code}-ის მასწავლებელი ${previous.teacherName} შეიცვალოს მასწავლებლით ` +
                      `${teacher?.teacherName ?? ""} (${scheme(teacher?.salarySchemeName)}).`
                : `${from} ჯგუფ ${code}-ის მასწავლებლად დაინიშნოს ${teacher?.teacherName ?? ""} ` +
                      `(${scheme(teacher?.salarySchemeName)}).`;
        case GroupOrderType.AddStudents:
            return `${from} ჯგუფში ${code} ${one ? "დაემატოს მოსწავლე" : "დაემატონ მოსწავლეები"}:`;
        case GroupOrderType.RemoveStudents:
            return `${from} ჯგუფიდან ${code} ${one ? "გავიდეს მოსწავლე" : "გავიდნენ მოსწავლეები"}:`;
        case GroupOrderType.TransferStudents:
            return `${from} ჯგუფიდან ${code} ჯგუფში ${print.targetGroupCode ?? ""} ${
                one ? "გადავიდეს" : "გადავიდნენ"
            }:`;
        case GroupOrderType.ChangeSchedule:
            return `${from} შეიცვალოს ჯგუფ ${code}-ის განრიგი:`;
        case GroupOrderType.CloseGroup:
            return `${from} დაიხუროს ჯგუფი ${code}.`;
        case GroupOrderType.ChangeStudentFees:
            return `${from} შეიცვალოს ჯგუფ ${code}-ის ${one ? "მოსწავლის" : "მოსწავლეების"} საფასური:`;
        case GroupOrderType.ChangeSalaryScheme:
            return (
                `${from} ჯგუფ ${code}-ის მასწავლებლის ხელფასის სქემა ` +
                `${previous ? `„${previous.salarySchemeName}“ ` : ""}შეიცვალოს სქემით ` +
                `„${teacher?.salarySchemeName ?? ""}“ (მასწავლებელი ${teacher?.teacherName ?? ""}).`
            );
        case GroupOrderType.ChangeWeeklyHours:
            return `${from} შეიცვალოს ჯგუფ ${code}-ის კვირის საათები:`;
        default:
            return null;
    }
}

//შექმნის ბრძანების მასწავლებელი სქემით: „ბერიძე ნინო (ხელფასის სქემა „ძირითადი“)“
export function teacherWithScheme(teacher: { teacherName: string; salarySchemeName: string }): string {
    return `${teacher.teacherName} (${scheme(teacher.salarySchemeName)})`;
}

//ხელმოწერა: „დირექტორი ____________ ნატალია ჭყონია“; ორგანიზაცია და ხელმომწერი ბრძანებიდან მოდის (D193)
export function signatureLine(print: IGroupOrderPrint): string {
    return [print.signerTitle, "____________", print.signerName].filter((part) => part !== "").join(" ");
}

//განრიგის კვირის საათები (D187)
export function scheduleWeeklyHours(dayTimePlaces: IGroupOrderPrintDayTimePlace[]): number {
    return dayTimePlaces.reduce((sum, d) => sum + d.hoursCount, 0);
}
