//SalaryDayOrderEdit.tsx

import { useEffect, useState, type FC } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import DateInput from "../appcarcass/editorParts/DateInput";
import {
    useCreateSalaryDayOrderMutation,
    useDeleteSalaryDayOrderMutation,
    useGetSalaryDayOrderQuery,
    useUpdateSalaryDayOrderMutation,
} from "../redux/api/salaryDayOrdersApi";
import {
    hasOfficialWorkingWeekDay,
    isSalaryDayOrderFormComplete,
    newSalaryDayOrderForm,
    salaryDayOrderFormToRequest,
    salaryDayOrderToForm,
    withSalaryDay,
    type ISalaryDayOrderForm,
} from "./salaryDayOrderForm";
import { SalaryMonthKind, salaryMonthKinds } from "./salaryMonthKind";
import { salaryOrderDeleteQuestion } from "./salaryOrderForm";
import {
    salaryDayOrderEditUrl,
    salaryDayOrderPrintUrl,
    salaryOrdersMenuKey,
    useHasSalaryOrdersRight,
} from "./salaryOrdersMenu";
import WeekDaysGroup from "./WeekDaysGroup";

//ხელფასის დარიცხვის რიცხვის ბრძანება (AppMimosiGe#15): ახალი /salaryDayOrderEdit, შენახული
///salaryDayOrderEdit/:orderId. ჩაკეტილი მხოლოდ იკითხება
const SalaryDayOrderEdit: FC = () => {
    const { orderId: orderIdParam } = useParams<{ orderId: string }>();
    const orderId = orderIdParam ? Number(orderIdParam) : undefined;
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const hasRight = useHasSalaryOrdersRight();

    const { data: order, isFetching: orderLoading } = useGetSalaryDayOrderQuery(orderId ?? 0, {
        skip: !hasRight || orderId === undefined,
    });
    const [createOrder, { isLoading: creating }] = useCreateSalaryDayOrderMutation();
    const [updateOrder, { isLoading: updating }] = useUpdateSalaryDayOrderMutation();
    const [deleteOrder, { isLoading: deleting }] = useDeleteSalaryDayOrderMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [form, setForm] = useState<ISalaryDayOrderForm | null>(null);
    const [formKey, setFormKey] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    //ფორმა ერთხელ ივსება თითო ბრძანებაზე (ან ახალზე), რომ ხელახალმა ჩატვირთვამ შეყვანილი არ წაშალოს
    //რენდერისას და არა ეფექტში (react-hooks/set-state-in-effect)
    const currentKey = orderId === undefined ? "new" : `edit/${orderId}`;
    if (formKey !== currentKey) {
        if (orderId === undefined) {
            setForm(newSalaryDayOrderForm);
            setFormKey(currentKey);
        } else if (order && order.id === orderId && !orderLoading) {
            setForm(salaryDayOrderToForm(order));
            setFormKey(currentKey);
        }
    }

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch, currentKey]);

    if (hasRight === false) return <h5>ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!hasRight || !form || formKey !== currentKey) return <Loading />;

    const saved = orderId !== undefined && order !== undefined;
    const locked = saved && order.isLocked;
    const saving = creating || updating;

    const setField = <K extends keyof ISalaryDayOrderForm>(field: K, value: ISalaryDayOrderForm[K]) =>
        setForm((f) => (f ? { ...f, [field]: value } : f));

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!form || locked || !isSalaryDayOrderFormComplete(form)) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        const request = salaryDayOrderFormToRequest(form);
        try {
            if (orderId === undefined) {
                const newId = await createOrder(request).unwrap();
                navigate(salaryDayOrderEditUrl(newId), { replace: true });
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
                        <h5>
                            {saved
                                ? `ხელფასის დარიცხვის რიცხვის ბრძანება № ${order.number}`
                                : "ახალი ხელფასის დარიცხვის რიცხვის ბრძანება"}
                        </h5>
                    </Col>
                    <Col sm="5" className="text-end">
                        {saved && (
                            <Link
                                to={salaryDayOrderPrintUrl(order.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline-secondary me-2"
                            >
                                <FontAwesomeIcon icon="print" /> ბეჭდვის ფორმა
                            </Link>
                        )}
                        {saved && !locked && (
                            <Button variant="danger" onClick={() => setShowDeleteConfirm(true)} disabled={deleting}>
                                <FontAwesomeIcon icon="trash" /> წაშლა
                                {deleting && <Spinner size="sm" animation="border" />}
                            </Button>
                        )}
                    </Col>
                </Row>

                {locked && (
                    <Alert variant="info">
                        ამ ბრძანების მოქმედების პერიოდის ხელფასი უკვე გაცემულია: ბრძანება აღარ იცვლება და აღარ
                        იშლება. სხვა რიცხვისთვის ახალი ბრძანება გამოეცით
                    </Alert>
                )}

                <fieldset disabled={locked}>
                    <Row>
                        <Col sm="4">
                            <Form.Group className="mb-2">
                                <Form.Label htmlFor="orderDate">მოქმედების დაწყების თარიღი</Form.Label>
                                <DateInput
                                    id="orderDate"
                                    required
                                    value={form.orderDate}
                                    onChange={(value) => setField("orderDate", value)}
                                />
                                <Form.Text>ბრძანება მოქმედებს, სანამ სხვა ასეთი ბრძანება არ ამოქმედდება</Form.Text>
                            </Form.Group>
                        </Col>
                        <Col sm="4">
                            <Form.Group className="mb-2">
                                <Form.Label htmlFor="salaryDay">დარიცხვის რიცხვი</Form.Label>
                                <Form.Control
                                    id="salaryDay"
                                    type="number"
                                    min={1}
                                    max={31}
                                    required
                                    value={form.salaryDay}
                                    onChange={(e) => {
                                        const salaryDay = e.target.value;
                                        setForm((f) => (f ? withSalaryDay(f, salaryDay) : f));
                                    }}
                                />
                                <Form.Text>თუ თვეს ეს რიცხვი არ აქვს, თვის ბოლო დღე მოქმედებს</Form.Text>
                            </Form.Group>
                        </Col>
                        <Col sm="4">
                            <Form.Group className="mb-2">
                                <Form.Label htmlFor="monthKind">რომელი თვის ხელფასი</Form.Label>
                                <Form.Select
                                    id="monthKind"
                                    value={form.monthKind}
                                    onChange={(e) => setField("monthKind", Number(e.target.value))}
                                >
                                    {salaryMonthKinds.map(({ id, name }) => (
                                        <option key={id} value={id}>
                                            {name}
                                        </option>
                                    ))}
                                </Form.Select>
                                {form.monthKind === SalaryMonthKind.Current && (
                                    <Form.Text className="text-danger">
                                        მიმდინარე თვით დარიცხვა არ შეიძლება
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                    <WeekDaysGroup
                        id="officialNonWorkingWeekDay"
                        label="ოფიციალურად არასამუშაო დღეები"
                        weekDayIds={form.officialNonWorkingWeekDayIds}
                        onChange={(weekDayIds) => setField("officialNonWorkingWeekDayIds", weekDayIds)}
                        error={hasOfficialWorkingWeekDay(form) ? null : "ერთი დღე მაინც სამუშაო უნდა იყოს"}
                        note="ამ დღეებში და ოფიციალურ უქმეებზე ხელფასი არ გადაირიცხება: გადარიცხვა წინა უახლოეს სამუშაო დღეს გადადის"
                    />
                    <WeekDaysGroup
                        id="ownNonWorkingWeekDay"
                        label="ჩვენი არასამუშაო დღეები"
                        weekDayIds={form.ownNonWorkingWeekDayIds}
                        onChange={(weekDayIds) => setField("ownNonWorkingWeekDayIds", weekDayIds)}
                        note="ბრძანებაში იწერება, თარიღების გამოთვლაში არ მონაწილეობს"
                    />
                </fieldset>

                <div className="text-end my-2">
                    <Button variant="secondary" className="me-2" onClick={() => navigate(`/${salaryOrdersMenuKey}`)}>
                        <FontAwesomeIcon icon="window-close" /> დახურვა
                    </Button>
                    {!locked && (
                        <Button type="submit" disabled={saving || !isSalaryDayOrderFormComplete(form)}>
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

export default SalaryDayOrderEdit;
