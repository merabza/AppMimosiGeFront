//salaryDayOrdersTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის შესაბამისი ტიპები (JSON camelCase-ითაა)

//ხელფასის დარიცხვის რიცხვის ბრძანება, სიის სტრიქონიც და რედაქტორის მონაცემიც (AppMimosiGe#15). orderDate თარიღია,
//რომლიდანაც ბრძანება მოქმედებს; monthKind: 1 წინა თვე, 2 მიმდინარე; დღეები WeekDays ცხრილის id-ებია
export interface ISalaryDayOrder {
    id: number;
    number: string;
    issueDate: string;
    orderDate: string;
    salaryDay: number;
    monthKind: number;
    officialNonWorkingWeekDayIds: number[];
    ownNonWorkingWeekDayIds: number[];
    isLocked: boolean;
}

export interface ISalaryDayOrderPrint {
    id: number;
    number: string;
    issueDate: string;
    orderDate: string;
    organizationName: string;
    signerTitle: string;
    signerName: string;
    salaryDay: number;
    monthKind: number;
    officialNonWorkingWeekDayIds: number[];
    ownNonWorkingWeekDayIds: number[];
}

//orderDate "YYYY-MM-DD"
export interface ISalaryDayOrderRequest {
    orderDate: string;
    salaryDay: number;
    monthKind: number;
    officialNonWorkingWeekDayIds: number[];
    ownNonWorkingWeekDayIds: number[];
}
