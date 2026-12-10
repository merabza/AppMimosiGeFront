//salaryOrdersTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის ხელფასის ბრძანებების ტიპები (JSON camelCase-ითაა); თარიღები
//"YYYY-MM-DDT00:00:00". ბრძანების სახე: 1 დანიშვნა, 2 მოხსნა (D223)

import type { ILookupItem } from "./studentContractsTypes";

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
}

//removalOrderId: დანიშვნის მოხსნა, თუ აქვს (ასეთი დანიშვნა აღარ იცვლება)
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
    removalOrderId: number | null;
    isLocked: boolean;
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

//ხელფასის სახეები: დანამატის ტიპები, ჩატარებული გაკვეთილების ხელფასის გარდა
export interface ISalaryOrderFormLookups {
    employees: ISalaryOrderEmployee[];
    salaryTypes: ILookupItem[];
    assignments: ISalaryOrderAssignmentLookup[];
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
    assignmentNumber: string | null;
    assignmentIssueDate: string | null;
    assignmentOrderDate: string | null;
}

//თარიღი "YYYY-MM-DD"; დანიშვნას თანამშრომელი, ხელფასის სახე და დარიცხული სჭირდება, მოხსნას დანიშვნა
export interface ISalaryOrderRequest {
    orderType: number;
    orderDate: string;
    teacherContractId: number | null;
    salaryPartTypeId: number | null;
    grossAmount: number | null;
    assignmentOrderId: number | null;
}
