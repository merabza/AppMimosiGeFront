//salaryOrdersMenu.ts

import { useAppSelector } from "../appcarcass/redux/hooks";
import { SalaryOrderType } from "./salaryOrderType";

//მენიუს პუნქტის გასაღები (MenKey და MenLinkKey): backend-ის endpoint-ები ამ პუნქტის უფლებას ამოწმებს (D228)
export const salaryOrdersMenuKey = "salaryOrders";
export const salaryOrderEditRoute = "salaryOrderEdit";
export const salaryOrderPrintRoute = "salaryOrderPrint";
export const salaryDayOrderEditRoute = "salaryDayOrderEdit";
export const salaryDayOrderPrintRoute = "salaryDayOrderPrint";

//undefined: მენიუ ჯერ იტვირთება
export function useHasSalaryOrdersRight(): boolean | undefined {
    const { flatMenu, isMenuLoading } = useAppSelector((state) => state.navMenuState);
    if (isMenuLoading || !flatMenu) return undefined;
    return flatMenu.some((f) => f.menLinkKey === salaryOrdersMenuKey);
}

export function salaryOrderEditUrl(orderId: number): string {
    return `/${salaryOrderEditRoute}/${orderId}`;
}

//ახალი ბრძანების რედაქტორი არჩეული სახით
export function newSalaryOrderUrl(orderType: number): string {
    return `/${salaryOrderEditRoute}?orderType=${orderType}`;
}

export function salaryOrderPrintUrl(orderId: number): string {
    return `/${salaryOrderPrintRoute}/${orderId}`;
}

//ხელფასის დარიცხვის რიცხვის ბრძანების რედაქტორი; orderId-ის გარეშე ახალი
export function salaryDayOrderEditUrl(orderId?: number): string {
    return orderId === undefined ? `/${salaryDayOrderEditRoute}` : `/${salaryDayOrderEditRoute}/${orderId}`;
}

export function salaryDayOrderPrintUrl(orderId: number): string {
    return `/${salaryDayOrderPrintRoute}/${orderId}`;
}

//ახალი ბრძანების სახე ბმულიდან; null: არ არის ან არასწორია
export function newSalaryOrderType(searchParams: URLSearchParams): number | null {
    const orderType = Number(searchParams.get("orderType"));
    return orderType === SalaryOrderType.Assignment || orderType === SalaryOrderType.Removal ? orderType : null;
}
