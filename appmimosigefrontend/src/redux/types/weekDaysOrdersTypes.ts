//weekDaysOrdersTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის კვირის დღეების ბრძანებების ტიპები (AppMimosiGe#16); თარიღები
//"YYYY-MM-DDT00:00:00"

//weekDayId: 1 = ორშაბათი … 7 = კვირა; isOfficial: ოფიციალური დასვენება, isOwn: ცენტრის
export interface IWeekDaysOrderDay {
    weekDayId: number;
    isOfficial: boolean;
    isOwn: boolean;
}

//isLocked: ბრძანების მოქმედების თვის ხელფასი უკვე გაცემულია
export interface IWeekDaysOrder {
    id: number;
    number: string;
    issueDate: string;
    effectiveDate: string;
    days: IWeekDaysOrderDay[];
    isLocked: boolean;
}

export interface IWeekDaysOrderPrint {
    id: number;
    number: string;
    issueDate: string;
    effectiveDate: string;
    organizationName: string;
    signerTitle: string;
    signerName: string;
    days: IWeekDaysOrderDay[];
}

//effectiveDate: "YYYY-MM-DD"
export interface IWeekDaysOrderRequest {
    effectiveDate: string;
    days: IWeekDaysOrderDay[];
}
