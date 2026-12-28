//salaryOrderType.ts

//ხელფასის ბრძანების სახე (D223), backend-ის ESalaryOrderType
export const SalaryOrderType = {
    Assignment: 1,
    Removal: 2,
    TuitionDeduction: 3,
    TaxFreeMinimum: 4,
    TaxFreeMinimumCancellation: 5,
} as const;

//დაუბეგრავი მინიმუმი ან მისი გაუქმება (AppMimosiGe#17)
export function isTaxFreeOrderType(orderType: number): boolean {
    return orderType === SalaryOrderType.TaxFreeMinimum || orderType === SalaryOrderType.TaxFreeMinimumCancellation;
}

export function salaryOrderTypeName(orderType: number): string {
    if (orderType === SalaryOrderType.TuitionDeduction) return "სწავლის საფასური";
    if (orderType === SalaryOrderType.TaxFreeMinimum) return "დაუბეგრავი მინიმუმი";
    if (orderType === SalaryOrderType.TaxFreeMinimumCancellation) return "დაუბეგრავი მინიმუმის გაუქმება";
    return orderType === SalaryOrderType.Removal ? "მოხსნა" : "დანიშვნა";
}

//რედაქტორის სათაური
export function salaryOrderTitle(orderType: number): string {
    if (orderType === SalaryOrderType.TuitionDeduction) return "სწავლის საფასურის ხელფასიდან დაკავების ბრძანება";
    if (orderType === SalaryOrderType.TaxFreeMinimum) return "დაუბეგრავი მინიმუმის ბრძანება";
    if (orderType === SalaryOrderType.TaxFreeMinimumCancellation) return "დაუბეგრავი მინიმუმის გაუქმების ბრძანება";
    return orderType === SalaryOrderType.Removal ? "ხელფასის მოხსნის ბრძანება" : "ხელფასის დანიშვნის ბრძანება";
}
