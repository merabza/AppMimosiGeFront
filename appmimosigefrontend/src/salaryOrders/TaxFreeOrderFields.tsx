//TaxFreeOrderFields.tsx

import type { FC } from "react";
import { Col, Form, Row } from "react-bootstrap";
import DateInput from "../appcarcass/editorParts/DateInput";
import type { ISalaryOrderEmployee } from "../redux/types/salaryOrdersTypes";
import { assignableEmployees, isTaxFreeAmountValid, type ISalaryOrderForm } from "./salaryOrderForm";
import { SalaryOrderType } from "./salaryOrderType";

type TaxFreeOrderFieldsProps = {
    form: ISalaryOrderForm;
    employees: ISalaryOrderEmployee[];
    onChange: (changes: Partial<ISalaryOrderForm>) => void;
};

//დაუბეგრავი მინიმუმი და მისი გაუქმება (AppMimosiGe#17): თანამშრომელი (ინდ. მეწარმის გარდა), ამოქმედების თარიღი და,
//მინიმუმისას, წლიური თანხა
const TaxFreeOrderFields: FC<TaxFreeOrderFieldsProps> = ({ form, employees, onChange }) => {
    const isMinimum = form.orderType === SalaryOrderType.TaxFreeMinimum;
    const amountInvalid = form.taxFreeAmount !== "" && !isTaxFreeAmountValid(form.taxFreeAmount);

    return (
        <>
            <Row>
                <Col sm="5">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="teacherContractId">თანამშრომელი</Form.Label>
                        <Form.Select
                            id="teacherContractId"
                            required
                            value={form.teacherContractId}
                            onChange={(e) => onChange({ teacherContractId: e.target.value })}
                        >
                            <option value="">-- აირჩიეთ --</option>
                            {assignableEmployees(employees).map((employee) => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </Col>
                <Col sm="3">
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor="orderDate">ამოქმედების თარიღი</Form.Label>
                        <DateInput
                            id="orderDate"
                            required
                            value={form.orderDate}
                            onChange={(value) => onChange({ orderDate: value })}
                        />
                    </Form.Group>
                </Col>
                {isMinimum && (
                    <Col sm="4">
                        <Form.Group className="mb-2">
                            <Form.Label htmlFor="taxFreeAmount">წლიური დაუბეგრავი თანხა</Form.Label>
                            <Form.Control
                                id="taxFreeAmount"
                                type="text"
                                inputMode="decimal"
                                required
                                isInvalid={amountInvalid}
                                value={form.taxFreeAmount}
                                onChange={(e) => onChange({ taxFreeAmount: e.target.value })}
                            />
                            {amountInvalid ? (
                                <Form.Control.Feedback type="invalid">
                                    დადებითი თანხა, არაუმეტეს 2 ათწილადით
                                </Form.Control.Feedback>
                            ) : (
                                <Form.Text>დარიცხული ხელფასი საპენსიოს გარეშე</Form.Text>
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
            <Form.Text>
                {isMinimum
                    ? "ვრცელდება უწყისებზე, რომელთა გადარიცხვის თარიღი ამოქმედების დღეს ან მის შემდეგაა, თანამშრომლის ყველა კონტრაქტით, შემდეგ ასეთ ბრძანებამდე ან გაუქმებამდე"
                    : "უწყისები, რომელთა გადარიცხვის თარიღი ამოქმედების დღეს ან მის შემდეგაა, სრულად დაიბეგრება"}
            </Form.Text>
        </>
    );
};

export default TaxFreeOrderFields;
