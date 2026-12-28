//salaryOrderType.ts

//ხელფასის ბრძანების სახე (D223), backend-ის ESalaryOrderType
export const SalaryOrderType = {
    Assignment: 1,
    Removal: 2,
    TuitionDeduction: 3,
} as const;

export function salaryOrderTypeName(orderType: number): string {
    if (orderType === SalaryOrderType.TuitionDeduction) return "სწავლის საფასური";
    return orderType === SalaryOrderType.Removal ? "მოხსნა" : "დანიშვნა";
}

//რედაქტორის სათაური
export function salaryOrderTitle(orderType: number): string {
    if (orderType === SalaryOrderType.TuitionDeduction) return "სწავლის საფასურის ხელფასიდან დაკავების ბრძანება";
    return orderType === SalaryOrderType.Removal ? "ხელფასის მოხსნის ბრძანება" : "ხელფასის დანიშვნის ბრძანება";
}
