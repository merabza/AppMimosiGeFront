//salaryOrdersTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის ხელფასის ბრძანებების ტიპები (JSON camelCase-ითაა); თარიღები
//"YYYY-MM-DDT00:00:00". ბრძანების სახე: 1 დანიშვნა, 2 მოხსნა (D223), 3 სწავლის საფასურის დაკავება (AppMimosiGe#14),
//4 დაუბეგრავი მინიმუმი და 5 მისი გაუქმება (AppMimosiGe#17). taxFreeAmount (წლიური დაუბეგრავი თანხა) მხოლოდ 4-ს აქვს

import type { ILookupItem } from "./studentContractsTypes";

//სწავლის საფასურის ბრძანების საკუთარი ველები; endDate ბოლო მოქმედი დღეა (ცარიელი: სასწავლო წლის ბოლომდე).
//studentName "გვარი სახელი"-ა, ბეჭდვისას "სახელი გვარი"
export interface ISalaryOrderTuition {
    studentContractId: number;
    studentName: string;
    contractNumber: string;
    academicYearId: number;
    academicYearName: string;
    fundingPercent: number;
    endDate: string | null;
}

//სიის სტრიქონი. მოხსნის სტრიქონში ხელფასის სახე და თანხები მოსახსნელი დანიშვნისაა; isLocked: ბრძანებით დათვლილი
//უწყისის გადარიცხვის თარიღი წარსულშია (D230)
export interface ISalaryOrderRow {
    id: number;
    orderType: number;
    number: string;
    issueDate: string;
    orderDate: string;
    teacherContractId: number;
    employeeName: string;
    salaryPartTypeName: string | null;
    grossAmount: number | null;
    netAmount: number | null;
    assignmentOrderId: number | null;
    assignmentNumber: string | null;
    removalOrderId: number | null;
    removalNumber: string | null;
    removalDate: string | null;
    isLocked: boolean;
    tuition: ISalaryOrderTuition | null;
    taxFreeAmount: number | null;
}

//removalOrderId: დანიშვნის მოხსნა, თუ აქვს (ასეთი დანიშვნა აღარ იცვლება); workingWeekDayIds: დანიშვნის სამუშაო კვირის
//დღეები (1 = ორშაბათი … 7 = კვირა), ცარიელია მოხსნაში და დღეების შემოღებამდე გამოცემულ დანიშვნაში
export interface ISalaryOrder {
    id: number;
    orderType: number;
    number: string;
    issueDate: string;
    orderDate: string;
    teacherContractId: number;
    assignmentOrderId: number | null;
    salaryPartTypeId: number | null;
    grossAmount: number | null;
    pension2: number | null;
    incomeTax: number | null;
    netAmount: number | null;
    workingWeekDayIds: number[];
    removalOrderId: number | null;
    isLocked: boolean;
    tuition: ISalaryOrderTuition | null;
    taxFreeAmount: number | null;
}

//თანამშრომელი "გვარი სახელი / ნომერი"-თ; საპენსიოში ჩართულობით ფორმა თანხებს ითვლის
export interface ISalaryOrderEmployee {
    id: number;
    name: string;
    pensionScheme: boolean;
    indEnt: boolean;
    contractDate: string;
    contractEndDate: string | null;
}

export interface ISalaryOrderAssignmentLookup {
    id: number;
    number: string;
    orderDate: string;
    teacherContractId: number;
    employeeName: string;
    salaryPartTypeName: string | null;
    grossAmount: number;
    removalOrderId: number | null;
}

//მოსწავლის კონტრაქტი "გვარი სახელი / ნომერი"-თ
export interface ISalaryOrderStudent {
    id: number;
    name: string;
    academicYearId: number;
    academicYearName: string;
}

//students: ყველა წლის კონტრაქტები სწავლის საფასურის ბრძანებისთვის. ხელფასის სახეები: დანამატის ტიპები, ჩატარებული გაკვეთილების ხელფასის გარდა
export interface ISalaryOrderFormLookups {
    employees: ISalaryOrderEmployee[];
    salaryTypes: ILookupItem[];
    assignments: ISalaryOrderAssignmentLookup[];
    students: ISalaryOrderStudent[];
}

//ბეჭდვის მონაცემი: ორგანიზაცია და ხელმომწერი ბრძანებიდან მოდის; employeeName "სახელი გვარი"-ა; ხელფასის სახე და
//თანხები დანიშვნისაა (მოხსნისას მოსახსნელის), assignment… ველები მხოლოდ მოხსნას აქვს
export interface ISalaryOrderPrint {
    id: number;
    orderType: number;
    number: string;
    issueDate: string;
    orderDate: string;
    organizationName: string;
    signerTitle: string;
    signerName: string;
    employeeName: string;
    contractNumber: string;
    salaryPartTypeName: string;
    grossAmount: number;
    pension2: number;
    incomeTax: number;
    netAmount: number;
    workingWeekDayIds: number[];
    assignmentNumber: string | null;
    assignmentIssueDate: string | null;
    assignmentOrderDate: string | null;
    tuition: ISalaryOrderTuition | null;
    taxFreeAmount: number | null;
}

//თარიღი "YYYY-MM-DD"; დანიშვნას თანამშრომელი, ხელფასის სახე, დარიცხული და სამუშაო კვირის დღეები სჭირდება, მოხსნას
//დანიშვნა, სწავლის საფასურის დაკავებას თანამშრომელი, მოსწავლის კონტრაქტი და პროცენტი (სხვა სახეები მათ არ აგზავნიან)
export interface ISalaryOrderRequest {
    orderType: number;
    orderDate: string;
    teacherContractId: number | null;
    salaryPartTypeId: number | null;
    grossAmount: number | null;
    workingWeekDayIds: number[] | null;
    assignmentOrderId: number | null;
    studentContractId?: number;
    fundingPercent?: number;
    endDate?: string | null;
    taxFreeAmount?: number | null;
}
