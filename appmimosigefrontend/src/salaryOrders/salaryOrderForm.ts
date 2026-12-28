//salaryOrderForm.ts

import type {
    ISalaryOrder,
    ISalaryOrderAssignmentLookup,
    ISalaryOrderEmployee,
    ISalaryOrderRequest,
    ISalaryOrderRow,
    ISalaryOrderStudent,
    ISalaryOrderTuition,
} from "../redux/types/salaryOrdersTypes";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import { formatDate, toDateInputValue } from "../studentContracts/dateFormat";
import { netBaseOfGross, type ISalaryOrderAmounts } from "./salaryOrderAmounts";
import { isTaxFreeOrderType, SalaryOrderType } from "./salaryOrderType";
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
    //სწავლის საფასურის ბრძანება (AppMimosiGe#14); წელი მხოლოდ მოსწავლის ასარჩევადაა
    academicYearId: string;
    studentContractId: string;
    fundingPercent: string;
    endDate: string;
    //დაუბეგრავი მინიმუმის წლიური თანხა (AppMimosiGe#17)
    taxFreeAmount: string;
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
        academicYearId: "",
        studentContractId: "",
        fundingPercent: "",
        endDate: "",
        taxFreeAmount: "",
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
        academicYearId: order.tuition === null ? "" : String(order.tuition.academicYearId),
        studentContractId: order.tuition === null ? "" : String(order.tuition.studentContractId),
        fundingPercent: order.tuition === null ? "" : String(order.tuition.fundingPercent),
        endDate: order.tuition?.endDate ? toDateInputValue(order.tuition.endDate) : "",
        taxFreeAmount: amountText(order.taxFreeAmount),
    };
}

//დანიშვნა თანამშრომელს, ხელფასის სახეს, დარიცხულს (დანარჩენ თანხებს სერვერი თავად ითვლის) და სამუშაო კვირის დღეებს
//აგზავნის, მოხსნა მხოლოდ დანიშვნას, სწავლის საფასურის დაკავება თანამშრომელს, მოსწავლეს, პროცენტს და დასრულებას, დაუბეგრავი მინიმუმი თანამშრომელს და
//თანხას, მისი გაუქმება მხოლოდ თანამშრომელს
export function salaryOrderFormToRequest(form: ISalaryOrderForm): ISalaryOrderRequest {
    if (form.orderType === SalaryOrderType.TuitionDeduction)
        return {
            orderType: form.orderType,
            orderDate: form.orderDate,
            teacherContractId: Number(form.teacherContractId),
            salaryPartTypeId: null,
            grossAmount: null,
            workingWeekDayIds: null,
            assignmentOrderId: null,
            studentContractId: Number(form.studentContractId),
            fundingPercent: Number(form.fundingPercent),
            endDate: form.endDate === "" ? null : form.endDate,
        };
    if (isTaxFreeOrderType(form.orderType))
        return {
            orderType: form.orderType,
            orderDate: form.orderDate,
            teacherContractId: Number(form.teacherContractId),
            salaryPartTypeId: null,
            grossAmount: null,
            workingWeekDayIds: null,
            assignmentOrderId: null,
            taxFreeAmount: form.orderType === SalaryOrderType.TaxFreeMinimum ? Number(form.taxFreeAmount) : null,
        };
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

//0-დან 100-მდე, არაუმეტეს ორი ათწილადით (სერვერის წესი)
export function isFundingPercentValid(value: string): boolean {
    return /^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100;
}

//დადებითი, არაუმეტეს ორი ათწილადით (სერვერის წესი)
export function isTaxFreeAmountValid(value: string): boolean {
    return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0;
}

//შესანახად სავალდებულო ველები შევსებულია, დანიშვნის დარიცხული დადებითია და ერთი სამუშაო დღე მაინც მონიშნულია
export function isSalaryOrderFormComplete(form: ISalaryOrderForm): boolean {
    if (form.orderDate === "") return false;
    if (form.orderType === SalaryOrderType.Removal) return form.assignmentOrderId !== "";
    if (form.orderType === SalaryOrderType.TuitionDeduction)
        return (
            form.teacherContractId !== "" && form.studentContractId !== "" && isFundingPercentValid(form.fundingPercent)
        );
    if (form.orderType === SalaryOrderType.TaxFreeMinimum)
        return form.teacherContractId !== "" && isTaxFreeAmountValid(form.taxFreeAmount);
    if (form.orderType === SalaryOrderType.TaxFreeMinimumCancellation) return form.teacherContractId !== "";
    return (
        form.teacherContractId !== "" &&
        form.salaryPartTypeId !== "" &&
        Number(form.grossAmount) > 0 &&
        form.workingWeekDayIds.length > 0
    );
}

//ბრძანებით ხელფასი და დაუბეგრავი მინიმუმი ინდ. მეწარმის გარდა ყველას ენიშნება (სერვერი მას უარყოფს)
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

//მოსწავლეების კონტრაქტების სასწავლო წლები, ახლიდან ძველისკენ
export function studentAcademicYears(students: ISalaryOrderStudent[]): ILookupItem[] {
    const years = new Map(students.map((student) => [student.academicYearId, student.academicYearName]));
    return Array.from(years, ([id, name]) => ({ id, name })).sort((a, b) => b.name.localeCompare(a.name));
}

export function studentsOfYear(students: ISalaryOrderStudent[], academicYearId: number): ILookupItem[] {
    return students
        .filter((student) => student.academicYearId === academicYearId)
        .map((student) => ({ id: student.id, name: student.name }));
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

function tuitionNote(tuition: ISalaryOrderTuition): string {
    const end = tuition.endDate === null ? "" : `, ${formatDate(tuition.endDate)}-ის ჩათვლით`;
    return `მოსწავლე ${tuition.studentName} / ${tuition.contractNumber}, დაფინანსება ${tuition.fundingPercent}%${end}`;
}

//სიის შენიშვნა: სწავლის საფასურის დაკავება მოსწავლეს ასახელებს, მოხსნა მის დანიშვნას ასახელებს, მოხსნილი დანიშვნა თავის მოხსნას, გაცემული ხელფასი ბრძანებას კეტავს
export function salaryOrderNote(row: ISalaryOrderRow): string {
    const notes: string[] = [];
    if (row.tuition !== null) notes.push(tuitionNote(row.tuition));
    if (row.taxFreeAmount !== null) notes.push(`წელიწადში არ იბეგრება ${row.taxFreeAmount.toFixed(2)} ლარი`);
    if (row.orderType === SalaryOrderType.Removal) notes.push(`მოხსნილია დანიშვნა № ${row.assignmentNumber ?? ""}`);
    else if (row.removalNumber !== null)
        notes.push(`მოხსნილია ${formatDate(row.removalDate)}-დან (№ ${row.removalNumber})`);
    if (row.isLocked) notes.push("ხელფასი გაცემულია, აღარ იცვლება");
    return notes.join("; ");
}

export function salaryOrderDeleteQuestion(number: string): string {
    return `დარწმუნებული ხართ, რომ გსურთ წაშალოთ ბრძანება № ${number}? ნომერი თავიდან აღარ გაიცემა`;
}
