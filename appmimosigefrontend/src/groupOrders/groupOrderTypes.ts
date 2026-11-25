//groupOrderTypes.ts

//ბრძანების ტიპები (GROUP_ORDERS.md §4, backend-ის EGroupOrderType). სახელები მენეჯერის დოკუმენტისაა
const groupOrderTypeNames: Readonly<Record<number, string>> = {
    0: "საწყისი მდგომარეობა",
    1: "ჯგუფის შექმნა",
    2: "მასწავლებლის შეცვლა",
    3: "მოსწავლეების დამატება",
    4: "მოსწავლეების გაყვანა",
    5: "გადაყვანა",
    6: "განრიგის შეცვლა",
    7: "ჯგუფის დახურვა",
    8: "მოსწავლის საფასურის შეცვლა",
    9: "მასწავლებლის სქემის შეცვლა",
    10: "კვირის საათების შეცვლა",
};

export const initialGroupOrderType = 0;

//ყველა ტიპი რიცხვის რიგით
export const groupOrderTypes: readonly number[] = Object.keys(groupOrderTypeNames).map(Number);

//ახალი ბრძანების ტიპები: საწყის ბრძანებას (0) მხოლოდ ბრძანებებზე გადასვლა ქმნის (D196)
export const newGroupOrderTypes: readonly number[] = groupOrderTypes.filter(
    (orderType) => orderType !== initialGroupOrderType
);

//უცნობი ტიპი (ახალი სერვერიდან) თავისი რიცხვით ჩანს
export function groupOrderTypeName(orderType: number): string {
    return groupOrderTypeNames[orderType] ?? `${orderType}`;
}
