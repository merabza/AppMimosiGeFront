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

//backend-ის EGroupOrderType
export const GroupOrderType = {
    Initial: 0,
    CreateGroup: 1,
    ChangeTeacher: 2,
    AddStudents: 3,
    RemoveStudents: 4,
    TransferStudents: 5,
    ChangeSchedule: 6,
    CloseGroup: 7,
    ChangeStudentFees: 8,
    ChangeSalaryScheme: 9,
    ChangeWeeklyHours: 10,
} as const;

export const initialGroupOrderType = GroupOrderType.Initial;

//ყველა ტიპი რიცხვის რიგით
export const groupOrderTypes: readonly number[] = Object.keys(groupOrderTypeNames).map(Number);

//ახალი ბრძანების ტიპები: საწყის ბრძანებას (0) მხოლოდ ბრძანებებზე გადასვლა ქმნის (D196)
export const newGroupOrderTypes: readonly number[] = groupOrderTypes.filter(
    (orderType) => orderType !== initialGroupOrderType
);

//ტიპები, რომლებსაც რედაქტორი ცვლის; დანარჩენი ბრძანება მხოლოდ საერთო ველებით ჩანს
export const editorGroupOrderTypes: readonly number[] = [
    GroupOrderType.CreateGroup,
    GroupOrderType.ChangeTeacher,
    GroupOrderType.AddStudents,
    GroupOrderType.RemoveStudents,
    GroupOrderType.TransferStudents,
    GroupOrderType.CloseGroup,
];

//უცნობი ტიპი (ახალი სერვერიდან) თავისი რიცხვით ჩანს
export function groupOrderTypeName(orderType: number): string {
    return groupOrderTypeNames[orderType] ?? `${orderType}`;
}
