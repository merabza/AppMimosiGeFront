//holidaysTypes.ts

//სააღდგომო დღე. isAdded: ახლა დაემატა; false: ეს თარიღი უქმე დღეებში უკვე იყო
export interface IEasterDay {
    date: string;
    name: string;
    isAdded: boolean;
}

export interface IEasterDays {
    year: number;
    days: IEasterDay[];
}
