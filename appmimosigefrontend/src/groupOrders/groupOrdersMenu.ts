//groupOrdersMenu.ts

import { useAppSelector } from "../appcarcass/redux/hooks";

//მენიუს პუნქტის გასაღები (MenKey და MenLinkKey): backend-ის endpoint-ები ამ პუნქტის უფლებას ამოწმებს (D184)
export const groupOrdersMenuKey = "groupOrders";
export const groupOrderEditRoute = "groupOrderEdit";

//undefined: მენიუ ჯერ იტვირთება
export function useHasGroupOrdersRight(): boolean | undefined {
    const { flatMenu, isMenuLoading } = useAppSelector(
        (state) => state.navMenuState
    );
    if (isMenuLoading || !flatMenu) return undefined;
    return flatMenu.some((f) => f.menLinkKey === groupOrdersMenuKey);
}

export function groupOrderEditUrl(orderId: number): string {
    return `/${groupOrderEditRoute}/${orderId}`;
}

//ახალი ბრძანების რედაქტორი არჩეული ტიპით
export function newGroupOrderUrl(orderType: number): string {
    return `/${groupOrderEditRoute}?orderType=${orderType}`;
}
