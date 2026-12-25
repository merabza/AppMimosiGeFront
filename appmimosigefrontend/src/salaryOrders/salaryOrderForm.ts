//salaryOrderForm.ts

import type {
    ISalaryOrder,
    ISalaryOrderAssignmentLookup,
    ISalaryOrderEmployee,
    ISalaryOrderRequest,
    ISalaryOrderRow,
} from "../redux/types/salaryOrdersTypes";
import { formatDate, toDateInputValue } from "../studentContracts/dateFormat";
import { netBaseOfGross, type ISalaryOrderAmounts } from "./salaryOrderAmounts";
import { SalaryOrderType } from "./salaryOrderType";
import { defaultWorkingWeekDayIds } from "./weekDays";

//ბრძანების ფორმა: ველები ტექსტად, როგორც <select>/<input>-ში; თარიღი "YYYY-MM-DD". netBase „თანხაა“ (0.8 ×
//დარიცხული), მხოლოდ ფორმაში
export interface ISalaryOrderForm {
    orderType: number;
    orderDate: string;
    teacherContractId: string;
    salaryPartTypeId: string;
    assignmentOrderId: string;
    grossAmount: string;
    netBase: string;
    pension2: string;
    incomeTax: string;
    netAmount: string;
    workingWeekDayIds: number[];
}

export type SalaryOrderAmountsForm = Pick<
    ISalaryOrderForm,
    "grossAmount" | "netBase" | "pension2" | "incomeTax" | "netAmount"
>;

export function newSalaryOrderForm(orderType: number): ISalaryOrderForm {
    return {
        orderType,
        orderDate: "",
        teacherContractId: "",
        salaryPartTypeId: "",
        assignmentOrderId: "",
        grossAmount: "",
        netBase: "",
        pension2: "",
        incomeTax: "",
        netAmount: "",
        workingWeekDayIds: defaultWorkingWeekDayIds,
    };
}

function amountText(value: number | null): string {
    return value === null ? "" : value.toFixed(2);
}

export function amountsToForm(amounts: ISalaryOrderAmounts): SalaryOrderAmountsForm {
    return {
        grossAmount: amountText(amounts.grossAmount),
        netBase: amountText(amounts.netBase),
        pension2: amountText(amounts.pension2),
        incomeTax: amountText(amounts.incomeTax),
        netAmount: amountText(amounts.netAmount),
    };
}

export function salaryOrderToForm(order: ISalaryOrder): ISalaryOrderForm {
    return {
        orderType: order.orderType,
        orderDate: toDateInputValue(order.orderDate),
        teacherContractId: String(order.teacherContractId),
        salaryPartTypeId: order.salaryPartTypeId === null ? "" : String(order.salaryPartTypeId),
        assignmentOrderId: order.assignmentOrderId === null ? "" : String(order.assignmentOrderId),
        grossAmount: amountText(order.grossAmount),
        netBase: amountText(order.grossAmount === null ? null : netBaseOfGross(order.grossAmount)),
        pension2: amountText(order.pension2),
        incomeTax: amountText(order.incomeTax),
        netAmount: amountText(order.netAmount),
        workingWeekDayIds: order.workingWeekDayIds.length > 0 ? order.workingWeekDayIds : defaultWorkingWeekDayIds,
    };
}

//დანიშვნა თანამშრომელს, ხელფასის სახეს, დარიცხულს (დანარჩენ თანხებს სერვერი თავად ითვლის) და სამუშაო კვირის დღეებს
//აგზავნის, მოხსნა მხოლოდ დანიშვნას
export function salaryOrderFormToRequest(form: ISalaryOrderForm): ISalaryOrderRequest {
    const assignment = form.orderType === SalaryOrderType.Assignment;
    return {
        orderType: form.orderType,
        orderDate: form.orderDate,
        teacherContractId: assignment ? Number(form.teacherContractId) : null,
        salaryPartTypeId: assignment ? Number(form.salaryPartTypeId) : null,
        grossAmount: assignment ? Number(form.grossAmount) : null,
        workingWeekDayIds: assignment ? form.workingWeekDayIds : null,
        assignmentOrderId: assignment ? null : Number(form.assignmentOrderId),
    };
}

//შესანახად სავალდებულო ველები შევსებულია, დანიშვნის დარიცხული დადებითია და ერთი სამუშაო დღე მაინც მონიშნულია
export function isSalaryOrderFormComplete(form: ISalaryOrderForm): boolean {
    if (form.orderDate === "") return false;
    if (form.orderType === SalaryOrderType.Removal) return form.assignmentOrderId !== "";
    return (
        form.teacherContractId !== "" &&
        form.salaryPartTypeId !== "" &&
        Number(form.grossAmount) > 0 &&
        form.workingWeekDayIds.length > 0
    );
}

//ბრძანებით ხელფასი ინდ. მეწარმის გარდა ყველას ენიშნება (სერვერი მას უარყოფს)
export function assignableEmployees(employees: ISalaryOrderEmployee[]): ISalaryOrderEmployee[] {
    return employees.filter((employee) => !employee.indEnt);
}

//მოსახსნელი დანიშვნები: ჯერ მოუხსნელი და, შეცვლისას, ამავე ბრძანებით მოხსნილი
export function removableAssignments(
    assignments: ISalaryOrderAssignmentLookup[],
    removalOrderId: number | null
): ISalaryOrderAssignmentLookup[] {
    return assignments.filter((a) => a.removalOrderId === null || a.removalOrderId === removalOrderId);
}

export function assignmentOptionText(assignment: ISalaryOrderAssignmentLookup): string {
    return [
        `№ ${assignment.number}`,
        assignment.employeeName,
        assignment.salaryPartTypeName ?? "",
        assignment.grossAmount.toFixed(2),
        `${formatDate(assignment.orderDate)}-დან`,
    ].join(", ");
}

//სიის შენიშვნა: მოხსნა მის დანიშვნას ასახელებს, მოხსნილი დანიშვნა თავის მოხსნას, გაცემული ხელფასი ბრძანებას კეტავს
export function salaryOrderNote(row: ISalaryOrderRow): string {
    const notes: string[] = [];
    if (row.orderType === SalaryOrderType.Removal) notes.push(`მოხსნილია დანიშვნა № ${row.assignmentNumber ?? ""}`);
    else if (row.removalNumber !== null)
        notes.push(`მოხსნილია ${formatDate(row.removalDate)}-დან (№ ${row.removalNumber})`);
    if (row.isLocked) notes.push("ხელფასი გაცემულია, აღარ იცვლება");
    return notes.join("; ");
}

export function salaryOrderDeleteQuestion(number: string): string {
    return `დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № ${number}? ნომერი თავიდან აღარ გაიცემა`;
}
