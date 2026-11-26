//groupPageOrdersText.ts

import type { IFilterField } from "../appcarcass/grid/GridViewTypes";
import type { IGroupOrderRow } from "../redux/types/groupOrdersTypes";
import { GroupOrderType, groupOrderTypeName, newGroupOrderTypes } from "./groupOrderTypes";

//ჯგუფის გვერდი ბრძანებების რეჟიმში (D199)

//ჯგუფის გვერდიდან ამ ჯგუფის ბრძანებები 2–10 იწყება; ახალი ჯგუფი შექმნის ბრძანებით იქმნება
export const groupPageOrderTypes: readonly number[] = newGroupOrderTypes.filter(
    (orderType) => orderType !== GroupOrderType.CreateGroup
);

//ჯგუფის ბრძანებები; ამ ფილტრით სერვერი გადაყვანას სამიზნე ჯგუფითაც პოულობს
export function groupPageOrdersFilterFields(grpId: number): IFilterField[] {
    return [{ fieldName: "groupId", value: grpId.toString() }];
}

//გადაყვანა ორივე ჯგუფის სიაშია, ამიტომ ტიპს მიმართულება ერთვის
export function groupPageOrderTypeText(row: IGroupOrderRow): string {
    const typeName = groupOrderTypeName(row.orderType);
    return row.targetGroupCode === null
        ? typeName
        : `${typeName}: ${row.groupCode} → ${row.targetGroupCode}`;
}

//canHaveOrders: ჯგუფს აქვს საწყისი ან შექმნის ბრძანება (D202); undefined: ჯერ იტვირთება
export function groupPageReadOnlyText(canHaveOrders: boolean | undefined): string {
    const text = "ჯგუფის ყოველი ცვლილება ბრძანებით კეთდება, ამიტომ ფორმა მხოლოდ სანახავია.";
    return canHaveOrders === false
        ? `${text} ამ ჯგუფს საწყისი ან შექმნის ბრძანება არ აქვს და ბრძანებით ვერ შეიცვლება.`
        : text;
}
