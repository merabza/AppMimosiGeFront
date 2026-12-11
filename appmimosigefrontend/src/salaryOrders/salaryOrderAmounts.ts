//salaryOrderAmounts.ts

//ხელფასის ბრძანების თანხები უწყისის ფორმულებით (D225, backend-ის SalaryOrderAmounts). უწყისის „მთლიანი ნამუშევარი“
//N = 0.8 × დარიცხული; საპენსიოში ჩართულისთვის საპენსიო 2% = 0.025 N, საშემოსავლო 0.245 N, ხელზე 0.98 N, სხვებისთვის
//საშემოსავლო N/4, ხელზე N. რომელი თანხაც არ უნდა შეიყვანონ, N ზემოთ მრგვალდება უწყისის ბადეზე (საპენსიოში
//ჩართულისთვის 2 ლარის, სხვებისთვის 0.04 ლარის ჯერადი), რომ უწყისმა ბრძანების თანხა ზუსტად გადაიხადოს. ანგარიში
//მთელ თეთრებშია: ორი მთელის გაყოფა ზუსტად მრგვალდება, ამიტომ ათწილადის ცდომილება N-ს ზედმეტ ნაბიჯზე ვერ აიყვანს.
//თავად N ფორმაში „თანხაა“ (netBase): თანხა, საპენსიო რომ არ ყოფილიყო, ანუ უწყისის მდგენელის თანხა სრულ თვეში. ის
//დარიცხულიდან ითვლება და არ ინახება

export type SalaryAmountField = "grossAmount" | "netBase" | "pension2" | "incomeTax" | "netAmount";

export interface ISalaryOrderAmounts {
    grossAmount: number;
    netBase: number;
    pension2: number;
    incomeTax: number;
    netAmount: number;
}

function toTetri(value: number): number {
    return Math.round(value * 100);
}

//N-ის ბადის ნაბიჯი თეთრებში
function gridStep(pensionScheme: boolean): number {
    return pensionScheme ? 200 : 4;
}

//numerator / denominator ზემოთ ბადის ნაბიჯამდე
function roundUpToGrid(numerator: number, denominator: number, step: number): number {
    return Math.ceil(numerator / (denominator * step)) * step;
}

//N თეთრებში შეყვანილი თანხიდან, ზემოთ ბადეზე; null: საპენსიოს გარეშე საპენსიოდან N არ ითვლება
export function netBaseFrom(field: SalaryAmountField, value: number, pensionScheme: boolean): number | null {
    const tetri = toTetri(value);
    const step = gridStep(pensionScheme);
    switch (field) {
        case "grossAmount":
            return roundUpToGrid(tetri * 4, 5, step);
        case "netBase":
            return roundUpToGrid(tetri, 1, step);
        case "netAmount":
            return pensionScheme ? roundUpToGrid(tetri * 50, 49, step) : roundUpToGrid(tetri, 1, step);
        case "incomeTax":
            return pensionScheme ? roundUpToGrid(tetri * 200, 49, step) : roundUpToGrid(tetri * 4, 1, step);
        case "pension2":
            return pensionScheme ? roundUpToGrid(tetri * 40, 1, step) : null;
    }
}

//ხუთივე თანხა ბადეზე მდგომი N-იდან (თეთრებში): ყველა გაყოფა მთელ თეთრს იძლევა
export function amountsFromNetBase(netBase: number, pensionScheme: boolean): ISalaryOrderAmounts {
    const gross = (netBase * 5) / 4;
    const pension2 = pensionScheme ? netBase / 40 : 0;
    const incomeTax = pensionScheme ? (netBase * 49) / 200 : netBase / 4;
    const net = pensionScheme ? (netBase * 49) / 50 : netBase;
    return {
        grossAmount: gross / 100,
        netBase: netBase / 100,
        pension2: pension2 / 100,
        incomeTax: incomeTax / 100,
        netAmount: net / 100,
    };
}

//შენახული ბრძანების „თანხა“ დარიცხულიდან, დამრგვალების გარეშე: ბადე საპენსიოში ჩართულობაზეა დამოკიდებული, ის კი
//ბრძანების შენახვის შემდეგ შეიძლება შეიცვალოს
export function netBaseOfGross(grossAmount: number): number {
    return (toTetri(grossAmount) * 4) / 5 / 100;
}

//ერთი შეყვანილი თანხიდან ხუთივე; null: თანხა არ ითვლება (ცარიელი, არარიცხვი, არადადებითი, ან საპენსიოში
//ჩაურთველის საპენსიო)
export function salaryOrderAmounts(
    field: SalaryAmountField,
    value: string,
    pensionScheme: boolean
): ISalaryOrderAmounts | null {
    const number = Number(value);
    if (value.trim() === "" || !Number.isFinite(number) || number <= 0) return null;
    const netBase = netBaseFrom(field, number, pensionScheme);
    return netBase === null || netBase <= 0 ? null : amountsFromNetBase(netBase, pensionScheme);
}
