//groupOrdersTypes.ts

//backend-ის AppMimosiGeShared.Contracts-ის ბრძანებების ტიპები (JSON camelCase-ითაა). ბრძანების ტიპი რიცხვია, 0–10
//(GROUP_ORDERS.md §4). StartDate და EndDate ხაზებს მხოლოდ საწყის ბრძანებაში (0) აქვს

import type { ILookupItem } from "./studentContractsTypes";
import type {
    IGroupDayTimePlace,
    IGroupStudent,
    IGroupStudentContractLookup,
    IGroupTeacher,
    IGroupTeacherContractLookup,
} from "./groupsTypes";

//სიის სტრიქონი. number: "26.15" (საწყის ბრძანებას ნომერი არ აქვს). დაპაუზებულ შექმნის ბრძანებას ჯგუფი ჯერ არ აქვს
//(groupId ცარიელია), groupCode კი მისი კოდია. targetGroupCode მხოლოდ გადაყვანას (5) აქვს
export interface IGroupOrderRow {
    id: number;
    orderType: number;
    number: string | null;
    issueDate: string | null;
    orderDate: string;
    isPaused: boolean;
    academicYearId: number;
    academicYearName: string;
    groupId: number | null;
    groupCode: string;
    targetGroupId: number | null;
    targetGroupCode: string | null;
}

export interface IGroupOrdersRowsData {
    allRowsCount: number;
    offset: number;
    rows: IGroupOrderRow[];
}

export interface IGroupOrderTeacher {
    id: number;
    teacherContractId: number;
    salarySchemaId: number;
    startDate: string | null;
    endDate: string | null;
}

//studentContractName: "გვარი სახელი / ნომერი"; ტარიფი გაყვანის ბრძანებაში (4) ცარიელია
export interface IGroupOrderStudent {
    id: number;
    studentContractId: number;
    studentContractName: string;
    fourWeekHours: number | null;
    fourWeekFee: number | null;
    oneHourFee: number | null;
    hoursCoefficient: number | null;
    note: string | null;
    startDate: string | null;
    endDate: string | null;
}

export interface IGroupOrderDayTimePlace {
    id: number;
    weekDayId: number;
    lessonStartTimeId: number;
    hoursCount: number;
    roomId: number;
    startDate: string | null;
    endDate: string | null;
}

//ერთი ბრძანება რედაქტირებისთვის. ჯგუფის ველები (groupCode … voidDate) მხოლოდ საწყის და შექმნის ბრძანებას აქვს,
//voidDate მხოლოდ საწყისს. ნომერი, გამოცემის თარიღი, ორგანიზაცია, ხელმომწერი და ცვლილების ველები საჩვენებელია
export interface IGroupOrder {
    id: number;
    orderType: number;
    number: string | null;
    issueDate: string | null;
    orderDate: string;
    isPaused: boolean;
    academicYearId: number;
    groupId: number | null;
    targetGroupId: number | null;
    groupCode: string | null;
    courseId: number | null;
    groupSizeId: number | null;
    studentStatusId: number | null;
    voidDate: string | null;
    organizationName: string | null;
    signerTitle: string | null;
    signerName: string | null;
    createdByUserName: string;
    createdAt: string;
    changedByUserName: string | null;
    changedAt: string | null;
    teachers: IGroupOrderTeacher[];
    students: IGroupOrderStudent[];
    dayTimePlaces: IGroupOrderDayTimePlace[];
}

//id 0 ახალ ხაზს ნიშნავს; შეცვლისას ხაზი თავის id-ს ინარჩუნებს. სქემის გარეშე სერვერი მასწავლებლის კონტრაქტის
//ძირითად სქემას წერს (D187)
export interface IGroupOrderTeacherRequest {
    id: number;
    teacherContractId: number;
    salarySchemaId: number | null;
    startDate: string | null;
    endDate: string | null;
}

//4 კვირის საათებს სერვერი ფორმულით ითვლის (D187), ამიტომ fourWeekHours მხოლოდ საწყის ბრძანებაშია
export interface IGroupOrderStudentRequest {
    id: number;
    studentContractId: number;
    fourWeekHours: number | null;
    fourWeekFee: number | null;
    oneHourFee: number | null;
    hoursCoefficient: number | null;
    note: string | null;
    startDate: string | null;
    endDate: string | null;
}

export interface IGroupOrderDayTimePlaceRequest {
    id: number;
    weekDayId: number;
    lessonStartTimeId: number;
    hoursCount: number;
    roomId: number;
    startDate: string | null;
    endDate: string | null;
}

//რომელი ნაწილია საჭირო, ტიპზეა დამოკიდებული (GroupOrderRequest-ის კომენტარი backend-ში). ნომერს, გამოცემის
//თარიღს, ორგანიზაციას და ხელმომწერს სერვერი წერს (D192, D193)
export interface IGroupOrderRequest {
    orderType: number;
    orderDate: string;
    groupId: number | null;
    targetGroupId: number | null;
    academicYearId: number | null;
    groupCode: string | null;
    courseId: number | null;
    groupSizeId: number | null;
    studentStatusId: number | null;
    voidDate: string | null;
    teachers: IGroupOrderTeacherRequest[];
    students: IGroupOrderStudentRequest[];
    dayTimePlaces: IGroupOrderDayTimePlaceRequest[];
}

//canHaveOrders: ჯგუფს აქვს საწყისი ან გააქტიურებული შექმნის ბრძანება, ამიტომ მას ახალი ბრძანება შეიძლება (D202)
export interface IGroupOrderGroupLookup {
    grpId: number;
    groupCode: string;
    academicYearId: number;
    courseId: number;
    groupSizeId: number;
    voidDate: string | null;
    canHaveOrders: boolean;
}

//ჯგუფის მდგომარეობა ბრძანების თარიღზე, ბრძანებამდე: a-ზე მოქმედი სტრიქონები. startDate: ჯგუფის დაწყება (საწყისი
//ან შექმნის ბრძანების თარიღი); weeklyHours: a-ზე მოქმედი განრიგის კვირის საათები (D187). სტრიქონის id ძრავის
//გასაღებია: ხაზი, რომელმაც სტრიქონი შექმნა, ბრძანებების გარეშე ჯგუფში კი ბაზის სტრიქონი
export interface IGroupOrderGroupState {
    grpId: number;
    groupCode: string;
    academicYearId: number;
    courseId: number;
    groupSizeId: number;
    studentStatusId: number;
    voidDate: string | null;
    startDate: string | null;
    isActive: boolean;
    canHaveOrders: boolean;
    weeklyHours: number;
    teachers: IGroupTeacher[];
    students: IGroupStudent[];
    dayTimePlaces: IGroupDayTimePlace[];
}

//კონტრაქტის ნაგულისხმევი ტარიფი ბრძანების ხაზისთვის (D187, D218)
export interface IGroupOrderStudentTariff {
    studentContractId: number;
    fourWeekHours: number;
    fourWeekFee: number;
    oneHourFee: number;
    hoursCoefficient: number;
}

//ბრძანების ფორმისა და სიის ფილტრის ცნობარები. groups, studentContracts და studentTariffs მხოლოდ წლით მოდის,
//group და targetGroup ჯგუფითა და თარიღით, suggestedGroupCode წლითა და სტატუსით (D186)
export interface IGroupOrderFormLookups {
    currentAcademicYearId: number | null;
    academicYears: ILookupItem[];
    courses: ILookupItem[];
    groupSizes: ILookupItem[];
    studentStatuses: ILookupItem[];
    teacherContracts: IGroupTeacherContractLookup[];
    salarySchemes: ILookupItem[];
    weekDays: ILookupItem[];
    lessonStartTimes: ILookupItem[];
    rooms: ILookupItem[];
    groups: IGroupOrderGroupLookup[];
    studentContracts: IGroupStudentContractLookup[];
    studentTariffs: IGroupOrderStudentTariff[];
    group: IGroupOrderGroupState | null;
    targetGroup: IGroupOrderGroupState | null;
    suggestedGroupCode: string | null;
}

//ცნობარების მოთხოვნის პარამეტრები, ყველა არასავალდებულო. orderDate ("YYYY-MM-DD") grpId-სა და targetGrpId-ს
//სჭირდება; orderId შესაცვლელი ბრძანებაა: მდგომარეობა მის გარეშე ითვლება
export interface IGroupOrderFormLookupsArgs {
    academicYearId?: number;
    orderDate?: string;
    grpId?: number;
    targetGrpId?: number;
    studentStatusId?: number;
    courseId?: number;
    groupSizeId?: number;
    orderId?: number;
}

export interface IGroupOrderPrintTeacher {
    teacherName: string;
    salarySchemeName: string;
}

//lessonStartTime: "HH:mm"
export interface IGroupOrderPrintDayTimePlace {
    weekDayName: string;
    lessonStartTime: string;
    hoursCount: number;
    roomName: string;
}

//previous…: ძველი ტარიფი, რომელსაც ბრძანება ცვლის (8, 10)
export interface IGroupOrderPrintStudent {
    studentName: string;
    fourWeekHours: number | null;
    oneHourFee: number | null;
    fourWeekFee: number | null;
    note: string | null;
    previousFourWeekHours: number | null;
    previousOneHourFee: number | null;
    previousFourWeekFee: number | null;
}

//ბრძანების ბეჭდვის მონაცემი (D193, GROUP_ORDERS.md §7); საწყისი და დაპაუზებული ბრძანება არ იბეჭდება (D215).
//previousTeacher 2-სა და 9-ს აქვს, previousDayTimePlaces 6-სა და 10-ს
export interface IGroupOrderPrint {
    id: number;
    orderType: number;
    number: string;
    issueDate: string;
    orderDate: string;
    organizationName: string;
    signerTitle: string;
    signerName: string;
    groupCode: string;
    targetGroupCode: string | null;
    academicYearName: string;
    courseName: string;
    groupSizeName: string;
    studentStatusName: string;
    teacher: IGroupOrderPrintTeacher | null;
    previousTeacher: IGroupOrderPrintTeacher | null;
    dayTimePlaces: IGroupOrderPrintDayTimePlace[];
    previousDayTimePlaces: IGroupOrderPrintDayTimePlace[];
    students: IGroupOrderPrintStudent[];
}

//პროგრამის რეჟიმი (D183): isOrdersMode-ში ჯგუფი მხოლოდ ბრძანებით იცვლება. transitionDate: ბრძანებებზე
//გადასვლის დღე (D0)
export interface IGroupOrdersMode {
    isOrdersMode: boolean;
    transitionDate: string | null;
    switchedByUserName: string | null;
    switchedAt: string | null;
}

//ვიზარდი 1-ის რეპორტის დარღვევა (D194): წესი შეცდომის კოდითა და ტექსტით, როგორც ჯგუფის შენახვისას. date და row
//ცარიელია, როცა დარღვევა მთელ ჯგუფს ეხება
export interface IGroupOrdersSwitchViolation {
    grpId: number;
    groupCode: string;
    errorCode: string;
    errorText: string;
    date: string | null;
    row: string | null;
}

//initialOrderDate: საწყისი ბრძანების თარიღი (D196); ცარიელია, თუ ჯგუფი საწყის ბრძანებას ვერ მიიღებს (D202)
export interface IGroupOrdersSwitchGroup {
    grpId: number;
    groupCode: string;
    initialOrderDate: string | null;
}

//ვიზარდი 1-ის, „ბრძანებებზე გადასვლის", შედეგი. დარღვევებით switched ცრუა, ნამდვილ გაშვებაზეც (D219)
export interface ISwitchToGroupOrders {
    dryRun: boolean;
    switched: boolean;
    transitionDate: string;
    violations: IGroupOrdersSwitchViolation[];
    groups: IGroupOrdersSwitchGroup[];
}

//ვიზარდი 2-ის, „ჯგუფების რედაქტირებაზე დაბრუნების", შედეგი (D195): ბრძანებების ფაილი და წაშლილი ბრძანებები,
//დაპაუზებულების ჩათვლით
export interface ISwitchToGroupEditing {
    fileName: string;
    ordersCount: number;
}
