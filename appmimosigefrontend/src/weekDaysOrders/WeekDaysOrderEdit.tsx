//WeekDaysOrderEdit.tsx

import { useEffect, useState, type FC } from "react";
import { Alert, Button, Col, Form, Row, Spinner, Table } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import DateInput from "../common/DateInput";
import {
    useCreateWeekDaysOrderMutation,
    useDeleteWeekDaysOrderMutation,
    useGetWeekDaysOrderQuery,
    useUpdateWeekDaysOrderMutation,
} from "../redux/api/weekDaysOrdersApi";
import { weekDays } from "./weekDays";
import {
    hasWorkingDay,
    isWeekDaysOrderFormComplete,
    markWeekDay,
    newWeekDaysOrderForm,
    weekDaysOrderDeleteQuestion,
    weekDaysOrderFormToRequest,
    weekDaysOrderToForm,
    type IWeekDaysOrderForm,
    type WeekDayMark,
} from "./weekDaysOrderForm";
import {
    useHasWeekDaysOrdersRight,
    weekDaysOrderEditUrl,
    weekDaysOrderPrintUrl,
    weekDaysOrdersMenuKey,
} from "./weekDaysOrdersMenu";

const marks: { mark: WeekDayMark; label: string }[] = [
    { mark: "isOfficial", label: "ოფიციალური დასვენება" },
    { mark: "isOwn", label: "ჩვენი დასვენება" },
];

type WeekDaysTableProps = {
    form: IWeekDaysOrderForm;
    onMark: (weekDayId: number, mark: WeekDayMark, checked: boolean) => void;
};

//კვირის შვიდი დღე: თითოს ორი დამოუკიდებელი ნიშანი აქვს
const WeekDaysTable: FC<WeekDaysTableProps> = ({ form, onMark }) => (
    <Table bordered size="sm" className="w-auto">
        <thead>
            <tr>
                <th>კვირის დღე</th>
                {marks.map(({ mark, label }) => (
                    <th key={mark}>{label}</th>
                ))}
            </tr>
        </thead>
        <tbody>
            {weekDays.map(({ id, name }) => (
                <tr key={id}>
                    <th>{name}</th>
                    {marks.map(({ mark, label }) => (
                        <td key={mark} className="text-center">
                            <Form.Check
                                aria-label={`${name}: ${label}`}
                                checked={form.days.some((day) => day.weekDayId === id && day[mark])}
                                onChange={(e) => onMark(id, mark, e.target.checked)}
                            />
                        </td>
                    ))}
                </tr>
            ))}
        </tbody>
    </Table>
);

//კვირის დღეების ბრძანება (AppMimosiGe#16): ახალი /weekDaysOrderEdit, შენახული /weekDaysOrderEdit/:orderId. ჩაკეტილი
//მხოლოდ იკითხება
const WeekDaysOrderEdit: FC = () => {
    const { orderId: orderIdParam } = useParams<{ orderId: string }>();
    const orderId = orderIdParam ? Number(orderIdParam) : undefined;
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const hasRight = useHasWeekDaysOrdersRight();

    const { data: order, isFetching: orderLoading } = useGetWeekDaysOrderQuery(orderId ?? 0, {
        skip: !hasRight || orderId === undefined,
    });
    const [createOrder, { isLoading: creating }] = useCreateWeekDaysOrderMutation();
    const [updateOrder, { isLoading: updating }] = useUpdateWeekDaysOrderMutation();
    const [deleteOrder, { isLoading: deleting }] = useDeleteWeekDaysOrderMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [form, setForm] = useState<IWeekDaysOrderForm | null>(null);
    const [formKey, setFormKey] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    //ფორმა ერთხელ ივსება თითო ბრძანებაზე (ან ახალზე), რომ ხელახალმა ჩატვირთვამ შეყვანილი არ წაშალოს
    //რენდერისას და არა ეფექტში (react-hooks/set-state-in-effect)
    const currentKey = orderId === undefined ? "new" : `edit/${orderId}`;
    if (formKey !== currentKey) {
        if (orderId === undefined) {
            setForm(newWeekDaysOrderForm());
            setFormKey(currentKey);
        } else if (order && order.id === orderId && !orderLoading) {
            setForm(weekDaysOrderToForm(order));
            setFormKey(currentKey);
        }
    }

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch, currentKey]);

    if (hasRight === false) return <h5>კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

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

    //წინა შენახვის შეცდომა შეცვლილ ფორმას აღარ ეხება
    function changeForm(change: (current: IWeekDaysOrderForm) => IWeekDaysOrderForm) {
        dispatch(clearAlert(EAlertKind.ApiMutation));
        setForm((current) => (current ? change(current) : current));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!form || locked || !isWeekDaysOrderFormComplete(form)) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        const request = weekDaysOrderFormToRequest(form);
        try {
            if (orderId === undefined) {
                const newId = await createOrder(request).unwrap();
                navigate(weekDaysOrderEditUrl(newId), { replace: true });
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
            navigate(`/${weekDaysOrdersMenuKey}`);
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    return (
        <div>
            <Form onSubmit={handleSubmit}>
                <Row className="mb-2">
                    <Col sm="7">
                        <h5>{saved ? `კვირის დღეების ბრძანება № ${order.number}` : "ახალი კვირის დღეების ბრძანება"}</h5>
                    </Col>
                    <Col sm="5" className="text-end">
                        {saved && (
                            <Link
                                to={weekDaysOrderPrintUrl(order.id)}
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
                        ამ ბრძანების მოქმედების თვის ხელფასი უკვე გაცემულია: ბრძანება აღარ იცვლება და აღარ იშლება
                    </Alert>
                )}

                <fieldset disabled={locked}>
                    <Row>
                        <Col sm="4">
                            <Form.Group className="mb-2">
                                <Form.Label htmlFor="effectiveDate">ამოქმედების თარიღი</Form.Label>
                                <DateInput
                                    id="effectiveDate"
                                    required
                                    value={form.effectiveDate}
                                    onChange={(value) => changeForm((f) => ({ ...f, effectiveDate: value }))}
                                />
                                <Form.Text>ბრძანება შემდეგი ბრძანების ამოქმედებამდე მოქმედებს</Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>
                    <WeekDaysTable
                        form={form}
                        onMark={(weekDayId, mark, checked) =>
                            changeForm((f) => markWeekDay(f, weekDayId, mark, checked))
                        }
                    />
                    <Form.Text>ხელფასის სამუშაო დღეებს მხოლოდ „ჩვენი დასვენება“ აკლდება</Form.Text>
                </fieldset>

                {!hasWorkingDay(form) && (
                    <Alert variant="warning" className="mt-2">
                        ცენტრისთვის კვირის ერთი დღე მაინც სამუშაო უნდა იყოს
                    </Alert>
                )}

                <div className="text-end my-2">
                    <Button variant="secondary" className="me-2" onClick={() => navigate(`/${weekDaysOrdersMenuKey}`)}>
                        <FontAwesomeIcon icon="window-close" /> დახურვა
                    </Button>
                    {!locked && (
                        <Button type="submit" disabled={saving || !isWeekDaysOrderFormComplete(form)}>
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
                    text={weekDaysOrderDeleteQuestion(order.number)}
                    primaryButtonText="დიახ"
                    secondaryButtonText="არა"
                    onConfirmed={handleDelete}
                    onClosed={() => setShowDeleteConfirm(false)}
                />
            )}
        </div>
    );
};

export default WeekDaysOrderEdit;
