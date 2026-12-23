//weekDaysOrdersMenu.ts

import { useAppSelector } from "../appcarcass/redux/hooks";

//მენიუს პუნქტის გასაღები (MenKey და MenLinkKey): backend-ის endpoint-ები ამ პუნქტის უფლებას ამოწმებს
export const weekDaysOrdersMenuKey = "weekDaysOrders";
export const weekDaysOrderEditRoute = "weekDaysOrderEdit";
export const weekDaysOrderPrintRoute = "weekDaysOrderPrint";

//undefined: მენიუ ჯერ იტვირთება
export function useHasWeekDaysOrdersRight(): boolean | undefined {
    const { flatMenu, isMenuLoading } = useAppSelector((state) => state.navMenuState);
    if (isMenuLoading || !flatMenu) return undefined;
    return flatMenu.some((f) => f.menLinkKey === weekDaysOrdersMenuKey);
}

export function weekDaysOrderEditUrl(orderId: number): string {
    return `/${weekDaysOrderEditRoute}/${orderId}`;
}

export function weekDaysOrderPrintUrl(orderId: number): string {
    return `/${weekDaysOrderPrintRoute}/${orderId}`;
}
