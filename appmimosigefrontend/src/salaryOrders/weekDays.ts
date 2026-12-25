//weekDays.ts

//კვირის დღეები WeekDays ცხრილის id-ებით
export const weekDays: { id: number; name: string }[] = [
    { id: 1, name: "ორშაბათი" },
    { id: 2, name: "სამშაბათი" },
    { id: 3, name: "ოთხშაბათი" },
    { id: 4, name: "ხუთშაბათი" },
    { id: 5, name: "პარასკევი" },
    { id: 6, name: "შაბათი" },
    { id: 7, name: "კვირა" },
];

//ახალ დანიშვნაში შაბათ-კვირის გარდა ყველა დღე მონიშნულია. დღეების შემოღებამდე გამოცემული დანიშვნაც ამ დღეებით ითვლება
//(სერვერის WorkingDays.DefaultWeekDayIds)
export const defaultWorkingWeekDayIds: number[] = [1, 2, 3, 4, 5];

//დღის მონიშვნა ან მოხსნა; შედეგი კვირის რიგითაა
export function toggleWeekDay(weekDayIds: number[], weekDayId: number, checked: boolean): number[] {
    return weekDays
        .map(({ id }) => id)
        .filter((id) => (id === weekDayId ? checked : weekDayIds.includes(id)));
}

//"ორშაბათი, სამშაბათი", კვირის რიგით
export function weekDayNames(weekDayIds: number[]): string {
    return weekDays
        .filter(({ id }) => weekDayIds.includes(id))
        .map(({ name }) => name)
        .join(", ");
}
