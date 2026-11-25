//groupOrderEditTestData.ts

import type {
    IGroupOrder,
    IGroupOrderFormLookups,
    IGroupOrderGroupLookup,
    IGroupOrderGroupState,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudent, IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import { dayAfter } from "../groups/groupForm";
import { todayDateInputValue } from "../studentContracts/dateFormat";

// the order editor's data: dates around today, since the editor compares the order date with today (D184)

export const today = todayDateInputValue();

export function addDays(date: string, days: number): string {
    const [year, month, day] = date.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export const nextWeek = addDays(today, 7);
export const yesterday = addDays(today, -1);
export const tomorrow = dayAfter(today)!;

// the first day after today on the week day (1 = Monday … 7 = Sunday), for the schedule orders' week day rule (D188)
export function nextWeekDay(weekDayId: number): string {
    for (let days = 1; ; days++) {
        const date = addDays(today, days);
        const [year, month, day] = date.split("-").map(Number);
        if (((new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7) + 1 === weekDayId) return date;
    }
}

// the lookups without parameters: the lists and the current year
export const baseLookups: IGroupOrderFormLookups = {
    currentAcademicYearId: 11,
    academicYears: [
        { id: 10, name: "2025-2026" },
        { id: 11, name: "2026-2027" },
    ],
    courses: [
        { id: 3, name: "English" },
        { id: 4, name: "Math" },
    ],
    groupSizes: [
        { id: 2, name: "4-Four" },
        { id: 4, name: "4-small" },
    ],
    studentStatuses: [
        { id: 2, name: "XII" },
        { id: 5, name: "Adult" },
    ],
    teacherContracts: [
        { id: 5, name: "Alpha Ann / T3.01", salarySchemaByHoursId: 8 },
        { id: 6, name: "Beta Bob / T3.02", salarySchemaByHoursId: 11 },
    ],
    salarySchemes: [
        { id: 8, name: "10.00-12.50" },
        { id: 11, name: "8.00-10.00" },
    ],
    weekDays: [
        { id: 1, name: "ორშაბათი" },
        { id: 2, name: "სამშაბათი" },
        { id: 3, name: "ოთხშაბათი" },
    ],
    lessonStartTimes: [
        { id: 17, name: "16:00" },
        { id: 19, name: "17:00" },
    ],
    rooms: [
        { id: 1, name: "1" },
        { id: 2, name: "2" },
    ],
    groups: [],
    studentContracts: [],
    studentTariffs: [],
    group: null,
    targetGroup: null,
    suggestedGroupCode: null,
};

function groupLookup(
    grpId: number,
    groupCode: string,
    changes: Partial<IGroupOrderGroupLookup> = {}
): IGroupOrderGroupLookup {
    return {
        grpId,
        groupCode,
        academicYearId: 11,
        courseId: 3,
        groupSizeId: 4,
        voidDate: null,
        canHaveOrders: true,
        ...changes,
    };
}

// year 11: 1201 and 1202 are English, 1203 Math, 1204 has no order 0 or 1 (D202), 1205 is closed
export const yearGroups: IGroupOrderGroupLookup[] = [
    groupLookup(5, "1201"),
    groupLookup(6, "1202", { groupSizeId: 2 }),
    groupLookup(7, "1203", { courseId: 4 }),
    groupLookup(8, "1204", { canHaveOrders: false }),
    groupLookup(9, "1205", { voidDate: `${today}T00:00:00` }),
];

export const studentContracts: IGroupStudentContractLookup[] = [
    {
        scId: 20,
        name: "Gamma Gia / 6.001",
        tariffs: [{ id: 1, courseId: 3, groupSizeId: 4, fourWeekHours: 12, fourWeekFee: 72, oneHourFee: 6 }],
    },
    {
        scId: 21,
        name: "Delta Dan / 6.002",
        tariffs: [{ id: 2, courseId: 3, groupSizeId: 2, fourWeekHours: 8, fourWeekFee: 80, oneHourFee: 10 }],
    },
    { scId: 22, name: "Eta Eka / 6.003", tariffs: [] },
];

function tariff(
    studentContractId: number,
    fourWeekHours: number,
    fourWeekFee: number,
    oneHourFee: number,
    hoursCoefficient = 1
): IGroupOrderStudentTariff {
    return { studentContractId, fourWeekHours, fourWeekFee, oneHourFee, hoursCoefficient };
}

export const groupStudent: IGroupStudent = {
    id: 200,
    studentContractId: 20,
    studentContractName: "Gamma Gia / 6.001",
    fourWeekHours: 12,
    fourWeekFee: 70,
    oneHourFee: 5.8333,
    hoursCoefficient: 1,
    startDate: "2026-09-01T00:00:00",
    endDate: null,
    note: "old note",
};

// 1201 on the order date: teacher 5, student 20, 3 weekly hours
export const group1201: IGroupOrderGroupState = {
    grpId: 5,
    groupCode: "1201",
    academicYearId: 11,
    courseId: 3,
    groupSizeId: 4,
    studentStatusId: 2,
    voidDate: null,
    startDate: "2026-09-01T00:00:00",
    isActive: true,
    canHaveOrders: true,
    weeklyHours: 3,
    teachers: [
        { id: 100, teacherContractId: 5, salarySchemaId: 8, startDate: "2026-09-01T00:00:00", endDate: null },
    ],
    students: [groupStudent],
    dayTimePlaces: [
        {
            id: 300,
            weekDayId: 1,
            lessonStartTimeId: 19,
            hoursCount: 1.5,
            roomId: 1,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
        {
            id: 301,
            weekDayId: 3,
            lessonStartTimeId: 17,
            hoursCount: 1.5,
            roomId: 2,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
    ],
};

// 1202 on the order date: teacher 6, student 21, 2 weekly hours
export const group1202: IGroupOrderGroupState = {
    ...group1201,
    grpId: 6,
    groupCode: "1202",
    groupSizeId: 2,
    weeklyHours: 2,
    teachers: [
        { id: 101, teacherContractId: 6, salarySchemaId: 11, startDate: "2026-09-01T00:00:00", endDate: null },
    ],
    students: [
        { ...groupStudent, id: 201, studentContractId: 21, studentContractName: "Delta Dan / 6.002", note: null },
    ],
    dayTimePlaces: [{ ...group1201.dayTimePlaces[0], id: 302, hoursCount: 2 }],
};

const groupStates: Record<string, IGroupOrderGroupState> = { 5: group1201, 6: group1202 };

// the lookups the server returns for a formlookups request (C3): the year's groups and contracts, the groups' state,
// the default tariffs (D218) and the code suggestion (D186)
export function editLookupsFor(url: string): IGroupOrderFormLookups {
    const params = new URL(url).searchParams;
    const year = params.get("academicYearId");
    const grpId = params.get("grpId");
    const targetGrpId = params.get("targetGrpId");
    const group = grpId ? (groupStates[grpId] ?? null) : null;
    const target = targetGrpId ? (groupStates[targetGrpId] ?? null) : null;
    const isYear11 = year === "11";
    let studentTariffs: IGroupOrderStudentTariff[] = [];
    if (isYear11 && target)
        //the target's detail, the source's row for a student without one
        studentTariffs = [tariff(20, 12, 70, 5.8333), tariff(21, 8, 80, 10)];
    else if (isYear11 && group) studentTariffs = [tariff(20, 12, 72, 6)];
    else if (isYear11 && params.get("courseId") === "3" && params.get("groupSizeId") === "4")
        studentTariffs = [tariff(20, 12, 72, 6)];
    return {
        ...baseLookups,
        groups: isYear11 ? yearGroups : [],
        studentContracts: isYear11 ? studentContracts : [],
        studentTariffs,
        group,
        targetGroup: target,
        suggestedGroupCode: isYear11 && params.get("studentStatusId") === "2" ? "1203" : null,
    };
}

export function groupOrder(changes: Partial<IGroupOrder> = {}): IGroupOrder {
    return {
        id: 31,
        orderType: 3,
        number: "26.15",
        issueDate: `${today}T00:00:00`,
        orderDate: `${nextWeek}T00:00:00`,
        isPaused: false,
        academicYearId: 11,
        groupId: 5,
        targetGroupId: null,
        groupCode: null,
        courseId: null,
        groupSizeId: null,
        studentStatusId: null,
        voidDate: null,
        organizationName: "ცოდნის სახლი მიმოსი",
        signerTitle: "დირექტორი",
        signerName: "signer",
        createdByUserName: "manager",
        createdAt: `${today}T10:00:00`,
        changedByUserName: null,
        changedAt: null,
        teachers: [],
        students: [
            {
                id: 41,
                studentContractId: 22,
                studentContractName: "Eta Eka / 6.003",
                fourWeekHours: 12,
                fourWeekFee: 60,
                oneHourFee: 5,
                hoursCoefficient: 1,
                note: "trial",
                startDate: null,
                endDate: null,
            },
        ],
        dayTimePlaces: [],
        ...changes,
    };
}

// an active create order of group 1206 (id 12)
export const createOrder: IGroupOrder = groupOrder({
    id: 33,
    orderType: 1,
    number: "26.16",
    groupId: 12,
    groupCode: "1206",
    courseId: 3,
    groupSizeId: 4,
    studentStatusId: 2,
    teachers: [{ id: 51, teacherContractId: 5, salarySchemaId: 8, startDate: null, endDate: null }],
    students: [
        {
            id: 52,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 8,
            fourWeekFee: 48,
            oneHourFee: 6,
            hoursCoefficient: 1,
            note: null,
            startDate: null,
            endDate: null,
        },
    ],
    dayTimePlaces: [
        { id: 53, weekDayId: 1, lessonStartTimeId: 17, hoursCount: 2, roomId: 1, startDate: null, endDate: null },
    ],
});

// the initial order of 1201 (D196): every row with its dates, a finished teacher row too; the students' hours are stored
export const initialOrder: IGroupOrder = groupOrder({
    id: 30,
    orderType: 0,
    number: null,
    issueDate: null,
    orderDate: "2026-09-01T00:00:00",
    groupCode: "1201",
    courseId: 3,
    groupSizeId: 4,
    studentStatusId: 2,
    organizationName: null,
    signerTitle: null,
    signerName: null,
    createdByUserName: "admin",
    teachers: [
        { id: 61, teacherContractId: 6, salarySchemaId: 11, startDate: "2026-09-01T00:00:00", endDate: "2026-10-01T00:00:00" },
        { id: 62, teacherContractId: 5, salarySchemaId: 8, startDate: "2026-10-01T00:00:00", endDate: null },
    ],
    students: [
        {
            id: 63,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 12,
            fourWeekFee: 70,
            oneHourFee: 5.8333,
            hoursCoefficient: 1,
            note: "old note",
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
    ],
    dayTimePlaces: [
        {
            id: 64,
            weekDayId: 1,
            lessonStartTimeId: 19,
            hoursCount: 1.5,
            roomId: 1,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
        {
            id: 65,
            weekDayId: 3,
            lessonStartTimeId: 17,
            hoursCount: 1.5,
            roomId: 2,
            startDate: "2026-09-01T00:00:00",
            endDate: null,
        },
    ],
});

// a schedule change of 1201 on a Monday: Wednesday's lesson moves to 17:00
export const scheduleOrder: IGroupOrder = groupOrder({
    id: 36,
    orderType: 6,
    number: "26.18",
    orderDate: `${nextWeekDay(1)}T00:00:00`,
    students: [],
    dayTimePlaces: [
        { id: 71, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 1, startDate: null, endDate: null },
        { id: 72, weekDayId: 3, lessonStartTimeId: 19, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
    ],
});

// a fee change of student 20 in 1201
export const feesOrder: IGroupOrder = groupOrder({
    id: 38,
    orderType: 8,
    number: "26.19",
    students: [
        {
            id: 81,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 12,
            fourWeekFee: 72,
            oneHourFee: 6,
            hoursCoefficient: 1,
            note: "new price",
            startDate: null,
            endDate: null,
        },
    ],
});

// a weekly hours change of 1201 on a Monday: Monday's lesson is 2.5 hours, so the week has 4
export const hoursOrder: IGroupOrder = groupOrder({
    id: 40,
    orderType: 10,
    number: "26.21",
    orderDate: `${nextWeekDay(1)}T00:00:00`,
    students: [
        {
            id: 91,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: 16,
            fourWeekFee: 93.3328,
            oneHourFee: 5.8333,
            hoursCoefficient: 1,
            note: "old note",
            startDate: null,
            endDate: null,
        },
    ],
    dayTimePlaces: [
        { id: 92, weekDayId: 1, lessonStartTimeId: 19, hoursCount: 2.5, roomId: 1, startDate: null, endDate: null },
        { id: 93, weekDayId: 3, lessonStartTimeId: 17, hoursCount: 1.5, roomId: 2, startDate: null, endDate: null },
    ],
});

// a removal of student 20 from 1201
export const removeOrder: IGroupOrder = groupOrder({
    id: 32,
    orderType: 4,
    number: "26.17",
    students: [
        {
            id: 42,
            studentContractId: 20,
            studentContractName: "Gamma Gia / 6.001",
            fourWeekHours: null,
            fourWeekFee: null,
            oneHourFee: null,
            hoursCoefficient: null,
            note: "moves away",
            startDate: null,
            endDate: null,
        },
    ],
});
