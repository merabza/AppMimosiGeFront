//salaryMonthKind.ts

//რომელი თვის ხელფასი ერიცხება დარიცხვის რიცხვში (backend-ის ESalaryMonthKind)
export const SalaryMonthKind = {
    Previous: 1,
    Current: 2,
} as const;

export const salaryMonthKinds: { id: number; name: string }[] = [
    { id: SalaryMonthKind.Previous, name: "წინა თვე" },
    { id: SalaryMonthKind.Current, name: "მიმდინარე თვე" },
];

export function salaryMonthKindName(monthKind: number): string {
    return salaryMonthKinds.find(({ id }) => id === monthKind)?.name ?? "";
}
