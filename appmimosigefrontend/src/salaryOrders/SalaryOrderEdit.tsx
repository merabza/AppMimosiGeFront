//SalaryOrderEdit.tsx

import { useEffect, useState, type FC } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import {
    useCreateSalaryOrderMutation,
    useDeleteSalaryOrderMutation,
    useGetSalaryOrderFormLookupsQuery,
    useGetSalaryOrderQuery,
    useUpdateSalaryOrderMutation,
} from "../redux/api/salaryOrdersApi";
import type { ISalaryOrderFormLookups } from "../redux/types/salaryOrdersTypes";
import DateInput from "../appcarcass/editorParts/DateInput";
import { salaryOrderAmounts, type SalaryAmountField } from "./salaryOrderAmounts";
import {
    amountsToForm,
    assignableEmployees,
    assignmentOptionText,
    isSalaryOrderFormComplete,
    newSalaryOrderForm,
    removableAssignments,
    salaryOrderDeleteQuestion,
    salaryOrderFormToRequest,
    salaryOrderToForm,
    type ISalaryOrderForm,
} from "./salaryOrderForm";
import {
    newSalaryOrderType,
    salaryOrderEditUrl,
    salaryOrderPrintUrl,
    salaryOrdersMenuKey,
    useHasSalaryOrdersRight,
} from "./salaryOrdersMenu";
import { isTaxFreeOrderType, SalaryOrderType, salaryOrderTitle } from "./salaryOrderType";
import TaxFreeOrderFields from "./TaxFreeOrderFields";
import TuitionOrderFields from "./TuitionOrderFields";
import WeekDaysGroup from "./WeekDaysGroup";

const amountFields: { field: SalaryAmountField; label: string }[] = [
    { field: "grossAmount", label: "დარიცხული" },
    { field: "netBase", label: "თანხა" },
    { field: "pension2", label: "საპენსიო 2%" },
    { field: "incomeTax", label: "საშემოსავლო" },
    { field: "netAmount", label: "ხელზე ასაღები" },
];

type AmountsProps = {
    form: ISalaryOrderForm;
    pensionScheme: boolean | null;
    adjusted: boolean;
    onChange: (field: SalaryAmountField, value: string) => void;
    onBlur: (field: SalaryAmountField, value: string) => void;
};

//ხუთი თანხა: ერთის შეყვანის (ველიდან გასვლის) შემდეგ დანარჩენი ითვლება და ბადეზე მრგვალდება (D225). თანამშრომლის
//არჩევამდე თანხები არ ითვლება, საპენსიოში ჩაურთველს საპენსიო არ აქვს
const SalaryOrderAmounts: FC<AmountsProps> = ({ form, pensionScheme, adjusted, onChange, onBlur }) => (
    <>
        <Row>
            {amountFields.map(({ field, label }) => (
                <Col sm key={field}>
                    <Form.Group className="mb-2">
                        <Form.Label htmlFor={field}>{label}</Form.Label>
                        {/* ტექსტის ველი: number-ის ველს React რიცხვით ტოლ მნიშვნელობაზე არ ცვლის ("1250" → "1250.00"),
                            აქ კი გამოთვლილი და დამრგვალებული თანხა ზუსტად უნდა ჩანდეს */}
                        <Form.Control
                            id={field}
                            type="text"
                            inputMode="decimal"
                            value={form[field]}
                            disabled={pensionScheme === null || (field === "pension2" && !pensionScheme)}
                            onChange={(e) => onChange(field, e.target.value)}
                            onBlur={(e) => onBlur(field, e.target.value)}
                        />
                    </Form.Group>
                </Col>
            ))}
        </Row>
        {pensionScheme === null && <Form.Text>ჯერ თანამშრომელი აირჩიეთ</Form.Text>}
        {adjusted && (
            <Form.Text>
                შეყვანილი თანხა უწყისის დამრგვალებაზე გასწორდა: საპენსიოში ჩართულის ხელფასი 2.50 ლარის ჯერადი
                დარიცხულით (2 ლარის ჯერადი „თანხით“) ითვლება, სხვისი 0.05 ლარის ჯერადით (0.04 ლარის ჯერადი „თანხით“)
            </Form.Text>
        )}
    </>
);

type RemovalProps = {
    form: ISalaryOrderForm;
    lookups: ISalaryOrderFormLookups;
    removalOrderId: number | null;
    onChange: (value: string) => void;
};

//მოხსნა: მოსახსნელი დანიშვნა (ჯერ მოუხსნელი, შეცვლისას ამავე ბრძანებით მოხსნილიც)
const RemovalAssignment: FC<RemovalProps> = ({ form, lookups, removalOrderId, onChange }) => (
    <Form.Group className="mb-2">
        <Form.Label htmlFor="assignmentOrderId">მოსახსნელი დანიშვნა</Form.Label>
        <Form.Select
            id="assignmentOrderId"
            required
            value={form.assignmentOrderId}
            onChange={(e) => onChange(e.target.value)}
        >
            <option value="">-- აირჩიეთ --</option>
            {removableAssignments(lookups.assignments, removalOrderId).map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                    {assignmentOptionText(assignment)}
                </option>
            ))}
        </Form.Select>
    </Form.Group>
);

//ხელფასის ბრძანება (D223): ახალი /salaryOrderEdit?orderType=1…5, შენახული /salaryOrderEdit/:orderId.
//ჩაკეტილი (D230) და მოხსნილი დანიშვნა მხოლოდ იკითხება; სწავლის საფასურის ჩაკეტილ ბრძანებას (AppMimosiGe#14)
//დასრულების თარიღი მაინც ეცვლება
const SalaryOrderEdit: FC = () => {
    const { orderId: orderIdParam } = useParams<{ orderId: string }>();
    const orderId = orderIdParam ? Number(orderIdParam) : undefined;
    const [searchParams] = useSearchParams();
    const newOrderType = orderId === undefined ? newSalaryOrderType(searchParams) : null;
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const hasRight = useHasSalaryOrdersRight();

    const { data: lookups } = useGetSalaryOrderFormLookupsQuery(undefined, { skip: !hasRight });
    const { data: order, isFetching: orderLoading } = useGetSalaryOrderQuery(orderId ?? 0, {
        skip: !hasRight || orderId === undefined,
    });
    const [createOrder, { isLoading: creating }] = useCreateSalaryOrderMutation();
    const [updateOrder, { isLoading: updating }] = useUpdateSalaryOrderMutation();
    const [deleteOrder, { isLoading: deleting }] = useDeleteSalaryOrderMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [form, setForm] = useState<ISalaryOrderForm | null>(null);
    const [formKey, setFormKey] = useState<string | null>(null);
    const [adjusted, setAdjusted] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    //ფორმა ერთხელ ივსება თითო ბრძანებაზე (ან ახალზე), რომ ხელახალმა ჩატვირთვამ შეყვანილი არ წაშალოს
    //რენდერისას და არა ეფექტში (react-hooks/set-state-in-effect)
    const currentKey = orderId === undefined ? `new/${newOrderType}` : `edit/${orderId}`;
    if (formKey !== currentKey) {
        if (orderId === undefined) {
            if (newOrderType !== null) {
                setForm(newSalaryOrderForm(newOrderType));
                setFormKey(currentKey);
                setAdjusted(false);
            }
        } else if (order && order.id === orderId && !orderLoading) {
            setForm(salaryOrderToForm(order));
            setFormKey(currentKey);
            setAdjusted(false);
        }
    }

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch, currentKey]);

    if (hasRight === false) return <h5>ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (orderId === undefined && newOrderType === null) return <h5>ბრძანების სახე არასწორია</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!lookups || !form || formKey !== currentKey) return <Loading />;

    const isTuition = form.orderType === SalaryOrderType.TuitionDeduction;
    const isAssignment = form.orderType === SalaryOrderType.Assignment;
    const employee = lookups.employees.find((e) => String(e.id) === form.teacherContractId);
    const pensionScheme = employee ? employee.pensionScheme : null;
    const saved = orderId !== undefined && order !== undefined;
    const locked = saved && order.isLocked;
    const removed = saved && order.removalOrderId !== null;
    const readOnly = locked || removed;
    const canSave = !readOnly || (isTuition && locked);
    const saving = creating || updating;
    const title = salaryOrderTitle(form.orderType);

    const setField = <K extends keyof ISalaryOrderForm>(field: K, value: ISalaryOrderForm[K]) =>
        setForm((f) => (f ? { ...f, [field]: value } : f));

    //ერთი თანხიდან ხუთივე, ბადეზე ზემოთ დამრგვალებით
    function recalculate(field: SalaryAmountField, value: string, pension: boolean | null) {
        if (pension === null) return;
        const amounts = salaryOrderAmounts(field, value, pension);
        if (amounts === null) return;
        setForm((f) => (f ? { ...f, ...amountsToForm(amounts) } : f));
        setAdjusted(Math.abs(Number(value) - amounts[field]) >= 0.005);
    }

    //საპენსიოში ჩართულობა თანხებს ცვლის: დარიცხულიდან თავიდან ითვლება
    function changeEmployee(value: string) {
        setField("teacherContractId", value);
        const nextEmployee = lookups?.employees.find((e) => String(e.id) === value);
        if (nextEmployee && form?.grossAmount) recalculate("grossAmount", form.grossAmount, nextEmployee.pensionScheme);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!form || !canSave || !isSalaryOrderFormComplete(form)) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        const request = salaryOrderFormToRequest(form);
        try {
            if (orderId === undefined) {
                const newId = await createOrder(request).unwrap();
                navigate(salaryOrderEditUrl(newId), { replace: true });
            } else await updateOrder({ orderId, request }).unwrap();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    async function handleDelete() {
        setShowDeleteConfirm(false);
        if (orderId === undefined) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await deleteOrder(orderId).unwrap();
            navigate(`/${salaryOrdersMenuKey}`);
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    return (
        <div>
            <Form onSubmit={handleSubmit}>
                <Row className="mb-2">
                    <Col sm="7">
                        <h5>{saved ? `${title} № ${order.number}` : `ახალი ${title}`}</h5>
                    </Col>
                    <Col sm="5" className="text-end">
                        {saved && (
                            <Link
                                to={salaryOrderPrintUrl(order.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline-secondary me-2"
                            >
                                <FontAwesomeIcon icon="print" /> ბეჭდვის ფორმა
                            </Link>
                        )}
                        {saved && !readOnly && (
                            <Button variant="danger" onClick={() => setShowDeleteConfirm(true)} disabled={deleting}>
                                <FontAwesomeIcon icon="trash" /> წაშლა
                                {deleting && <Spinner size="sm" animation="border" />}
                            </Button>
                        )}
                    </Col>
                </Row>

                {locked && (
                    <Alert variant="info">
                        {isTuition
                            ? "ამ ბრძანებით დათვლილი ხელფასი უკვე გაცემულია: ბრძანება აღარ იშლება და მხოლოდ დასრულების თარიღი ეცვლება"
                            : "ამ ბრძანებით დათვლილი ხელფასი უკვე გაცემულია: ბრძანება აღარ იცვლება და აღარ იშლება"}
                    </Alert>
                )}
                {removed && !locked && (
                    <Alert variant="info">
                        დანიშვნას მოხსნის ბრძანება აქვს: ის აღარ იცვლება და აღარ იშლება, სანამ მოხსნა არ წაიშლება
                    </Alert>
                )}

                {isTuition && (
                    <TuitionOrderFields
                        form={form}
                        lookups={lookups}
                        locked={locked}
                        onChange={(changes) => setForm((f) => (f ? { ...f, ...changes } : f))}
                    />
                )}
                <fieldset disabled={readOnly} hidden={isTuition}>
                    {isTuition ? null : isTaxFreeOrderType(form.orderType) ? (
                        <TaxFreeOrderFields
                            form={form}
                            employees={lookups.employees}
                            onChange={(changes) => setForm((f) => (f ? { ...f, ...changes } : f))}
                        />
                    ) : isAssignment ? (
                        <>
                            <Row>
                                <Col sm="5">
                                    <Form.Group className="mb-2">
                                        <Form.Label htmlFor="teacherContractId">თანამშრომელი</Form.Label>
                                        <Form.Select
                                            id="teacherContractId"
                                            required
                                            value={form.teacherContractId}
                                            onChange={(e) => changeEmployee(e.target.value)}
                                        >
                                            <option value="">-- აირჩიეთ --</option>
                                            {assignableEmployees(lookups.employees).map((e) => (
                                                <option key={e.id} value={e.id}>
                                                    {e.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col sm="4">
                                    <Form.Group className="mb-2">
                                        <Form.Label htmlFor="salaryPartTypeId">ხელფასის სახე</Form.Label>
                                        <Form.Select
                                            id="salaryPartTypeId"
                                            required
                                            value={form.salaryPartTypeId}
                                            onChange={(e) => setField("salaryPartTypeId", e.target.value)}
                                        >
                                            <option value="">-- აირჩიეთ --</option>
                                            {lookups.salaryTypes.map((t) => (
                                                <option key={t.id} value={t.id}>
                                                    {t.name}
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
                                            onChange={(value) => setField("orderDate", value)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <SalaryOrderAmounts
                                form={form}
                                pensionScheme={pensionScheme}
                                adjusted={adjusted}
                                onChange={(field, value) => setField(field, value)}
                                onBlur={(field, value) => recalculate(field, value, pensionScheme)}
                            />
                            {/* თანამშრომლის სამუშაო კვირის დღეები (AppMimosiGe#16): ერთი მაინც სავალდებულოა */}
                            <WeekDaysGroup
                                id="workingWeekDay"
                                label="სამუშაო დღეები"
                                weekDayIds={form.workingWeekDayIds}
                                onChange={(weekDayIds) => setField("workingWeekDayIds", weekDayIds)}
                                error={form.workingWeekDayIds.length === 0 ? "ერთი სამუშაო დღე მაინც მონიშნეთ" : null}
                                note="არასრული თვის ხელფასი ამ დღეების მიხედვით ითვლება"
                            />
                        </>
                    ) : (
                        <Row>
                            <Col sm="9">
                                <RemovalAssignment
                                    form={form}
                                    lookups={lookups}
                                    removalOrderId={orderId ?? null}
                                    onChange={(value) => setField("assignmentOrderId", value)}
                                />
                            </Col>
                            <Col sm="3">
                                <Form.Group className="mb-2">
                                    <Form.Label htmlFor="orderDate">მოხსნის თარიღი</Form.Label>
                                    <DateInput
                                        id="orderDate"
                                        required
                                        value={form.orderDate}
                                        onChange={(value) => setField("orderDate", value)}
                                    />
                                    <Form.Text>პირველი დღე ხელფასის გარეშე</Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>
                    )}
                </fieldset>

                <div className="text-end my-2">
                    <Button variant="secondary" className="me-2" onClick={() => navigate(`/${salaryOrdersMenuKey}`)}>
                        <FontAwesomeIcon icon="window-close" /> დახურვა
                    </Button>
                    {canSave && (
                        <Button type="submit" disabled={saving || !isSalaryOrderFormComplete(form)}>
                            <FontAwesomeIcon icon="save" />
                            {orderId === undefined ? " შექმნა" : " შენახვა"}
                            {saving && <Spinner size="sm" animation="border" />}
                        </Button>
                    )}
                </div>
            </Form>

            <AlertMessages alertKind={EAlertKind.ApiMutation} />

            {saved && (
                <MessageBox
                    show={showDeleteConfirm}
                    title="იშლება ბრძანება"
                    text={salaryOrderDeleteQuestion(order.number)}
                    primaryButtonText="დიახ"
                    secondaryButtonText="არა"
                    onConfirmed={handleDelete}
                    onClosed={() => setShowDeleteConfirm(false)}
                />
            )}
        </div>
    );
};

export default SalaryOrderEdit;
