//groupOrdersModeReport.ts

import type {
    IGroupOrdersMode,
    IGroupOrdersSwitchGroup,
    ISwitchToGroupEditing,
    ISwitchToGroupOrders,
} from "../redux/types/groupOrdersTypes";
import { formatDate, formatDateTime } from "../studentContracts/dateFormat";

//ვიზარდების გვერდის (D194, D195) ტექსტები და რეპორტის დაყოფა. გვერდი მხოლოდ ადმინისტრატორისაა, ამიტომ აქ
//რეჟიმი და ვიზარდი მოიხსენიება, მომხმარებლის ტექსტებისგან განსხვავებით

//მიმდინარე რეჟიმის სახელი (ბრძანებების რეჟიმში გადასვლის დღით, D0) და ახსნა
export function groupOrdersModeText(mode: IGroupOrdersMode): { name: string; description: string } {
    return mode.isOrdersMode
        ? {
              name: `ბრძანებები ${formatDate(mode.transitionDate)}-დან`,
              description: "ჯგუფი მხოლოდ ბრძანებით იცვლება",
          }
        : { name: "ჯგუფების რედაქტირება", description: "ჯგუფი ჯგუფის ფორმით იცვლება" };
}

//ვინ და როდის გადართო რეჟიმი ბოლოს; null, თუ არასოდეს გადართულა
export function lastSwitchText(mode: IGroupOrdersMode): string | null {
    return mode.switchedByUserName === null
        ? null
        : `ბოლოს გადართო ${mode.switchedByUserName}, ${formatDateTime(mode.switchedAt)}`;
}

export interface ISwitchGroups {
    withInitialOrder: IGroupOrdersSwitchGroup[];
    withoutInitialOrder: IGroupOrdersSwitchGroup[];
}

//ჯგუფები საწყისი ბრძანების თარიღით (D196) და ჯგუფები, რომლებიც მას ვერ მიიღებენ (D202), სერვერის რიგით
export function splitSwitchGroups(report: ISwitchToGroupOrders): ISwitchGroups {
    return {
        withInitialOrder: report.groups.filter((g) => g.initialOrderDate !== null),
        withoutInitialOrder: report.groups.filter((g) => g.initialOrderDate === null),
    };
}

//გადასვლა ირთვება დარღვევების გარეშე შემოწმების შემდეგ; ნამდვილი გაშვება ყველაფერს ხელახლა ამოწმებს (D219)
export function canSwitchToGroupOrders(report: ISwitchToGroupOrders | null): boolean {
    return report !== null && report.dryRun && report.violations.length === 0;
}

export interface ISwitchReportSummary {
    variant: "success" | "danger" | "info";
    text: string;
}

//რეპორტის შეჯამება: შესრულდა, დარღვევებით (შემოწმებისას ან ნამდვილ გაშვებაზე, D219), ან დარღვევების გარეშე
export function switchReportSummary(report: ISwitchToGroupOrders): ISwitchReportSummary {
    const { withInitialOrder, withoutInitialOrder } = splitSwitchGroups(report);
    const transitionDate = formatDate(report.transitionDate);
    if (report.switched)
        return {
            variant: "success",
            text: `გადასვლა შესრულდა ${transitionDate}-ით: საწყისი ბრძანება შეექმნა ${withInitialOrder.length} ჯგუფს.`,
        };
    const groups = `გადასვლის დღე ${transitionDate}. საწყის ბრძანებას მიიღებს ${withInitialOrder.length} ჯგუფი, ${withoutInitialOrder.length} კი ვერ მიიღებს.`;
    const violationsCount = report.violations.length;
    if (violationsCount === 0)
        return { variant: "info", text: `შემოწმება: დარღვევა არ არის. ${groups}` };
    const found = report.dryRun
        ? `შემოწმება: ${violationsCount} დარღვევა.`
        : `გადასვლა არ შესრულდა: ხელახალმა შემოწმებამ ${violationsCount} დარღვევა იპოვა.`;
    return {
        variant: "danger",
        text: `${found} გადასვლა შეუძლებელია, სანამ დარღვევები ჯგუფის ფორმით არ გასწორდება. ${groups}`,
    };
}

//გადასვლის დადასტურება შემოწმების შედეგით
export function switchConfirmText(report: ISwitchToGroupOrders): string {
    const { withInitialOrder, withoutInitialOrder } = splitSwitchGroups(report);
    const withoutText =
        withoutInitialOrder.length === 0
            ? ""
            : ` ${withoutInitialOrder.length} ჯგუფი საწყის ბრძანებას ვერ მიიღებს და ბრძანებითაც ვერ შეიცვლება.`;
    return `საწყისი ბრძანება შეექმნება ${withInitialOrder.length} ჯგუფს და ამის შემდეგ ჯგუფი მხოლოდ ბრძანებით შეიცვლება.${withoutText} გავაგრძელო?`;
}

//ჯგუფები, რომლებიც საწყის ბრძანებას ვერ მიიღებენ (InitialOrderDate ცარიელია)
export const groupsWithoutInitialOrderText =
    "ეს ჯგუფები გადასვლის დღიდან არცერთ დღეს არ არის მოქმედი, ამიტომ საწყის ბრძანებას ვერ მიიღებენ და ბრძანებით ვეღარ შეიცვლება. თუ რომელიმე საჭიროა, გადასვლამდე ჯგუფის ფორმით უნდა გასწორდეს.";

//ვიზარდი 2-ის გაფრთხილება (D195). ფაილის ჩაწერის შეცდომა 500-ია და გვერდზე მხოლოდ "სერვერის შეცდომად" ჩანს,
//ამიტომ გაფრთხილება ამბობს, რომ მაშინ არაფერი იშლება
export const switchToGroupEditingWarning =
    "დაბრუნება ყველა ბრძანებას, დაპაუზებულების ჩათვლით, ჯერ ფაილში შეინახავს, მერე წაშლის; თუ ფაილი ვერ ჩაიწერა, არაფერი წაიშლება. ჯგუფები, მათი სტრიქონები და გაკვეთილები უცვლელი რჩება, ჯგუფი კი ისევ ჯგუფის ფორმით შეიცვლება. ბრძანებების ნომრები თავიდან აღარ გამოიყენება. ხელახალი გადასვლა მხოლოდ საწყის ბრძანებებს შექმნის: ფაილიდან არაფერი აღდგება.";

export const switchToGroupEditingConfirmText =
    "ყველა ბრძანება წაიშლება და ჯგუფი ისევ ჯგუფის ფორმით შეიცვლება. გავაგრძელო?";

//ვიზარდი 2-ის შედეგი: ფაილის სახელი გადმოწერის ბმულად ცალკე ჩანს
export function switchToGroupEditingResultText(result: ISwitchToGroupEditing): string {
    return `ჯგუფების რედაქტირება დაბრუნდა: ${result.ordersCount} ბრძანება ფაილში შეინახა და წაიშალა.`;
}
