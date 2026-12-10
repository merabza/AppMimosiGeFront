//salaryOrderType.ts

//ხელფასის ბრძანების სახე (D223), backend-ის ESalaryOrderType
export const SalaryOrderType = {
    Assignment: 1,
    Removal: 2,
} as const;

export function salaryOrderTypeName(orderType: number): string {
    return orderType === SalaryOrderType.Removal ? "მოხსნა" : "დანიშვნა";
}
