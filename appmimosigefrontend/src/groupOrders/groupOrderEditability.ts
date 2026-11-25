//groupOrderEditability.ts

import type { IGroupOrder } from "../redux/types/groupOrdersTypes";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { GroupOrderType } from "./groupOrderTypes";

export interface IGroupOrderEditability {
    //ბრძანება მხოლოდ სანახავია: არც ინახება და არც იშლება
    readOnly: boolean;
    //რატომაა მხოლოდ სანახავი; null, თუ შეცვლა შეიძლება
    reason: string | null;
    //ბრძანების თარიღის მინიმუმი ("YYYY-MM-DD"); undefined: ნებისმიერი თარიღი
    minOrderDate: string | undefined;
    canDelete: boolean;
}

//სერვერის GroupOrderDateRule-ის მიხედვით (D184, D196, D210, D211). order undefined: ახალი ბრძანება. today: "YYYY-MM-DD".
//canChangePastOrders: AppClaim ChangePastGroupOrders. თარიღსა და უფლებას სერვერი შენახვისას ისევ ამოწმებს
export function groupOrderEditability(
    order: IGroupOrder | undefined,
    today: string,
    canChangePastOrders: boolean
): IGroupOrderEditability {
    //საწყისს (0) მხოლოდ ვიზარდები ქმნის და შლის, უფლებით კი ის ნებისმიერი თარიღით იცვლება (D196)
    if (order?.orderType === GroupOrderType.Initial)
        return {
            readOnly: !canChangePastOrders,
            reason: canChangePastOrders
                ? null
                : "საწყისი ბრძანების შეცვლა მხოლოდ სპეციალური უფლებით შეიძლება",
            minOrderDate: undefined,
            canDelete: false,
        };
    const isNew = order === undefined;
    if (canChangePastOrders)
        return { readOnly: false, reason: null, minOrderDate: undefined, canDelete: !isNew };
    if (order && !order.isPaused && toDateInputValue(order.orderDate) < today)
        return {
            readOnly: true,
            reason:
                "ბრძანების თარიღი დღევანდელზე ადრეა: წარსული თარიღის ბრძანების შეცვლა და წაშლა მხოლოდ " +
                "სპეციალური უფლებით შეიძლება",
            minOrderDate: undefined,
            canDelete: false,
        };
    //დაპაუზებული ბრძანება ძველი თარიღითაც იხსნება და იშლება, ინახება კი მხოლოდ დღევანდელი ან მომავალი თარიღით
    return { readOnly: false, reason: null, minOrderDate: today, canDelete: !isNew };
}
