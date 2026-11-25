//groupOrderForm.ts

import type {
    IGroupOrder,
    IGroupOrderFormLookupsArgs,
    IGroupOrderGroupState,
    IGroupOrderRequest,
    IGroupOrderStudentRequest,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudent, IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import {
    defaultGroupSizeId,
    type IDayTimePlaceFormRow,
    type IStudentFormRow,
    type ITeacherFormRow,
    newDayTimePlaceRow,
} from "../groups/groupForm";
import { toDateInputValue } from "../studentContracts/dateFormat";
import { GroupOrderType } from "./groupOrderTypes";
import {
    afterWeeklyHoursChange,
    type IOrderTariffFields,
    parseFormNumber,
    rowTariff,
    withDefaultTariff,
} from "./groupOrderTariff";
import { isSameSchedule, scheduleRowsFrom } from "./groupOrderSchedule";
import { initialOrderRequest, initialStudentRows, initialTeacherRows } from "./initialGroupOrderForm";

//ბრძანების ფორმის მდგომარეობა. რიცხვითი, თარიღის და ჩამოსაშლელი ველები სტრიქონებადაა, რომ ცარიელი მნიშვნელობა არ
//დაიკარგოს; თარიღი "YYYY-MM-DD"-ია. ხაზის id 0 ახალს ნიშნავს: შეცვლისას ხაზი თავის id-ს ინარჩუნებს, რომ მისმა
//სტრიქონმაც შეინარჩუნოს. ხაზებს თარიღები მხოლოდ საწყის ბრძანებაში (0) აქვს: სხვა ბრძანების ყველა სტრიქონი მისი
//თარიღიდან იწყება

//მასწავლებელი (1, 2, 9); კონტრაქტის გარეშე შექმნის ბრძანება დაპაუზდება (D186). 9-ში კონტრაქტი ჯგუფის მოქმედი
//მასწავლებლისაა (withGroupState)
export interface IOrderTeacherLine {
    id: number;
    teacherContractId: string;
    salarySchemaId: string;
}

//მოსწავლე (1, 3, 4, 5, 8, 10); გაყვანის ბრძანება (4) ტარიფს არ აგზავნის. key React-ისთვისაა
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
    //საწყის და შექმნის ბრძანებაში ჯგუფის წელი, სხვაში ჯგუფების სიის წელი
    academicYearId: string;
    //2–10; გადაყვანისას "საიდან". საწყისი ბრძანების ჯგუფი მოთხოვნაში არ მიდის
    groupId: string;
    //გადაყვანისას "სად" (5)
    targetGroupId: string;
    //საწყისი (0) და შექმნის (1) ბრძანების ჯგუფის ველები
    groupCode: string;
    courseId: string;
    groupSizeId: string;
    studentStatusId: string;
    //საწყისი ბრძანების (0) გაუქმების თარიღი; ცარიელი: ჯგუფი არ უქმდება (D196)
    voidDate: string;
    teacher: IOrderTeacherLine;
    //საწყისი ბრძანების (0) მასწავლებლები და მოსწავლეები თავისი თარიღებით, ჯგუფის რედაქტორის ფორმის სტრიქონებით
    initialTeachers: ITeacherFormRow[];
    initialStudents: IStudentFormRow[];
    students: IOrderStudentLine[];
    //განრიგი groups/-ის ფორმის სტრიქონებით: შექმნის (1), განრიგის (6) და კვირის საათების (10) ბრძანებაში ახალი,
    //თარიღების გარეშე; საწყისში (0) ჯგუფის ყველა სტრიქონი, თარიღებით
    dayTimePlaces: IDayTimePlaceFormRow[];
    //6, 10: ახალი განრიგი რედაქტორში შეიცვალა (შენახულ ბრძანებას თავისი აქვს); მანამდე ის ჯგუფის მოქმედს მიჰყვება
    //(withGroupState)
    scheduleEdited: boolean;
    //კვირის საათები, რომლებითაც ხაზების გადასახადი დაითვალა (3, 5, 8: ცნობარებიდან); null: ჯერ არ მოსულა
    linesWeeklyHours: number | null;
}

let nextLineKey = 1;

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function emptyTeacher(): IOrderTeacherLine {
    return { id: 0, teacherContractId: "", salarySchemaId: "" };
}

//ჯგუფის ველებს წერს საწყისი (0) და შექმნის (1) ბრძანება
function writesGroupFields(orderType: number): boolean {
    return orderType === GroupOrderType.Initial || orderType === GroupOrderType.CreateGroup;
}

//ახალ განრიგს წერს განრიგის (6) და კვირის საათების (10) ბრძანება; ის ნაგულისხმევად ჯგუფის მოქმედია (D188)
function replacesSchedule(orderType: number): boolean {
    return (
        orderType === GroupOrderType.ChangeSchedule || orderType === GroupOrderType.ChangeWeeklyHours
    );
}

//მოსწავლის საათებს ბრძანების საკუთარი განრიგი იძლევა: შექმნისა (1) და კვირის საათების (10) ბრძანებაში; სხვაში
//ჯგუფის (გადაყვანისას სამიზნის) განრიგი, ცნობარებიდან (linesWeeklyHours)
export function usesOwnScheduleHours(orderType: number): boolean {
    return (
        orderType === GroupOrderType.CreateGroup || orderType === GroupOrderType.ChangeWeeklyHours
    );
}

//ახალი ბრძანება: თარიღი დღეს. groupId (2–10, ჯგუფის გვერდიდან): მისი წელი ჯგუფის მდგომარეობიდან მოვა, ამიტომ წელი
//ცარიელია; შექმნის ბრძანება ჯგუფს თვითონ ქმნის. ჯგუფის ზომა Access-ის ნაგულისხმევია (groupForm). 6-ისა და 10-ის
//ახალ განრიგს ჯგუფის მოქმედი განრიგი შეავსებს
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
        voidDate: "",
        teacher: emptyTeacher(),
        initialTeachers: [],
        initialStudents: [],
        students: [],
        dayTimePlaces: [],
        scheduleEdited: false,
        linesWeeklyHours: null,
    };
}

export function groupOrderToForm(order: IGroupOrder): IGroupOrderForm {
    const isInitial = order.orderType === GroupOrderType.Initial;
    const teacher = isInitial ? undefined : order.teachers[0];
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
        voidDate: toDateInputValue(order.voidDate),
        teacher: teacher
            ? {
                  id: teacher.id,
                  teacherContractId: teacher.teacherContractId.toString(),
                  salarySchemaId: teacher.salarySchemaId.toString(),
              }
            : emptyTeacher(),
        initialTeachers: isInitial ? initialTeacherRows(order) : [],
        initialStudents: isInitial ? initialStudentRows(order) : [],
        students: isInitial
            ? []
            : order.students.map((s) => ({
                  key: nextLineKey++,
                  id: s.id,
                  studentContractId: s.studentContractId.toString(),
                  studentContractName: s.studentContractName,
                  hoursCoefficient: s.hoursCoefficient?.toString() ?? "",
                  oneHourFee: s.oneHourFee?.toString() ?? "",
                  fourWeekFee: s.fourWeekFee?.toString() ?? "",
                  note: s.note ?? "",
              })),
        //key groupForm-ის მთვლელიდან, რომ განრიგის ჩანართში დამატებულ სტრიქონს არ დაემთხვეს. თარიღები მხოლოდ საწყისს აქვს
        dayTimePlaces: order.dayTimePlaces.map((d) => ({
            ...newDayTimePlaceRow(""),
            id: d.id,
            weekDayId: d.weekDayId.toString(),
            lessonStartTimeId: d.lessonStartTimeId.toString(),
            hoursCount: d.hoursCount.toString(),
            roomId: d.roomId.toString(),
            startDate: toDateInputValue(d.startDate),
            endDate: toDateInputValue(d.endDate),
        })),
        scheduleEdited: true,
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

//მოთხოვნაში მხოლოდ ტიპის ნაწილებია (სერვერის GroupOrderRequestValidator): ჯგუფის ველები 1-ში, მასწავლებელი 1, 2 და
//9-ში, მოსწავლეები 1, 3, 4, 5, 8 და 10-ში (4-ში ტარიფის გარეშე), განრიგი 1, 6 და 10-ში, ჯგუფი 2–10-ში, სამიზნე 5-ში.
//4 კვირის საათებს სერვერი ფორმულით ითვლის (D187). სქემის გარეშე სერვერი კონტრაქტის ძირითად სქემას წერს. საწყისი
//ბრძანება (0) ჯგუფის რედაქტორის ფორმით იწყობა (initialOrderRequest)
export function groupOrderFormToRequest(form: IGroupOrderForm): IGroupOrderRequest {
    const type = form.orderType;
    if (type === GroupOrderType.Initial) return initialOrderRequest(form);
    const createsGroup = type === GroupOrderType.CreateGroup;
    const changesTeacher =
        createsGroup ||
        type === GroupOrderType.ChangeTeacher ||
        type === GroupOrderType.ChangeSalaryScheme;
    const changesStudents =
        createsGroup ||
        type === GroupOrderType.AddStudents ||
        type === GroupOrderType.RemoveStudents ||
        type === GroupOrderType.TransferStudents ||
        type === GroupOrderType.ChangeStudentFees ||
        type === GroupOrderType.ChangeWeeklyHours;
    const changesSchedule = createsGroup || replacesSchedule(type);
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
        dayTimePlaces: changesSchedule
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
//(ნაგულისხმევი ტარიფი); საწყისს მხოლოდ წლის კონტრაქტები; სხვას ჯგუფის მდგომარეობა სწორ თარიღზე. შესაცვლელი
//ბრძანება (orderId) მდგომარეობაში და კოდის შეთავაზებაში არ ითვლება (C3)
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
    } else if (
        form.orderType !== GroupOrderType.Initial &&
        form.groupId !== "" &&
        datePattern.test(form.orderDate)
    ) {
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

//ბრძანების ახალი განრიგის (1, 6, 10) კვირის საათები: მისი ყველა სტრიქონი ბრძანების თარიღიდან იწყება
export function scheduleWeeklyHours(rows: IDayTimePlaceFormRow[]): number {
    return rows.reduce((sum, row) => sum + (parseFormNumber(row.hoursCount) ?? 0), 0);
}

//ხაზების კვირის საათები: შექმნისა და კვირის საათების ბრძანებაში საკუთარი განრიგისა, სხვაში ცნობარებიდან (ჯგუფის ან
//გადაყვანის სამიზნისა)
export function formWeeklyHours(form: IGroupOrderForm): number | null {
    return usesOwnScheduleHours(form.orderType)
        ? scheduleWeeklyHours(form.dayTimePlaces)
        : form.linesWeeklyHours;
}

//ახალი განრიგი: კვირის საათები იცვლება, ამიტომ ხაზების გადასახადიც (D187)
function withScheduleRows(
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

//ახალი განრიგის ცვლილება რედაქტორში (1, 6, 10). 6-ისა და 10-ის განრიგი ამის შემდეგ ჯგუფის მოქმედს აღარ მიჰყვება
export function withDayTimePlaces(
    form: IGroupOrderForm,
    dayTimePlaces: IDayTimePlaceFormRow[]
): IGroupOrderForm {
    return { ...withScheduleRows(form, dayTimePlaces), scheduleEdited: true };
}

//6, 10: ახალი განრიგი ჩანს, როცა ის შეცვლილია ან ჯგუფის ჩატვირთულ მოქმედს უკვე ემთხვევა. მანამდე (ჯგუფის ან თარიღის
//შეცვლის შემდეგ) ცარიელი ან სხვა დღის განრიგი არ ჩანს, რომ ერთი წამით არ გამოჩნდეს და არ გაქრეს
export function isNewScheduleReady(form: IGroupOrderForm, state: IGroupOrderGroupState): boolean {
    return form.scheduleEdited || isSameSchedule(form.dayTimePlaces, state.dayTimePlaces);
}

//ცნობარებიდან მოსული კვირის საათები (3, 5, 8). პირველად მოსული საათები ხაზებს არ ცვლის, რომ შენახული ბრძანების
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

//ჯგუფზე დამოკიდებული ნაწილები სუფთავდება: გადაყვანის სამიზნე (ჯგუფის საგანზეა დამოკიდებული), ხაზები (ძველი ჯგუფის
//მოსწავლეები), 6-ისა და 10-ის ახალი განრიგი (ისევ ახალი ჯგუფის მოქმედს მიჰყვება) და 9-ის მასწავლებელი (ახალი ჯგუფის
//მოქმედი); 9-ის ხაზი თავის id-ს ინარჩუნებს
function withoutGroupParts(form: IGroupOrderForm): IGroupOrderForm {
    const schedule = replacesSchedule(form.orderType);
    return {
        ...form,
        targetGroupId: "",
        students: [],
        linesWeeklyHours: null,
        dayTimePlaces: schedule ? [] : form.dayTimePlaces,
        scheduleEdited: schedule ? false : form.scheduleEdited,
        teacher:
            form.orderType === GroupOrderType.ChangeSalaryScheme
                ? { ...form.teacher, teacherContractId: "" }
                : form.teacher,
    };
}

//სასწავლო წლის შეცვლა. საწყის და შექმნის ბრძანებაში ის ჯგუფის ველია; სხვაში ჯგუფების სიის წელია, ამიტომ ჯგუფი და
//მასზე დამოკიდებული ნაწილები (მაგალითად, სხვა წლის კონტრაქტები) სუფთავდება
export function withAcademicYear(form: IGroupOrderForm, academicYearId: string): IGroupOrderForm {
    if (writesGroupFields(form.orderType)) return { ...form, academicYearId };
    return { ...withoutGroupParts(form), academicYearId, groupId: "" };
}

//ჯგუფის შეცვლა (2–10). დამატების (3) ხაზები რჩება: მათი გადასახადი ახალი ჯგუფის საათებით გადაითვლება
export function withGroup(form: IGroupOrderForm, groupId: string): IGroupOrderForm {
    if (form.orderType === GroupOrderType.AddStudents) return { ...form, groupId };
    return { ...withoutGroupParts(form), groupId };
}

//ჯგუფის მდგომარეობა ბრძანების თარიღზე, ბრძანებამდე (ცნობარებიდან):
//- 6, 10: ახალი განრიგი, სანამ რედაქტორში არ შეიცვლება, ჯგუფის მოქმედია (D188), ჯგუფისა და თარიღის შეცვლის შემდეგაც;
//- 10: ბრძანებაში ჯგუფის ყველა მოქმედი მოსწავლეა (D209). მოსწავლე თავის ხაზს ინარჩუნებს, ახალი იღებს შენახულ ხაზს
//  ან სტრიქონის ძველ ტარიფსა და შენიშვნას ახალი განრიგის საათებით, ჯგუფში აღარ მყოფის ხაზი კი მოიხსნება;
//- 9: მასწავლებელი ჯგუფის მოქმედი მასწავლებელია, სქემა კი ბრძანებისა რჩება.
//უცვლელი ფორმა იგივე ობიექტად ბრუნდება
export function withGroupState(
    form: IGroupOrderForm,
    state: IGroupOrderGroupState,
    savedLines: IOrderStudentLine[]
): IGroupOrderForm {
    let result = form;
    if (
        replacesSchedule(form.orderType) &&
        !form.scheduleEdited &&
        !isSameSchedule(form.dayTimePlaces, state.dayTimePlaces)
    )
        result = withScheduleRows(result, scheduleRowsFrom(state.dayTimePlaces));
    if (form.orderType === GroupOrderType.ChangeWeeklyHours)
        result = withCurrentStudents(result, state.students, savedLines);
    if (form.orderType === GroupOrderType.ChangeSalaryScheme) {
        const teacherContractId = state.teachers[0]?.teacherContractId.toString() ?? "";
        if (teacherContractId !== result.teacher.teacherContractId)
            result = { ...result, teacher: { ...result.teacher, teacherContractId } };
    }
    return result;
}

//10-ის ხაზები ჯგუფის მოქმედი მოსწავლეების რიგით
function withCurrentStudents(
    form: IGroupOrderForm,
    current: IGroupStudent[],
    savedLines: IOrderStudentLine[]
): IGroupOrderForm {
    const weeklyHours = scheduleWeeklyHours(form.dayTimePlaces);
    const students = current.map((student) => {
        const studentContractId = student.studentContractId.toString();
        return (
            form.students.find((s) => s.studentContractId === studentContractId) ??
            savedLines.find((s) => s.studentContractId === studentContractId) ??
            withDefaultTariff(
                {
                    ...newOrderStudentLine(),
                    studentContractId,
                    studentContractName: student.studentContractName,
                    note: student.note ?? "",
                },
                rowTariff(student),
                weeklyHours
            )
        );
    });
    const unchanged =
        students.length === form.students.length &&
        students.every((line, index) => line === form.students[index]);
    return unchanged ? form : { ...form, students };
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

//ჯგუფის a-ზე მოქმედი მოსწავლის მონიშვნა (4, 5, 8). შენახული ბრძანების ხაზი თავისი id-ით და მნიშვნელობებით ბრუნდება;
//ახალი ხაზის შენიშვნა მოქმედი სტრიქონისაა (D189). ტარიფი გადაყვანისას ნაგულისხმევია (D187, D218), საფასურის
//შეცვლისას კი სტრიქონის ძველი ტარიფი (rowTariff)
export function checkCurrentStudent(
    form: IGroupOrderForm,
    student: IGroupStudent,
    savedLines: IOrderStudentLine[],
    tariffs: IGroupOrderStudentTariff[]
): IGroupOrderForm {
    const studentContractId = student.studentContractId.toString();
    if (form.students.some((s) => s.studentContractId === studentContractId)) return form;
    const saved = savedLines.find((s) => s.studentContractId === studentContractId);
    if (saved) return { ...form, students: [...form.students, saved] };
    const line = {
        ...newOrderStudentLine(),
        studentContractId,
        studentContractName: student.studentContractName,
        note: student.note ?? "",
    };
    let tariff: IGroupOrderStudentTariff | undefined;
    if (form.orderType === GroupOrderType.TransferStudents)
        tariff = tariffs.find((t) => t.studentContractId === student.studentContractId);
    else if (form.orderType === GroupOrderType.ChangeStudentFees) tariff = rowTariff(student);
    return {
        ...form,
        students: [...form.students, withDefaultTariff(line, tariff, form.linesWeeklyHours)],
    };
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

//ბრძანების ახალი განრიგის (1, 6, 10) ერთი კვირის დღე ორჯერ: ყველა სტრიქონი ბრძანების თარიღიდან იწყება, ამიტომ
//ისინი ერთმანეთს ფარავს (D55, გაკვეთილების გენერატორის შეცდომა 7)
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
