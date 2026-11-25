//groupOrderForm.ts

import type {
    IGroupOrder,
    IGroupOrderFormLookupsArgs,
    IGroupOrderRequest,
    IGroupOrderStudentRequest,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudent, IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import {
    defaultGroupSizeId,
    type IDayTimePlaceFormRow,
    newDayTimePlaceRow,
} from "../groups/groupForm";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { GroupOrderType } from "./groupOrderTypes";
import {
    afterWeeklyHoursChange,
    type IOrderTariffFields,
    parseFormNumber,
    withDefaultTariff,
} from "./groupOrderTariff";

//ბრძანების ფორმის მდგომარეობა. რიცხვითი, თარიღის და ჩამოსაშლელი ველები სტრიქონებადაა, რომ ცარიელი მნიშვნელობა არ
//დაიკარგოს; თარიღი "YYYY-MM-DD"-ია. ხაზის id 0 ახალს ნიშნავს: შეცვლისას ხაზი თავის id-ს ინარჩუნებს, რომ მისმა
//სტრიქონმაც შეინარჩუნოს. ხაზებს თარიღები არ აქვს: ბრძანების ყველა სტრიქონი მისი თარიღიდან იწყება

//მასწავლებელი (1, 2); კონტრაქტის გარეშე შექმნის ბრძანება დაპაუზდება (D186)
export interface IOrderTeacherLine {
    id: number;
    teacherContractId: string;
    salarySchemaId: string;
}

//მოსწავლე (1, 3, 4, 5); გაყვანის ბრძანება (4) ტარიფს არ აგზავნის. key React-ისთვისაა
export interface IOrderStudentLine extends IOrderTariffFields {
    key: number;
    id: number;
    studentContractId: string;
    studentContractName: string;
    note: string;
}

export interface IGroupOrderForm {
    orderType: number;
    orderDate: string;
    //შექმნის ბრძანებაში ჯგუფის წელი, სხვაში ჯგუფების სიის წელი
    academicYearId: string;
    //2–7; გადაყვანისას "საიდან"
    groupId: string;
    //გადაყვანისას "სად" (5)
    targetGroupId: string;
    //შექმნის ბრძანების ჯგუფის ველები (1)
    groupCode: string;
    courseId: string;
    groupSizeId: string;
    studentStatusId: string;
    teacher: IOrderTeacherLine;
    students: IOrderStudentLine[];
    //შექმნის ბრძანების განრიგი, groups/-ის ფორმის სტრიქონებით; მათი თარიღები არ გამოიყენება
    dayTimePlaces: IDayTimePlaceFormRow[];
    //კვირის საათები, რომლებითაც ხაზების გადასახადი დაითვალა (3, 5: ცნობარებიდან); null: ჯერ არ მოსულა
    linesWeeklyHours: number | null;
}

let nextLineKey = 1;

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function emptyTeacher(): IOrderTeacherLine {
    return { id: 0, teacherContractId: "", salarySchemaId: "" };
}

//ახალი ბრძანება: თარიღი დღეს. groupId (2–10, ჯგუფის გვერდიდან): მისი წელი ჯგუფის მდგომარეობიდან მოვა, ამიტომ წელი
//ცარიელია; შექმნის ბრძანება ჯგუფს თვითონ ქმნის. ჯგუფის ზომა Access-ის ნაგულისხმევია (groupForm)
export function newGroupOrderForm(
    orderType: number,
    today: string,
    academicYearId: number | null,
    groupId: number | null
): IGroupOrderForm {
    const createsGroup = orderType === GroupOrderType.CreateGroup;
    const group = createsGroup ? null : groupId;
    return {
        orderType,
        orderDate: today,
        academicYearId: group === null ? (academicYearId?.toString() ?? "") : "",
        groupId: group?.toString() ?? "",
        targetGroupId: "",
        groupCode: "",
        courseId: "",
        groupSizeId: createsGroup ? defaultGroupSizeId : "",
        studentStatusId: "",
        teacher: emptyTeacher(),
        students: [],
        dayTimePlaces: [],
        linesWeeklyHours: null,
    };
}

export function groupOrderToForm(order: IGroupOrder): IGroupOrderForm {
    const teacher = order.teachers[0];
    return {
        orderType: order.orderType,
        orderDate: toDateInputValue(order.orderDate),
        academicYearId: order.academicYearId.toString(),
        groupId: order.groupId?.toString() ?? "",
        targetGroupId: order.targetGroupId?.toString() ?? "",
        groupCode: order.groupCode ?? "",
        courseId: order.courseId?.toString() ?? "",
        groupSizeId: order.groupSizeId?.toString() ?? "",
        studentStatusId: order.studentStatusId?.toString() ?? "",
        teacher: teacher
            ? {
                  id: teacher.id,
                  teacherContractId: teacher.teacherContractId.toString(),
                  salarySchemaId: teacher.salarySchemaId.toString(),
              }
            : emptyTeacher(),
        students: order.students.map((s) => ({
            key: nextLineKey++,
            id: s.id,
            studentContractId: s.studentContractId.toString(),
            studentContractName: s.studentContractName,
            hoursCoefficient: s.hoursCoefficient?.toString() ?? "",
            oneHourFee: s.oneHourFee?.toString() ?? "",
            fourWeekFee: s.fourWeekFee?.toString() ?? "",
            note: s.note ?? "",
        })),
        //key groupForm-ის მთვლელიდან, რომ განრიგის ჩანართში დამატებულ სტრიქონს არ დაემთხვეს
        dayTimePlaces: order.dayTimePlaces.map((d) => ({
            ...newDayTimePlaceRow(""),
            id: d.id,
            weekDayId: d.weekDayId.toString(),
            lessonStartTimeId: d.lessonStartTimeId.toString(),
            hoursCount: d.hoursCount.toString(),
            roomId: d.roomId.toString(),
        })),
        linesWeeklyHours: null,
    };
}

function studentRequest(line: IOrderStudentLine, withTariff: boolean): IGroupOrderStudentRequest {
    const note = line.note.trim();
    return {
        id: line.id,
        studentContractId: parseFormNumber(line.studentContractId) ?? 0,
        fourWeekHours: null,
        fourWeekFee: withTariff ? parseFormNumber(line.fourWeekFee) : null,
        oneHourFee: withTariff ? parseFormNumber(line.oneHourFee) : null,
        hoursCoefficient: withTariff ? parseFormNumber(line.hoursCoefficient) : null,
        note: note === "" ? null : note,
        startDate: null,
        endDate: null,
    };
}

//მოთხოვნაში მხოლოდ ტიპის ნაწილებია (სერვერის GroupOrderRequestValidator): ჯგუფის ველები და განრიგი 1-ში,
//მასწავლებელი 1-სა და 2-ში, მოსწავლეები 1, 3, 4, 5-ში (4-ში ტარიფის გარეშე), ჯგუფი 2–7-ში, სამიზნე 5-ში. 4 კვირის
//საათებს სერვერი ფორმულით ითვლის (D187). სქემის გარეშე სერვერი კონტრაქტის ძირითად სქემას წერს
export function groupOrderFormToRequest(form: IGroupOrderForm): IGroupOrderRequest {
    const type = form.orderType;
    const createsGroup = type === GroupOrderType.CreateGroup;
    const changesTeacher = createsGroup || type === GroupOrderType.ChangeTeacher;
    const changesStudents =
        createsGroup ||
        type === GroupOrderType.AddStudents ||
        type === GroupOrderType.RemoveStudents ||
        type === GroupOrderType.TransferStudents;
    const groupField = (value: string) => (createsGroup ? parseFormNumber(value) : null);
    return {
        orderType: type,
        orderDate: form.orderDate,
        groupId: createsGroup ? null : parseFormNumber(form.groupId),
        targetGroupId:
            type === GroupOrderType.TransferStudents ? parseFormNumber(form.targetGroupId) : null,
        academicYearId: groupField(form.academicYearId),
        groupCode: createsGroup ? form.groupCode.trim() : null,
        courseId: groupField(form.courseId),
        groupSizeId: groupField(form.groupSizeId),
        studentStatusId: groupField(form.studentStatusId),
        voidDate: null,
        teachers:
            changesTeacher && form.teacher.teacherContractId !== ""
                ? [
                      {
                          id: form.teacher.id,
                          teacherContractId: parseFormNumber(form.teacher.teacherContractId) ?? 0,
                          salarySchemaId: parseFormNumber(form.teacher.salarySchemaId),
                          startDate: null,
                          endDate: null,
                      },
                  ]
                : [],
        students: changesStudents
            ? form.students.map((s) => studentRequest(s, type !== GroupOrderType.RemoveStudents))
            : [],
        dayTimePlaces: createsGroup
            ? form.dayTimePlaces.map((d) => ({
                  id: d.id,
                  weekDayId: parseFormNumber(d.weekDayId) ?? 0,
                  lessonStartTimeId: parseFormNumber(d.lessonStartTimeId) ?? 0,
                  hoursCount: parseFormNumber(d.hoursCount) ?? 0,
                  roomId: parseFormNumber(d.roomId) ?? 0,
                  startDate: null,
                  endDate: null,
              }))
            : [],
    };
}

//რედაქტორის ცნობარების პარამეტრები. შექმნის ბრძანებას სჭირდება სტატუსი (კოდის შეთავაზება) და საგანი და ზომა
//(ნაგულისხმევი ტარიფი); სხვას ჯგუფის მდგომარეობა სწორ თარიღზე. შესაცვლელი ბრძანება (orderId) მდგომარეობაში და კოდის
//შეთავაზებაში არ ითვლება (C3)
export function groupOrderLookupsArgs(
    form: IGroupOrderForm,
    orderId: number | undefined
): IGroupOrderFormLookupsArgs {
    const args: IGroupOrderFormLookupsArgs = {};
    if (form.academicYearId !== "") args.academicYearId = Number(form.academicYearId);
    if (form.orderType === GroupOrderType.CreateGroup) {
        if (form.studentStatusId !== "") args.studentStatusId = Number(form.studentStatusId);
        if (form.courseId !== "" && form.groupSizeId !== "") {
            args.courseId = Number(form.courseId);
            args.groupSizeId = Number(form.groupSizeId);
        }
    } else if (form.groupId !== "" && datePattern.test(form.orderDate)) {
        args.orderDate = form.orderDate;
        args.grpId = Number(form.groupId);
        if (form.orderType === GroupOrderType.TransferStudents && form.targetGroupId !== "")
            args.targetGrpId = Number(form.targetGroupId);
    }
    if (orderId !== undefined) args.orderId = orderId;
    return args;
}

//შექმნის ბრძანება მასწავლებლის ან განრიგის გარეშე დაპაუზებულად ინახება (D186, სერვერის GroupOrderRequestMapper)
export function isCreateOrderPaused(form: IGroupOrderForm): boolean {
    return form.teacher.teacherContractId === "" || form.dayTimePlaces.length === 0;
}

//შექმნის ბრძანების კვირის საათები: მისი განრიგის ყველა სტრიქონი ბრძანების თარიღიდან იწყება
export function scheduleWeeklyHours(rows: IDayTimePlaceFormRow[]): number {
    return rows.reduce((sum, row) => sum + (parseFormNumber(row.hoursCount) ?? 0), 0);
}

//ხაზების კვირის საათები: შექმნის ბრძანებაში საკუთარი განრიგისა, სხვაში ცნობარებიდან (ჯგუფის ან გადაყვანის სამიზნისა)
export function formWeeklyHours(form: IGroupOrderForm): number | null {
    return form.orderType === GroupOrderType.CreateGroup
        ? scheduleWeeklyHours(form.dayTimePlaces)
        : form.linesWeeklyHours;
}

//შექმნის ბრძანების განრიგის ცვლილება: კვირის საათები იცვლება, ამიტომ ხაზების გადასახადიც (D187)
export function withDayTimePlaces(
    form: IGroupOrderForm,
    dayTimePlaces: IDayTimePlaceFormRow[]
): IGroupOrderForm {
    const weeklyHours = scheduleWeeklyHours(dayTimePlaces);
    return {
        ...form,
        dayTimePlaces,
        students:
            weeklyHours === scheduleWeeklyHours(form.dayTimePlaces)
                ? form.students
                : afterWeeklyHoursChange(form.students, weeklyHours),
    };
}

//ცნობარებიდან მოსული კვირის საათები (3, 5). პირველად მოსული საათები ხაზებს არ ცვლის, რომ შენახული ბრძანების
//გადასახადი შენახულივით დარჩეს; შემდეგი ცვლილება (თარიღი, ჯგუფი) ხაზების გადასახადს ახალი საათებით ითვლის
export function withLinesWeeklyHours(form: IGroupOrderForm, weeklyHours: number): IGroupOrderForm {
    if (form.linesWeeklyHours === weeklyHours) return form;
    return {
        ...form,
        linesWeeklyHours: weeklyHours,
        students:
            form.linesWeeklyHours === null
                ? form.students
                : afterWeeklyHoursChange(form.students, weeklyHours),
    };
}

//სასწავლო წლის შეცვლა. შექმნის ბრძანებაში ის ჯგუფის ველია; სხვაში ჯგუფების სიის წელია, ამიტომ ჯგუფი, სამიზნე და
//ხაზები (სხვა წლის კონტრაქტები) სუფთავდება
export function withAcademicYear(form: IGroupOrderForm, academicYearId: string): IGroupOrderForm {
    if (form.orderType === GroupOrderType.CreateGroup) return { ...form, academicYearId };
    return {
        ...form,
        academicYearId,
        groupId: "",
        targetGroupId: "",
        students: [],
        linesWeeklyHours: null,
    };
}

//ჯგუფის შეცვლა (2–7). გაყვანისა და გადაყვანის ხაზები ძველი ჯგუფის მოსწავლეებია, სამიზნე კი ჯგუფის საგანზეა
//დამოკიდებული, ამიტომ სუფთავდება. დამატების (3) ხაზები რჩება: მათი გადასახადი ახალი ჯგუფის საათებით გადაითვლება
export function withGroup(form: IGroupOrderForm, groupId: string): IGroupOrderForm {
    if (form.orderType === GroupOrderType.AddStudents) return { ...form, groupId };
    return { ...form, groupId, targetGroupId: "", students: [], linesWeeklyHours: null };
}

export function newOrderStudentLine(): IOrderStudentLine {
    return {
        key: nextLineKey++,
        id: 0,
        studentContractId: "",
        studentContractName: "",
        hoursCoefficient: "1",
        oneHourFee: "",
        fourWeekFee: "",
        note: "",
    };
}

//კონტრაქტის არჩევა (1, 3): ხაზი კონტრაქტის ნაგულისხმევ ტარიფს იღებს (D187, D218), როგორც groupForm.selectStudentContract
export function selectOrderStudentContract(
    line: IOrderStudentLine,
    contract: IGroupStudentContractLookup | undefined,
    tariffs: IGroupOrderStudentTariff[],
    weeklyHours: number | null
): IOrderStudentLine {
    const selected = {
        ...line,
        studentContractId: contract?.scId.toString() ?? "",
        studentContractName: contract?.name ?? "",
    };
    const tariff = contract && tariffs.find((t) => t.studentContractId === contract.scId);
    return withDefaultTariff(selected, tariff, weeklyHours);
}

//ჯგუფის a-ზე მოქმედი მოსწავლის მონიშვნა (4, 5). შენახული ბრძანების ხაზი თავისი id-ით და მნიშვნელობებით ბრუნდება;
//ახალი ხაზის შენიშვნა მოქმედი სტრიქონისაა (D189), გადაყვანის ტარიფი კი ნაგულისხმევი (D187, D218)
export function checkCurrentStudent(
    form: IGroupOrderForm,
    student: IGroupStudent,
    savedLines: IOrderStudentLine[],
    tariffs: IGroupOrderStudentTariff[]
): IGroupOrderForm {
    const studentContractId = student.studentContractId.toString();
    if (form.students.some((s) => s.studentContractId === studentContractId)) return form;
    const saved = savedLines.find((s) => s.studentContractId === studentContractId);
    const line = saved ?? {
        ...newOrderStudentLine(),
        studentContractId,
        studentContractName: student.studentContractName,
        note: student.note ?? "",
    };
    const withTariff =
        saved === undefined && form.orderType === GroupOrderType.TransferStudents
            ? withDefaultTariff(
                  line,
                  tariffs.find((t) => t.studentContractId === student.studentContractId),
                  form.linesWeeklyHours
              )
            : line;
    return { ...form, students: [...form.students, withTariff] };
}

export function uncheckCurrentStudent(
    form: IGroupOrderForm,
    studentContractId: string
): IGroupOrderForm {
    return {
        ...form,
        students: form.students.filter((s) => s.studentContractId !== studentContractId),
    };
}

//შექმნის ბრძანების განრიგის ერთი კვირის დღე ორჯერ: ყველა სტრიქონი ბრძანების თარიღიდან იწყება, ამიტომ ისინი
//ერთმანეთს ფარავს (D55, გაკვეთილების გენერატორის შეცდომა 7)
export function repeatedWeekDayKeys(rows: IDayTimePlaceFormRow[]): Set<number> {
    const keys = new Set<number>();
    rows.forEach((row) => {
        if (row.weekDayId !== "" && rows.some((r) => r !== row && r.weekDayId === row.weekDayId))
            keys.add(row.key);
    });
    return keys;
}

//დამატების ხაზები (3), რომელთა მოსწავლე ბრძანების თარიღზე ჯგუფში უკვე არის (სერვერი 409-ს აბრუნებს)
export function alreadyInGroupKeys(
    lines: IOrderStudentLine[],
    currentStudents: IGroupStudent[]
): Set<number> {
    return new Set(
        lines
            .filter((line) =>
                currentStudents.some((s) => s.studentContractId.toString() === line.studentContractId)
            )
            .map((line) => line.key)
    );
}
