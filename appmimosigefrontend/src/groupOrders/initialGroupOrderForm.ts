//initialGroupOrderForm.ts

import type { IGroupOrder, IGroupOrderRequest } from "../redux/types/groupOrdersTypes";
import {
    groupFormToRequest,
    type IStudentFormRow,
    type ITeacherFormRow,
    newStudentRow,
    newTeacherRow,
} from "../groups/groupForm";
import {
    overlappingDayTimePlaceKeys,
    overlappingStudentKeys,
    overlappingTeacherKeys,
} from "../groups/groupOverlaps";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { groupFirstActiveDay } from "./groupActivity";
import type { IGroupOrderForm } from "./groupOrderForm";
import { GroupOrderType } from "./groupOrderTypes";

//საწყისი ბრძანება (0, D196): ჯგუფის ველები, გაუქმების თარიღი და ჯგუფის ყველა სტრიქონი თავისი თარიღებით, დასრულებულიც,
//ჯგუფის რედაქტორის ფორმის სტრიქონებით (groups/groupForm). მოსწავლის 4 კვირის საათები ხაზში ინახება და ხელით იცვლება:
//ფორმულით მხოლოდ სხვა ბრძანებების სტრიქონები ითვლება (სერვერის GroupOrderStudentLine.ToInitialRow)

//key groupForm-ის მთვლელიდან, რომ ჩანართში დამატებულ სტრიქონს არ დაემთხვეს
export function initialTeacherRows(order: IGroupOrder): ITeacherFormRow[] {
    return order.teachers.map((t) => ({
        ...newTeacherRow(""),
        id: t.id,
        teacherContractId: t.teacherContractId.toString(),
        salarySchemaId: t.salarySchemaId.toString(),
        startDate: toDateInputValue(t.startDate),
        endDate: toDateInputValue(t.endDate),
    }));
}

export function initialStudentRows(order: IGroupOrder): IStudentFormRow[] {
    return order.students.map((s) => ({
        ...newStudentRow(""),
        id: s.id,
        studentContractId: s.studentContractId.toString(),
        studentContractName: s.studentContractName,
        fourWeekHours: s.fourWeekHours?.toString() ?? "",
        fourWeekFee: s.fourWeekFee?.toString() ?? "",
        oneHourFee: s.oneHourFee?.toString() ?? "",
        hoursCoefficient: s.hoursCoefficient?.toString() ?? "",
        startDate: toDateInputValue(s.startDate),
        endDate: toDateInputValue(s.endDate),
        note: s.note ?? "",
    }));
}

//ჯგუფის პირველი მოქმედი დღე ფორმის სტრიქონებითა და გაუქმების თარიღით; null, თუ ჯგუფი არცერთ დღეს არ არის მოქმედი
export function initialGroupFirstActiveDay(form: IGroupOrderForm): string | null {
    return groupFirstActiveDay({
        teachers: form.initialTeachers,
        students: form.initialStudents,
        dayTimePlaces: form.dayTimePlaces,
        voidDate: form.voidDate,
    });
}

//საწყისი ბრძანების თარიღი ჯგუფის პირველი მოქმედი დღეა (D196) და სტრიქონებიდან ითვლება (D222). თუ ჯგუფი არცერთ დღეს
//არ არის მოქმედი, ბრძანების თარიღი რჩება
export function initialOrderDate(form: IGroupOrderForm): string {
    return initialGroupFirstActiveDay(form) ?? form.orderDate;
}

export interface IInitialOrderOverlaps {
    teachers: Set<number>;
    students: Set<number>;
    dayTimePlaces: Set<number>;
}

//გადამფარავი სტრიქონები, როგორც ჯგუფის რედაქტორში: ერთ დღეს ორი მასწავლებელი, ერთ კვირის დღეზე ორი განრიგი, ერთი
//მოსწავლე ერთ დღეს ორჯერ (გენერატორის შეცდომები 5 და 7, D64). ასეთ ბრძანებას სერვერიც უარყოფს (D55)
export function initialOrderOverlaps(form: IGroupOrderForm): IInitialOrderOverlaps {
    return {
        teachers: overlappingTeacherKeys(form.initialTeachers),
        students: overlappingStudentKeys(form.initialStudents),
        dayTimePlaces: overlappingDayTimePlaceKeys(form.dayTimePlaces),
    };
}

export function hasInitialOrderOverlaps(overlaps: IInitialOrderOverlaps): boolean {
    return overlaps.teachers.size > 0 || overlaps.students.size > 0 || overlaps.dayTimePlaces.size > 0;
}

//საწყისი ბრძანების მოთხოვნა: ჯგუფის ველები, გაუქმების თარიღი და სტრიქონები თარიღებითა და მოსწავლის საათებით, როგორც
//ჯგუფის რედაქტორი აგზავნის (groupFormToRequest). ჯგუფი მოთხოვნაში არ არის: მას სერვერი იცნობს (GroupOrderRequestValidator)
export function initialOrderRequest(form: IGroupOrderForm): IGroupOrderRequest {
    const group = groupFormToRequest({
        academicYearId: form.academicYearId,
        groupCode: form.groupCode,
        courseId: form.courseId,
        groupSizeId: form.groupSizeId,
        studentStatusId: form.studentStatusId,
        voidDate: form.voidDate,
        teachers: form.initialTeachers,
        students: form.initialStudents,
        dayTimePlaces: form.dayTimePlaces,
    });
    return {
        orderType: GroupOrderType.Initial,
        orderDate: initialOrderDate(form),
        groupId: null,
        targetGroupId: null,
        academicYearId: group.academicYearId,
        groupCode: group.groupCode,
        courseId: group.courseId,
        groupSizeId: group.groupSizeId,
        studentStatusId: group.studentStatusId,
        voidDate: group.voidDate,
        teachers: group.teachers,
        students: group.students,
        dayTimePlaces: group.dayTimePlaces,
    };
}
