//groupOrderTariff.ts

import type { IGroupOrderStudentTariff } from "../redux/types/groupOrdersTypes";
import type { IGroupStudent } from "../redux/types/groupsTypes";

//მოსწავლის ხაზის ტარიფი ფორმაში. რიცხვები სტრიქონებადაა, რომ აკრეფისას "7." და ცარიელი მნიშვნელობა არ დაიკარგოს.
//4 კვირის საათები ხაზში არ არის: მათ ფორმულა იძლევა და მხოლოდ ჩანს (D187)
export interface IOrderTariffFields {
    hoursCoefficient: string;
    oneHourFee: string;
    fourWeekFee: string;
}

//ტარიფის სვეტების სათაურები (StudentTariffCells-ის უჯრების რიგით); ბეჭდვის ფორმის სიტყვებით (GROUP_ORDERS.md §7)
export const studentTariffCaptions = [
    "კოეფიციენტი",
    "4 კვირის საათები",
    "საათის ფასი",
    "4 კვირის გადასახადი",
] as const;

const weeksInFourWeeks = 4;

//საათების შედარების ზღვარი, როგორც სერვერზე (GeneratorHours.Tolerance, D153)
export const hoursTolerance = 0.0001;

//"" და არასწორი -> null; ათწილადი მძიმითაც იკრიფება
export function parseFormNumber(value: string): number | null {
    if (value.trim() === "") return null;
    const parsed = Number(value.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
}

//SQL-ის money 4 ათწილად ნიშნამდე ინახავს (Access-ის Currency)
function roundMoney(value: number): number {
    return Math.round(value * 10000) / 10000;
}

//4 კვირის საათები = 4 × კოეფიციენტი × a-ზე მოქმედი განრიგის კვირის საათები (D187). null: კოეფიციენტი არასწორია ან
//კვირის საათები ჯერ უცნობია
export function orderFourWeekHours(
    hoursCoefficient: string,
    weeklyHours: number | null
): number | null {
    const coefficient = parseFormNumber(hoursCoefficient);
    if (coefficient === null || weeklyHours === null) return null;
    return weeksInFourWeeks * coefficient * weeklyHours;
}

//საათები საჩვენებლად: 2 ათწილადამდე, ბოლო ნულების გარეშე
export function formatHours(hours: number | null): string {
    return hours === null ? "" : String(Math.round(hours * 100) / 100);
}

//საათის ფასის ან საათების შეცვლის შემდეგ: 4 კვირის გადასახადი = საათის ფასი × 4 კვირის საათები, საათის ფასი კი
//რჩება (D187). საათების გარეშე (განრიგი ჯერ არ არის) გადასახადი რჩება, რომ 0 არ გახდეს
export function afterOneHourFeeChange<T extends IOrderTariffFields>(
    line: T,
    hours: number | null
): T {
    const oneHourFee = parseFormNumber(line.oneHourFee);
    if (hours === null || hours <= 0 || oneHourFee === null) return line;
    const fourWeekFee = roundMoney(oneHourFee * hours).toString();
    return fourWeekFee === line.fourWeekFee ? line : { ...line, fourWeekFee };
}

//4 კვირის გადასახადის შეცვლის შემდეგ: საათის ფასი = გადასახადი / საათები, თუ ორივე დადებითია
export function afterFourWeekFeeChange<T extends IOrderTariffFields>(
    line: T,
    hours: number | null
): T {
    const fourWeekFee = parseFormNumber(line.fourWeekFee);
    if (hours === null || hours <= 0 || fourWeekFee === null || fourWeekFee <= 0) return line;
    const oneHourFee = roundMoney(fourWeekFee / hours).toString();
    return oneHourFee === line.oneHourFee ? line : { ...line, oneHourFee };
}

//კვირის საათების ცვლილებისას (განრიგი, თარიღი, ჯგუფი) ყოველი ხაზის გადასახადი თავისი კოეფიციენტის ახალი საათებით
//ითვლება
export function afterWeeklyHoursChange<T extends IOrderTariffFields>(
    lines: T[],
    weeklyHours: number | null
): T[] {
    return lines.map((line) =>
        afterOneHourFeeChange(line, orderFourWeekHours(line.hoursCoefficient, weeklyHours))
    );
}

//კონტრაქტის ნაგულისხმევი ტარიფი (სერვერის studentTariffs, D187, D218): კოეფიციენტი და საათის ფასი ტარიფიდან. 4 კვირის
//გადასახადი ტარიფისაა, თუ ფორმულის საათები ტარიფის საათებს ემთხვევა, თორემ საათის ფასი × ფორმულის საათები
//(GroupOrderTariffDefaults). ტარიფის გარეშე (კონტრაქტს ჯგუფის საგნისა და ზომის დეტალი არ აქვს) ხაზის ტარიფი რჩება
export function withDefaultTariff<T extends IOrderTariffFields>(
    line: T,
    tariff: IGroupOrderStudentTariff | undefined,
    weeklyHours: number | null
): T {
    if (!tariff) return line;
    const defaults: T = {
        ...line,
        hoursCoefficient: tariff.hoursCoefficient.toString(),
        oneHourFee: tariff.oneHourFee.toString(),
        fourWeekFee: tariff.fourWeekFee.toString(),
    };
    const hours = orderFourWeekHours(defaults.hoursCoefficient, weeklyHours);
    if (hours === null || Math.abs(hours - tariff.fourWeekHours) <= hoursTolerance) return defaults;
    return afterOneHourFeeChange(defaults, hours);
}

//ჯგუფის მოქმედი სტრიქონის ტარიფი: საფასურისა (8) და კვირის საათების (10) ბრძანებაში ახალი ტარიფი ნაგულისხმევად
//ძველია, გადასახადი კი ფორმულის საათებით ითვლება, თუ ისინი სტრიქონისას არ ემთხვევა (withDefaultTariff)
export function rowTariff(row: IGroupStudent): IGroupOrderStudentTariff {
    return {
        studentContractId: row.studentContractId,
        fourWeekHours: row.fourWeekHours,
        fourWeekFee: row.fourWeekFee,
        oneHourFee: row.oneHourFee,
        hoursCoefficient: row.hoursCoefficient,
    };
}
