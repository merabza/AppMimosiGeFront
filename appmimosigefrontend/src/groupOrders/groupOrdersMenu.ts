//groupOrdersMenu.ts

import { useAppSelector } from "../appcarcass/redux/hooks";
import { newGroupOrderTypes } from "./groupOrderTypes";

//მენიუს პუნქტის გასაღები (MenKey და MenLinkKey): backend-ის endpoint-ები ამ პუნქტის უფლებას ამოწმებს (D184)
export const groupOrdersMenuKey = "groupOrders";
export const groupOrderEditRoute = "groupOrderEdit";
export const groupOrderPrintRoute = "groupOrderPrint";
//ვიზარდების გვერდი (D194, D195): პუნქტი მხოლოდ ადმინისტრატორს აქვს, როგორც "ახალი სასწავლო წელი"
export const groupOrdersModeMenuKey = "groupOrdersMode";

//სპეციალური უფლება (AppClaim): წარსული თარიღის ბრძანება და საწყისი ბრძანების შეცვლა (D184, D196);
//backend-ის GroupOrderClaims.ChangePastGroupOrders
export const changePastGroupOrdersClaim = "ChangePastGroupOrders";

//undefined: მენიუ ჯერ იტვირთება
export function useHasGroupOrdersRight(): boolean | undefined {
    const { flatMenu, isMenuLoading } = useAppSelector(
        (state) => state.navMenuState
    );
    if (isMenuLoading || !flatMenu) return undefined;
    return flatMenu.some((f) => f.menLinkKey === groupOrdersMenuKey);
}

//undefined: მენიუ ჯერ იტვირთება
export function useHasGroupOrdersModeRight(): boolean | undefined {
    const { flatMenu, isMenuLoading } = useAppSelector(
        (state) => state.navMenuState
    );
    if (isMenuLoading || !flatMenu) return undefined;
    return flatMenu.some((f) => f.menLinkKey === groupOrdersModeMenuKey);
}

//შესვლისას მიღებული უფლებები; სერვერი უფლებას ყოველ შენახვაზე თავად ამოწმებს
export function useCanChangePastGroupOrders(): boolean {
    const user = useAppSelector((state) => state.userState.user);
    return user?.appClaims?.includes(changePastGroupOrdersClaim) ?? false;
}

export function groupOrderEditUrl(orderId: number): string {
    return `/${groupOrderEditRoute}/${orderId}`;
}

//ბრძანების ბეჭდვის ფორმა (D193)
export function groupOrderPrintUrl(orderId: number): string {
    return `/${groupOrderPrintRoute}/${orderId}`;
}

//ახალი ბრძანების რედაქტორი არჩეული ტიპით; groupId: ჯგუფი, რომლის ბრძანებაც იქმნება (ჯგუფის გვერდიდან)
export function newGroupOrderUrl(orderType: number, groupId?: number): string {
    const group = groupId === undefined ? "" : `&groupId=${groupId}`;
    return `/${groupOrderEditRoute}?orderType=${orderType}${group}`;
}

//ახალი ბრძანების ბმულის პარამეტრები; null: არ არის ან არასწორია (საწყისი ბრძანება ხელით არ იქმნება, D196)
export function newGroupOrderParams(searchParams: URLSearchParams): {
    orderType: number | null;
    groupId: number | null;
} {
    //Number(null) და Number("") 0-ია: ასეთი ტიპი და ჯგუფი არ არსებობს
    const orderType = Number(searchParams.get("orderType"));
    const groupId = Number(searchParams.get("groupId"));
    return {
        orderType: newGroupOrderTypes.includes(orderType) ? orderType : null,
        groupId: Number.isInteger(groupId) && groupId > 0 ? groupId : null,
    };
}
