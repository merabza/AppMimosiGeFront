//GroupOrderSchemeFields.tsx

import type { FC } from "react";
import { Alert, Col, Form, Row } from "react-bootstrap";
import type {
    IGroupOrderFormLookups,
    IGroupOrderGroupState,
} from "../redux/types/groupOrdersTypes";
import type { IOrderTeacherLine } from "./groupOrderForm";

type GroupOrderSchemeFieldsProps = {
    teacher: IOrderTeacherLine;
    lookups: IGroupOrderFormLookups;
    //ჯგუფის მდგომარეობა ბრძანების თარიღზე, ბრძანებამდე: მისი მასწავლებელი მოქმედია
    group: IGroupOrderGroupState;
    onChange: (teacher: IOrderTeacherLine) => void;
};

//მასწავლებლის სქემის შეცვლა (9, D189): ჯგუფის მოქმედი მასწავლებელი და მისი ძველი სქემა ჩანს, ახალი სქემა კი ირჩევა.
//მასწავლებლის გარეშე და იგივე სქემით სერვერი ბრძანებას უარყოფს
const GroupOrderSchemeFields: FC<GroupOrderSchemeFieldsProps> = (props) => {
    const { teacher, lookups, group, onChange } = props;
    const current = group.teachers[0];
    const teacherName = current
        ? (lookups.teacherContracts.find((c) => c.id === current.teacherContractId)?.name ??
          `${current.teacherContractId}`)
        : "არ ჰყავს";
    const schemeName = current
        ? (lookups.salarySchemes.find((s) => s.id === current.salarySchemaId)?.name ??
          `${current.salarySchemaId}`)
        : "";

    return (
        <>
            <Row>
                <Col sm="6">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="currentTeacher">მასწავლებელი / კონტრაქტი</Form.Label>
                        <Form.Control id="currentTeacher" plaintext readOnly value={teacherName} />
                    </Form.Group>
                </Col>
                <Col sm="3">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="currentSalarySchemaId">ძველი სქემა</Form.Label>
                        <Form.Control id="currentSalarySchemaId" plaintext readOnly value={schemeName} />
                    </Form.Group>
                </Col>
                <Col sm="3">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="salarySchemaId">ახალი სქემა</Form.Label>
                        <Form.Select
                            id="salarySchemaId"
                            required
                            value={teacher.salarySchemaId}
                            onChange={(e) => onChange({ ...teacher, salarySchemaId: e.target.value })}
                        >
                            <option value="">-- აირჩიეთ --</option>
                            {lookups.salarySchemes.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </Col>
            </Row>
            {!current && (
                <Alert variant="danger">ჯგუფს ბრძანების თარიღზე მასწავლებელი არ ჰყავს</Alert>
            )}
            {current && current.salarySchemaId.toString() === teacher.salarySchemaId && (
                <Alert variant="danger">მასწავლებელს ამ ჯგუფში ეს ხელფასის სქემა უკვე აქვს</Alert>
            )}
        </>
    );
};

export default GroupOrderSchemeFields;
