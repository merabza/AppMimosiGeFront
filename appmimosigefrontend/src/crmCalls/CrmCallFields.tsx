//CrmCallFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import type { ICrmCallForm } from "./crmCallForm";
import DateInput from "../appcarcass/editorParts/DateInput";
import DateTimeInput from "../appcarcass/editorParts/DateTimeInput";

type CrmCallFieldsProps = {
    form: ICrmCallForm;
    callTypes: ILookupItem[];
    answerTypes: ILookupItem[];
    onChange: <K extends keyof ICrmCallForm>(field: K, value: ICrmCallForm[K]) => void;
};

//ზარის ველები კონტრაქტის გარდა (Access-ის FrmCRMCalls): ტიპი, თარიღი და დრო, შედეგი, საუბრის შინაარსი, "უნდა
//გადაიხადოს თარიღამდე". ზარის ფორმაც და ბალანსების გვერდის ზარის ფანჯარაც იყენებს
const CrmCallFields: FC<CrmCallFieldsProps> = ({ form, callTypes, answerTypes, onChange }) => (
    <>
        <Row>
            <Col sm="5">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="callTypeId">ზარის ტიპი</Form.Label>
                    <Form.Select
                        id="callTypeId"
                        required
                        value={form.callTypeId}
                        onChange={(e) => onChange("callTypeId", e.target.value)}
                    >
                        <option value="">-- აირჩიეთ --</option>
                        {callTypes.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>
            </Col>
            <Col sm="3">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="callDate">თარიღი და დრო</Form.Label>
                    <DateTimeInput
                        id="callDate"
                        required
                        value={form.callDate}
                        onChange={(value) => onChange("callDate", value)}
                    />
                </Form.Group>
            </Col>
            <Col sm="4">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="answerTypeId">შედეგი</Form.Label>
                    <Form.Select
                        id="answerTypeId"
                        required
                        value={form.answerTypeId}
                        onChange={(e) => onChange("answerTypeId", e.target.value)}
                    >
                        <option value="">-- აირჩიეთ --</option>
                        {answerTypes.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>
            </Col>
        </Row>
        <Row>
            <Col sm="9">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="callConversation">საუბრის შინაარსი</Form.Label>
                    <Form.Control
                        id="callConversation"
                        as="textarea"
                        rows={3}
                        value={form.callConversation}
                        onChange={(e) => onChange("callConversation", e.target.value)}
                    />
                </Form.Group>
            </Col>
            <Col sm="3">
                <Form.Group className="mb-2">
                    <Form.Label htmlFor="mustPayDate">უნდა გადაიხადოს თარიღამდე</Form.Label>
                    <DateInput
                        id="mustPayDate"
                        value={form.mustPayDate}
                        onChange={(value) => onChange("mustPayDate", value)}
                    />
                </Form.Group>
            </Col>
        </Row>
    </>
);

export default CrmCallFields;
