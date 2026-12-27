//InitialGroupOrderFields.tsx

import type { FC } from "react";
import { Alert, Col, Form, Row } from "react-bootstrap";
import type { IGroupOrderFormLookups } from "../redux/types/groupOrdersTypes";
import type { IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import GroupTeachersTab from "../groups/GroupTeachersTab";
import GroupStudentsTab from "../groups/GroupStudentsTab";
import GroupDayTimePlacesTab from "../groups/GroupDayTimePlacesTab";
import DateInput from "../appcarcass/editorParts/DateInput";
import type { IGroupOrderForm } from "./groupOrderForm";
import { hasInitialOrderOverlaps, type IInitialOrderOverlaps } from "./initialGroupOrderForm";
import GroupOrderGroupFields from "./GroupOrderGroupFields";

type InitialGroupOrderFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    //ჯგუფის სასწავლო წლის კონტრაქტები; undefined, სანამ იტვირთება
    contracts: IGroupStudentContractLookup[] | undefined;
    overlaps: IInitialOrderOverlaps;
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
};

//საწყისი ბრძანება (0, D196), როგორც ჯგუფის რედაქტორი: ჯგუფის ველები, გაუქმების თარიღი და ჯგუფის ყველა სტრიქონი
//თავისი თარიღებით, დასრულებულიც. ჩანართების ნაცვლად სექციებია (როგორც შექმნის ბრძანებაში), რომ ბრაუზერმა ყველა
//არასწორი ველი აჩვენოს. მოსწავლის 4 კვირის საათები ხელით იცვლება, ფასები კი ერთმანეთზეა დამოკიდებული, როგორც ჯგუფის
//ფორმაში
const InitialGroupOrderFields: FC<InitialGroupOrderFieldsProps> = (props) => {
    const { form, lookups, contracts, overlaps, setForm } = props;

    return (
        <>
            <GroupOrderGroupFields
                form={form}
                lookups={lookups}
                setForm={setForm}
                onStudentStatusChange={(studentStatusId) =>
                    setForm((f) => ({ ...f, studentStatusId }))
                }
            />
            <Row className="mb-2">
                <Col sm="2">
                    <Form.Group>
                        <Form.Label htmlFor="voidDate">გაუქმება</Form.Label>
                        <DateInput
                            id="voidDate"
                            value={form.voidDate}
                            onChange={(voidDate) => setForm((f) => ({ ...f, voidDate }))}
                        />
                    </Form.Group>
                </Col>
            </Row>

            <h6 className="mt-2">მასწავლებლები ({form.initialTeachers.length})</h6>
            <GroupTeachersTab
                rows={form.initialTeachers}
                lookups={lookups}
                overlapping={overlaps.teachers}
                onChange={(initialTeachers) => setForm((f) => ({ ...f, initialTeachers }))}
            />

            <h6 className="mt-3">მოსწავლეები ({form.initialStudents.length})</h6>
            <GroupStudentsTab
                rows={form.initialStudents}
                contracts={contracts}
                courseId={form.courseId}
                groupSizeId={form.groupSizeId}
                overlapping={overlaps.students}
                onChange={(initialStudents) => setForm((f) => ({ ...f, initialStudents }))}
            />

            <h6 className="mt-3">განრიგი ({form.dayTimePlaces.length})</h6>
            <GroupDayTimePlacesTab
                rows={form.dayTimePlaces}
                lookups={lookups}
                overlapping={overlaps.dayTimePlaces}
                onChange={(dayTimePlaces) => setForm((f) => ({ ...f, dayTimePlaces }))}
            />

            {hasInitialOrderOverlaps(overlaps) && (
                <Alert variant="warning" className="mt-2">
                    ბრძანება არ შეინახება, სანამ მასწავლებლების, ერთი მოსწავლის ან განრიგის პერიოდები
                    ერთმანეთს ფარავს
                </Alert>
            )}
        </>
    );
};

export default InitialGroupOrderFields;
