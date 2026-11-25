//CreateGroupOrderFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import type {
    IGroupOrderFormLookups,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import GroupDayTimePlacesTab from "../groups/GroupDayTimePlacesTab";
import {
    formWeeklyHours,
    type IGroupOrderForm,
    repeatedWeekDayKeys,
    withAcademicYear,
    withDayTimePlaces,
} from "./groupOrderForm";
import { formatHours } from "./groupOrderTariff";
import GroupOrderTeacherFields from "./GroupOrderTeacherFields";
import GroupOrderStudentLines from "./GroupOrderStudentLines";

type GroupFieldName = "academicYearId" | "studentStatusId" | "courseId" | "groupSizeId";

type CreateGroupOrderFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    //ჯგუფის სასწავლო წლის კონტრაქტები; undefined, სანამ იტვირთება
    contracts: IGroupStudentContractLookup[] | undefined;
    //კონტრაქტების ნაგულისხმევი ტარიფი ჯგუფის საგნითა და ზომით (D218)
    tariffs: IGroupOrderStudentTariff[];
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
    //სტატუსის არჩევისას ცარიელ კოდს შეთავაზება ავსებს (D186)
    onStudentStatusChange: (studentStatusId: string) => void;
};

//ჯგუფის შექმნის ბრძანება (1, D186): ჯგუფის ველები, მასწავლებელი სქემით, განრიგი და მოსწავლეები. ყველა სტრიქონი
//ბრძანების თარიღიდან იწყება, ამიტომ თარიღები არ ჩანს. მოსწავლის საათებს ბრძანების განრიგი იძლევა (D187)
const CreateGroupOrderFields: FC<CreateGroupOrderFieldsProps> = (props) => {
    const { form, lookups, contracts, tariffs, setForm, onStudentStatusChange } = props;
    const weeklyHours = formWeeklyHours(form);

    const lookupSelect = (
        field: GroupFieldName,
        caption: string,
        items: ILookupItem[],
        onChange: (value: string) => void
    ) => (
        <Form.Group className="mb-2">
            <Form.Label htmlFor={field}>{caption}</Form.Label>
            <Form.Select
                id={field}
                required
                value={form[field]}
                onChange={(e) => onChange(e.target.value)}
            >
                <option value="">-- აირჩიეთ --</option>
                {items.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.name}
                    </option>
                ))}
            </Form.Select>
        </Form.Group>
    );

    const setField = (field: GroupFieldName) => (value: string) =>
        setForm((f) => ({ ...f, [field]: value }));

    return (
        <>
            <Row>
                <Col sm="2">
                    {lookupSelect("academicYearId", "სასწ. წელი", lookups.academicYears, (value) =>
                        setForm((f) => withAcademicYear(f, value))
                    )}
                </Col>
                <Col sm="3">
                    {lookupSelect(
                        "studentStatusId",
                        "მოსწავლის სტატუსი",
                        lookups.studentStatuses,
                        onStudentStatusChange
                    )}
                </Col>
                <Col sm="2">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="groupCode">ჯგუფის კოდი</Form.Label>
                        <Form.Control
                            id="groupCode"
                            required
                            maxLength={5}
                            value={form.groupCode}
                            onChange={(e) => {
                                const groupCode = e.target.value;
                                setForm((f) => ({ ...f, groupCode }));
                            }}
                        />
                    </Form.Group>
                </Col>
                <Col sm="3">
                    {lookupSelect("courseId", "საგანი", lookups.courses, setField("courseId"))}
                </Col>
                <Col sm="2">
                    {lookupSelect(
                        "groupSizeId",
                        "ჯგუფის ზომა",
                        lookups.groupSizes,
                        setField("groupSizeId")
                    )}
                </Col>
            </Row>

            <h6 className="mt-2">მასწავლებელი</h6>
            <GroupOrderTeacherFields
                teacher={form.teacher}
                teacherContracts={lookups.teacherContracts}
                salarySchemes={lookups.salarySchemes}
                required={false}
                caption="მასწავლებელი / კონტრაქტი"
                onChange={(teacher) => setForm((f) => ({ ...f, teacher }))}
            />

            <h6 className="mt-2">განრიგი (კვირის საათები: {formatHours(weeklyHours)})</h6>
            <GroupDayTimePlacesTab
                rows={form.dayTimePlaces}
                lookups={lookups}
                overlapping={repeatedWeekDayKeys(form.dayTimePlaces)}
                withDates={false}
                onChange={(dayTimePlaces) => setForm((f) => withDayTimePlaces(f, dayTimePlaces))}
            />

            <h6 className="mt-3">მოსწავლეები</h6>
            <GroupOrderStudentLines
                lines={form.students}
                contracts={contracts}
                tariffs={tariffs}
                weeklyHours={weeklyHours}
                marked={new Set<number>()}
                onChange={(students) => setForm((f) => ({ ...f, students }))}
            />
        </>
    );
};

export default CreateGroupOrderFields;
