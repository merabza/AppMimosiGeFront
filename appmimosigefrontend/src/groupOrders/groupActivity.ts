//groupActivity.ts

//ჯგუფის აქტიურობა (D200), სერვერის GroupActivity-ის მიხედვით: ჯგუფი მოქმედია d დღეს, თუ ის d-ზე გაუქმებული არ არის
//(გაუქმება > d) და მასში d-ს მოქმედებს მასწავლებლის, მოსწავლის და განრიგის თითო სტრიქონი მაინც. სტრიქონის პერიოდი
//[დაწყება, დასრულება)-ია, ცარიელი დასრულება დაუსრულებელს ნიშნავს. თარიღები "YYYY-MM-DD"-ია და სტრიქონებად ედრება

interface IPeriodRow {
    startDate: string;
    endDate: string;
}

export interface IGroupActivityRows {
    teachers: IPeriodRow[];
    students: IPeriodRow[];
    dayTimePlaces: IPeriodRow[];
    //ცარიელი: ჯგუფი არ უქმდება
    voidDate: string;
}

function isRowActiveOn(row: IPeriodRow, day: string): boolean {
    return row.startDate !== "" && row.startDate <= day && (row.endDate === "" || day < row.endDate);
}

function isGroupActiveOn(rows: IGroupActivityRows, day: string): boolean {
    return (
        (rows.voidDate === "" || day < rows.voidDate) &&
        rows.teachers.some((row) => isRowActiveOn(row, day)) &&
        rows.students.some((row) => isRowActiveOn(row, day)) &&
        rows.dayTimePlaces.some((row) => isRowActiveOn(row, day))
    );
}

//ჯგუფის პირველი მოქმედი დღე (D196, GroupActivity.FirstActiveDay); null, თუ ჯგუფი არცერთ დღეს არ არის მოქმედი. ჯგუფი
//მოქმედი მხოლოდ რომელიმე სტრიქონის დაწყების დღეს შეიძლება გახდეს, ამიტომ მხოლოდ ეს დღეები მოწმდება
export function groupFirstActiveDay(rows: IGroupActivityRows): string | null {
    const startDays = [...rows.teachers, ...rows.students, ...rows.dayTimePlaces]
        .map((row) => row.startDate)
        .filter((day) => day !== "")
        .sort();
    return startDays.find((day) => isGroupActiveOn(rows, day)) ?? null;
}
