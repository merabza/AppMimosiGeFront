//groupOrderPrintTestData.ts

import type {
    IGroupOrderPrint,
    IGroupOrderPrintDayTimePlace,
    IGroupOrderPrintStudent,
    IGroupOrderPrintTeacher,
} from "../redux/types/groupOrdersTypes";

export function printTeacher(teacherName: string, salarySchemeName: string): IGroupOrderPrintTeacher {
    return { teacherName, salarySchemeName };
}

export function printDay(
    weekDayName: string,
    lessonStartTime: string,
    hoursCount: number,
    roomName: string
): IGroupOrderPrintDayTimePlace {
    return { weekDayName, lessonStartTime, hoursCount, roomName };
}

// a student line with a tariff and no previous one
export function printStudent(
    studentName: string,
    changes: Partial<IGroupOrderPrintStudent> = {}
): IGroupOrderPrintStudent {
    return {
        studentName,
        fourWeekHours: 12,
        oneHourFee: 5.25,
        fourWeekFee: 63,
        note: null,
        previousFourWeekHours: null,
        previousOneHourFee: null,
        previousFourWeekFee: null,
        ...changes,
    };
}

// order № 26.15 of group 1205, issued on 19.11.2026, from 01.12.2026; no lines
export function groupOrderPrint(orderType: number, changes: Partial<IGroupOrderPrint> = {}): IGroupOrderPrint {
    return {
        id: 21,
        orderType,
        number: "26.15",
        issueDate: "2026-11-19T00:00:00",
        orderDate: "2026-12-01T00:00:00",
        organizationName: "ცოდნის სახლი მიმოსი",
        signerTitle: "დირექტორი",
        signerName: "ნატალია ჭყონია",
        groupCode: "1205",
        targetGroupCode: null,
        academicYearName: "2026-2027",
        courseName: "English",
        groupSizeName: "4-small",
        studentStatusName: "XII",
        teacher: null,
        previousTeacher: null,
        dayTimePlaces: [],
        previousDayTimePlaces: [],
        students: [],
        ...changes,
    };
}
