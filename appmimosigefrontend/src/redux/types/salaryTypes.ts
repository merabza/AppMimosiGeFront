//salaryTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის შესაბამისი ტიპები (JSON camelCase-ითაა)

import type { ILookupItem } from "./studentContractsTypes";

//უწყისების სიის სტრიქონი; თარიღები "YYYY-MM-DDT00:00:00", shSalaryMonth ხელფასის თვის პირველი რიცხვია (AppMimosiGe#15)
export interface ISalaryHeaderRow {
    shId: number;
    shSalaryMonth: string;
    shChargeDate: string;
    shTransferDate: string;
    linesCount: number;
    amountNetSum: number;
}

//countPlaceId: 1 = დანამატი, 2 = გამოქვითვა ხელზე ასაღებიდან, null = გამოთვლაში არ მონაწილეობს
export interface ISalaryPartType {
    id: number;
    name: string;
    countPlaceId: number | null;
}

//თანამშრომლები: ყველა კონტრაქტი "გვარი სახელი / ნომერი"-თ
export interface ISalaryFormLookups {
    employees: ILookupItem[];
    partTypes: ISalaryPartType[];
}

//salaryOrderId და salaryOrderNumber ბრძანებით დანიშნული ხელფასის მდგენელს აქვს (მას გამოთვლა ქმნის, D227)
export interface ISalaryPart {
    spId: number;
    teacherContractId: number;
    employeeName: string;
    salaryPartTypeId: number | null;
    salaryPartTypeName: string | null;
    spAmount: number;
    salaryOrderId: number | null;
    salaryOrderNumber: string | null;
}

export interface ISalaryLine {
    saId: number;
    teacherContractId: number;
    employeeName: string;
    saNetAmountRound: number;
    saAmountGross: number;
    saPension2: number;
    saGrossMinusPension: number;
    saIncomeTax: number;
    saGamokvitva: number;
    saPension4: number;
    saAmountNet: number;
    saMonthDate: string;
    rsQuoteTypeId: number | null;
    saIndividualIncomeTax: number;
    //დაუბეგრავი მინიმუმის ფარგლებში საშემოსავლოთი დაუბეგრავი თანხა (AppMimosiGe#17)
    saTaxFreeAmount: number;
}

export interface ISalaryLineDetail {
    sadId: number;
    saId: number;
    employeeName: string;
    groupId: number;
    groupCode: string;
    sadHoursCount: number;
    sadAmount: number;
    sadHourCost: number;
}

export interface ISalaryHeader {
    shId: number;
    shSalaryMonth: string;
    shChargeDate: string;
    shTransferDate: string;
    parts: ISalaryPart[];
    lines: ISalaryLine[];
    details: ISalaryLineDetail[];
}

//თარიღები "YYYY-MM-DD"
export interface ISalaryHeaderRequest {
    shSalaryMonth: string;
    shChargeDate: string;
    shTransferDate: string;
}

//თვის ხელფასის თარიღები მოქმედი ბრძანებით; სამივე null, თუ თვეზე ბრძანება არ მოქმედებს
export interface ISalaryDates {
    chargeDate: string | null;
    transferDate: string | null;
    orderNumber: string | null;
}

export interface ISalaryPartRequest {
    teacherContractId: number;
    salaryPartTypeId: number;
    spAmount: number;
}

export interface ISalaryCountResult {
    lessonPartsCount: number;
    linesCount: number;
    detailsCount: number;
    orderPartsCount: number;
    //ხელფასიდან დაკავებული სწავლის საფასურები (AppMimosiGe#14)
    tuitionDeductionsCount: number;
    //სწავლის საფასურის ბრძანების თანამშრომლები, რომლებსაც ხელით ჩაწერილი გამოქვითვაც აქვთ
    manualDeductionEmployees: string[];
    //იმავე წლის შემდეგი უწყისების ხელფასის თვეები, რომელთა დაუბეგრავი მინიმუმის ნაშთი შეიცვალა (AppMimosiGe#17)
    monthsToRecount: string[];
}
