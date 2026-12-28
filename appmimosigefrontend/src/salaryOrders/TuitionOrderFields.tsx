//TuitionOrderFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import DateInput from "../appcarcass/editorParts/DateInput";
import StudentContractPicker, { type StudentContractsHook } from "../payments/StudentContractPicker";
import { useGetSalaryOrderFormLookupsQuery } from "../redux/api/salaryOrdersApi";
import type { ISalaryOrderFormLookups } from "../redux/types/salaryOrdersTypes";
import { isFundingPercentValid, studentAcademicYears, studentsOfYear, type ISalaryOrderForm } from "./salaryOrderForm";

//არჩეული წლის მოსწავლეები ფორმის უკვე ჩატვირთული ცნობარებიდან
const useOrderStudents: StudentContractsHook = (academicYearId, { skip }) => {
    const { data, isFetching } = useGetSalaryOrderFormLookupsQuery(undefined, { skip });
    return { data: data && studentsOfYear(data.students, academicYearId), isFetching };
};

type TuitionOrderFieldsProps = {
    form: ISalaryOrderForm;
    lookups: ISalaryOrderFormLookups;
    //გაცემული ხელფასის ბრძანებას მხოლოდ დასრულების თარიღი ეცვლება
    locked: boolean;
    onChange: (changes: Partial<ISalaryOrderForm>) => void;
};

//სწავლის საფასურის ხელფასიდან დაკავება (AppMimosiGe#14): თანამშრომელი (ინდ. მეწარმეც), მოსწავლის კონტრაქტი,
//გააქტიურების თარიღი, ცენტრის დაფინანსების პროცენტი და არასავალდებულო დასრულება
const TuitionOrderFields: FC<TuitionOrderFieldsProps> = ({ form, lookups, locked, onChange }) => {
    const academicYears = studentAcademicYears(lookups.students);
    const academicYearId = form.academicYearId || String(academicYears[0]?.id ?? "");
    const percentInvalid = form.fundingPercent !== "" && !isFundingPercentValid(form.fundingPercent);

    return (
        <>
            <Row>
                <Col sm="5">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="teacherContractId">თანამშრომელი</Form.Label>
                        <Form.Select
                            id="teacherContractId"
                            required
                            disabled={locked}
                            value={form.teacherContractId}
                            onChange={(e) => onChange({ teacherContractId: e.target.value })}
                        >
                            <option value="">-- აირჩიეთ --</option>
                            {lookups.employees.map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </Col>
                <Col sm="7">
                    <StudentContractPicker
                        id="studentContract"
                        label="მოსწავლე (კონტრაქტი)"
                        academicYears={academicYears}
                        academicYearId={academicYearId}
                        studentContractId={form.studentContractId}
                        required
                        disabled={locked}
                        onYearChange={(value) => onChange({ academicYearId: value, studentContractId: "" })}
                        onContractChange={(value) => onChange({ academicYearId, studentContractId: value })}
                        useStudentContracts={useOrderStudents}
                    />
                </Col>
            </Row>
            <Row>
                <Col sm="4">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="orderDate">გააქტიურების თარიღი</Form.Label>
                        <DateInput
                            id="orderDate"
                            required
                            disabled={locked}
                            value={form.orderDate}
                            onChange={(value) => onChange({ orderDate: value })}
                        />
                    </Form.Group>
                </Col>
                <Col sm="4">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="fundingPercent">დაფინანსების პროცენტი</Form.Label>
                        <Form.Control
                            id="fundingPercent"
                            type="text"
                            inputMode="decimal"
                            required
                            disabled={locked}
                            isInvalid={percentInvalid}
                            value={form.fundingPercent}
                            onChange={(e) => onChange({ fundingPercent: e.target.value })}
                        />
                        {percentInvalid ? (
                            <Form.Control.Feedback type="invalid">
                                0-დან 100-მდე, არაუმეტეს 2 ათწილადით
                            </Form.Control.Feedback>
                        ) : (
                            <Form.Text>საფასურის რა ნაწილს ფარავს ცენტრი, 0–100</Form.Text>
                        )}
                    </Form.Group>
                </Col>
                <Col sm="4">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="endDate">დასრულების თარიღი</Form.Label>
                        <DateInput
                            id="endDate"
                            value={form.endDate}
                            onChange={(value) => onChange({ endDate: value })}
                        />
                        <Form.Text>ბოლო მოქმედი დღე; ცარიელი: სასწავლო წლის ბოლომდე</Form.Text>
                    </Form.Group>
                </Col>
            </Row>
            <Form.Text>
                შენახვისას მოსწავლის კონტრაქტის გადახდის რიცხვი ხელფასის დარიცხვის რიცხვი გახდება
            </Form.Text>
        </>
    );
};

export default TuitionOrderFields;
