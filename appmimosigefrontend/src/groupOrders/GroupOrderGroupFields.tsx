//GroupOrderGroupFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import type { IGroupOrderFormLookups } from "../redux/types/groupOrdersTypes";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import { type IGroupOrderForm, withAcademicYear } from "./groupOrderForm";

type GroupFieldName = "academicYearId" | "studentStatusId" | "courseId" | "groupSizeId";

type GroupOrderGroupFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
    onStudentStatusChange: (studentStatusId: string) => void;
};

//საწყისი (0) და შექმნის (1) ბრძანების ჯგუფის ველები: სასწავლო წელი, სტატუსი, კოდი, საგანი და ზომა (D186)
const GroupOrderGroupFields: FC<GroupOrderGroupFieldsProps> = (props) => {
    const { form, lookups, setForm, onStudentStatusChange } = props;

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
                {lookupSelect("groupSizeId", "ჯგუფის ზომა", lookups.groupSizes, setField("groupSizeId"))}
            </Col>
        </Row>
    );
};

export default GroupOrderGroupFields;
