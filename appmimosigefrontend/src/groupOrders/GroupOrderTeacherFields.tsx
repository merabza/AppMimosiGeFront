//GroupOrderTeacherFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import type { IGroupTeacherContractLookup } from "../redux/types/groupsTypes";
import { selectTeacherContract } from "../groups/groupForm";
import type { IOrderTeacherLine } from "./groupOrderForm";

type GroupOrderTeacherFieldsProps = {
    teacher: IOrderTeacherLine;
    teacherContracts: IGroupTeacherContractLookup[];
    salarySchemes: ILookupItem[];
    //მასწავლებლის შეცვლისას (2) სავალდებულოა; შექმნის ბრძანება მის გარეშე დაპაუზდება (D186)
    required: boolean;
    caption: string;
    onChange: (teacher: IOrderTeacherLine) => void;
};

//ბრძანების მასწავლებელი და ხელფასის სქემა (1, 2). კონტრაქტის არჩევისას სქემა კონტრაქტის ძირითადი სქემა ხდება (D187)
const GroupOrderTeacherFields: FC<GroupOrderTeacherFieldsProps> = (props) => {
    const { teacher, teacherContracts, salarySchemes, required, caption, onChange } = props;

    return (
        <Row>
            <Col sm="6">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="teacherContractId">{caption}</Form.Label>
                    <Form.Select
                        id="teacherContractId"
                        required={required}
                        value={teacher.teacherContractId}
                        onChange={(e) =>
                            onChange(selectTeacherContract(teacher, e.target.value, teacherContracts))
                        }
                    >
                        <option value="">{required ? "-- აირჩიეთ --" : "-- ჯერ არ არის --"}</option>
                        {teacherContracts.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>
            </Col>
            <Col sm="3">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="salarySchemaId">ხელფასის სქემა</Form.Label>
                    <Form.Select
                        id="salarySchemaId"
                        required={teacher.teacherContractId !== ""}
                        value={teacher.salarySchemaId}
                        onChange={(e) => onChange({ ...teacher, salarySchemaId: e.target.value })}
                    >
                        <option value="">-- აირჩიეთ --</option>
                        {salarySchemes.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>
            </Col>
        </Row>
    );
};

export default GroupOrderTeacherFields;
