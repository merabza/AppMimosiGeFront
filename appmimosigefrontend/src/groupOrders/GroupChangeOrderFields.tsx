//GroupChangeOrderFields.tsx

import type { FC } from "react";
import { Alert, Col, Form, Row } from "react-bootstrap";
import type {
    IGroupOrderFormLookups,
    IGroupOrderGroupLookup,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import { toDateInputValue } from "../studentContracts/dateFormat";
import {
    alreadyInGroupKeys,
    checkCurrentStudent,
    type IGroupOrderForm,
    type IOrderStudentLine,
    isNewScheduleReady,
    scheduleWeeklyHours,
    uncheckCurrentStudent,
    withAcademicYear,
    withGroup,
} from "./groupOrderForm";
import { GroupOrderType } from "./groupOrderTypes";
import GroupOrderGroupState from "./GroupOrderGroupState";
import GroupOrderTeacherFields from "./GroupOrderTeacherFields";
import GroupOrderStudentLines from "./GroupOrderStudentLines";
import GroupOrderCurrentStudents from "./GroupOrderCurrentStudents";
import GroupOrderScheduleFields from "./GroupOrderScheduleFields";
import GroupOrderSchemeFields from "./GroupOrderSchemeFields";

type GroupChangeOrderFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    //სიის წლის ჯგუფები და კონტრაქტები
    groups: IGroupOrderGroupLookup[];
    contracts: IGroupStudentContractLookup[] | undefined;
    //ცნობარები ფორმის ახლანდელი პარამეტრებით: ჯგუფების მდგომარეობა და ნაგულისხმევი ტარიფი; undefined, სანამ იტვირთება
    current: IGroupOrderFormLookups | undefined;
    //შენახული ბრძანების ხაზები (4, 5, 8)
    savedLines: IOrderStudentLine[];
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
};

//ჯგუფის ბრძანებები 2–10: სიის წელი და ჯგუფი (გადაყვანისას სამიზნეც), ჯგუფის მდგომარეობა ბრძანების თარიღზე და ტიპის
//ნაწილი. ჯგუფებში ჩანს მხოლოდ ის, ვისაც ბრძანება შეიძლება (D202); გადაყვანის სამიზნე იმავე წლისა და საგნისაა და
//ბრძანების თარიღზე დახურული არ არის (D190)
const GroupChangeOrderFields: FC<GroupChangeOrderFieldsProps> = (props) => {
    const { form, lookups, groups, contracts, current, savedLines, setForm } = props;
    const type = form.orderType;
    const isTransfer = type === GroupOrderType.TransferStudents;
    //ჯგუფის გვერდიდან გახსნილ ბრძანებას წელი ჯგუფის მდგომარეობიდან ეწერება და ცნობარები წლით თავიდან იტვირთება:
    //მანამდე მდგომარეობა არ ჩანს, რომ ერთი წამით არ გამოჩნდეს და არ გაქრეს
    const yearIsKnown = form.academicYearId !== "";
    const group = yearIsKnown ? (current?.group ?? null) : null;
    const target = yearIsKnown ? (current?.targetGroup ?? null) : null;
    const source = groups.find((g) => g.grpId.toString() === form.groupId);

    const groupOptions = groups.filter(
        (g) => g.canHaveOrders || g.grpId.toString() === form.groupId
    );
    const targetOptions = groups.filter(
        (g) =>
            g.grpId.toString() === form.targetGroupId ||
            (source !== undefined &&
                g.grpId !== source.grpId &&
                g.courseId === source.courseId &&
                g.canHaveOrders &&
                (g.voidDate === null || toDateInputValue(g.voidDate) > form.orderDate))
    );

    const groupSelect = (
        id: "groupId" | "targetGroupId",
        caption: string,
        options: IGroupOrderGroupLookup[],
        onChange: (value: string) => void
    ) => (
        <Form.Group className="mb-2">
            <Form.Label htmlFor={id}>{caption}</Form.Label>
            <Form.Select
                id={id}
                required
                value={form[id]}
                onChange={(e) => onChange(e.target.value)}
            >
                <option value="">-- აირჩიეთ --</option>
                {options.map((g) => (
                    <option key={g.grpId} value={g.grpId}>
                        {g.groupCode}
                    </option>
                ))}
            </Form.Select>
        </Form.Group>
    );

    const currentTeacherChosen =
        group?.teachers.some(
            (t) => t.teacherContractId.toString() === form.teacher.teacherContractId
        ) ?? false;
    const alreadyInGroup = group ? alreadyInGroupKeys(form.students, group.students) : new Set<number>();
    const changeLine = (line: IOrderStudentLine) =>
        setForm((f) => ({
            ...f,
            students: f.students.map((l) => (l.key === line.key ? line : l)),
        }));
    const uncheck = (studentContractId: string) =>
        setForm((f) => uncheckCurrentStudent(f, studentContractId));
    //6, 10: ახალი განრიგი ჯგუფის ჩატვირთულ მოქმედს ჯერ არ მიჰყვება
    const scheduleIsReady = group !== null && isNewScheduleReady(form, group);

    return (
        <>
            <Row>
                <Col sm="2">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="academicYearId">სასწ. წელი</Form.Label>
                        <Form.Select
                            id="academicYearId"
                            required
                            value={form.academicYearId}
                            onChange={(e) => {
                                const academicYearId = e.target.value;
                                setForm((f) => withAcademicYear(f, academicYearId));
                            }}
                        >
                            <option value="">-- აირჩიეთ --</option>
                            {lookups.academicYears.map((ay) => (
                                <option key={ay.id} value={ay.id}>
                                    {ay.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </Col>
                <Col sm="2">
                    {groupSelect(
                        "groupId",
                        isTransfer ? "ჯგუფი (საიდან)" : "ჯგუფი",
                        groupOptions,
                        (groupId) => setForm((f) => withGroup(f, groupId))
                    )}
                </Col>
                {isTransfer && (
                    <Col sm="2">
                        {groupSelect("targetGroupId", "ჯგუფი (სად)", targetOptions, (targetGroupId) =>
                            setForm((f) => ({ ...f, targetGroupId }))
                        )}
                    </Col>
                )}
            </Row>

            {group && (
                <GroupOrderGroupState
                    state={group}
                    orderDate={form.orderDate}
                    lookups={lookups}
                    caption={isTransfer ? "საიდან:" : "ჯგუფი"}
                />
            )}
            {target && (
                <GroupOrderGroupState
                    state={target}
                    orderDate={form.orderDate}
                    lookups={lookups}
                    caption="სად:"
                />
            )}

            {group && type === GroupOrderType.ChangeTeacher && (
                <>
                    <GroupOrderTeacherFields
                        teacher={form.teacher}
                        teacherContracts={lookups.teacherContracts}
                        salarySchemes={lookups.salarySchemes}
                        required
                        caption="ახალი მასწავლებელი / კონტრაქტი"
                        onChange={(teacher) => setForm((f) => ({ ...f, teacher }))}
                    />
                    {currentTeacherChosen && (
                        <Alert variant="danger">
                            ჯგუფს ბრძანების თარიღზე ეს მასწავლებელი უკვე ჰყავს
                        </Alert>
                    )}
                </>
            )}

            {group && type === GroupOrderType.AddStudents && form.linesWeeklyHours !== null && (
                <>
                    <h6 className="mt-2">ახალი მოსწავლეები</h6>
                    <GroupOrderStudentLines
                        lines={form.students}
                        contracts={contracts}
                        tariffs={current?.studentTariffs ?? []}
                        weeklyHours={form.linesWeeklyHours}
                        marked={alreadyInGroup}
                        onChange={(students) => setForm((f) => ({ ...f, students }))}
                    />
                    {alreadyInGroup.size > 0 && (
                        <Alert variant="danger" className="mt-2">
                            მონიშნული მოსწავლეები ბრძანების თარიღზე ამ ჯგუფში უკვე არიან
                        </Alert>
                    )}
                </>
            )}

            {group && type === GroupOrderType.RemoveStudents && (
                <GroupOrderCurrentStudents
                    currentStudents={group.students}
                    lines={form.students}
                    action="გაყვანა"
                    withTariff={false}
                    weeklyHours={null}
                    onCheck={(student) =>
                        setForm((f) => checkCurrentStudent(f, student, savedLines, []))
                    }
                    onUncheck={uncheck}
                    onLineChange={changeLine}
                />
            )}

            {group && target && isTransfer && form.linesWeeklyHours !== null && (
                <GroupOrderCurrentStudents
                    currentStudents={group.students}
                    lines={form.students}
                    action="გადაყვანა"
                    withTariff
                    weeklyHours={form.linesWeeklyHours}
                    onCheck={(student) =>
                        setForm((f) =>
                            checkCurrentStudent(f, student, savedLines, current?.studentTariffs ?? [])
                        )
                    }
                    onUncheck={uncheck}
                    onLineChange={changeLine}
                />
            )}

            {scheduleIsReady &&
                (type === GroupOrderType.ChangeSchedule ||
                    type === GroupOrderType.ChangeWeeklyHours) && (
                    <GroupOrderScheduleFields
                        form={form}
                        lookups={lookups}
                        group={group}
                        setForm={setForm}
                    />
                )}

            {group && type === GroupOrderType.CloseGroup && (
                <Alert variant="info">
                    ჯგუფი დაიხურება ბრძანების თარიღით: ამ დღიდან მას გაკვეთილი აღარ ექნება
                </Alert>
            )}

            {/* D189: ახალი ტარიფი ნაგულისხმევად ძველია; მხოლოდ შენიშვნის ცვლილება სტრიქონს არ ყოფს */}
            {group && type === GroupOrderType.ChangeStudentFees && form.linesWeeklyHours !== null && (
                <GroupOrderCurrentStudents
                    currentStudents={group.students}
                    lines={form.students}
                    action="შეცვლა"
                    withTariff
                    showCurrent
                    weeklyHours={form.linesWeeklyHours}
                    onCheck={(student) =>
                        setForm((f) => checkCurrentStudent(f, student, savedLines, []))
                    }
                    onUncheck={uncheck}
                    onLineChange={changeLine}
                />
            )}

            {group && type === GroupOrderType.ChangeSalaryScheme && (
                <GroupOrderSchemeFields
                    teacher={form.teacher}
                    lookups={lookups}
                    group={group}
                    onChange={(teacher) => setForm((f) => ({ ...f, teacher }))}
                />
            )}

            {/* D209: ყველა მოქმედი მოსწავლე, საათები ახალი განრიგით, ფასი ნაგულისხმევად ძველი */}
            {scheduleIsReady && type === GroupOrderType.ChangeWeeklyHours && (
                <>
                    <h6 className="mt-3">მოსწავლეები</h6>
                    <GroupOrderCurrentStudents
                        currentStudents={group.students}
                        lines={form.students}
                        action={null}
                        withTariff
                        showCurrent
                        weeklyHours={scheduleWeeklyHours(form.dayTimePlaces)}
                        onLineChange={changeLine}
                    />
                </>
            )}
        </>
    );
};

export default GroupChangeOrderFields;
