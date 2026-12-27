//GroupOrderEdit.tsx

import { useEffect, useMemo, useState, type FC } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import { buildErrorMessage } from "../appcarcass/redux/types/errorTypes";
import {
    useCreateGroupOrderMutation,
    useDeleteGroupOrderMutation,
    useGetGroupOrderEditLookupsQuery,
    useGetGroupOrderFormLookupsQuery,
    useGetGroupOrderQuery,
    useUpdateGroupOrderMutation,
} from "../redux/api/groupOrdersApi";
import { formatDate, todayDateInputValue } from "../studentContracts/dateFormat";
import { useDefaultAcademicYearId } from "../academicYear/academicYearChoice";
import DateInput from "../appcarcass/editorParts/DateInput";
import {
    groupOrderFormToRequest,
    groupOrderLookupsArgs,
    groupOrderToForm,
    type IGroupOrderForm,
    type IOrderStudentLine,
    isCreateOrderPaused,
    newGroupOrderForm,
    repeatedWeekDayKeys,
    usesOwnScheduleHours,
    withGroupState,
    withLinesWeeklyHours,
} from "./groupOrderForm";
import {
    hasInitialOrderOverlaps,
    initialGroupFirstActiveDay,
    initialOrderDate,
    initialOrderOverlaps,
} from "./initialGroupOrderForm";
import { groupOrderEditability } from "./groupOrderEditability";
import {
    createOrderPauseMessage,
    deleteOrderConfirmText,
    groupOrderStatusText,
} from "./groupOrderMessages";
import { GroupOrderType, groupOrderTypeName, groupOrderTypes } from "./groupOrderTypes";
import { isGroupOrderPrintable } from "./groupOrderPrintText";
import {
    groupOrderPrintUrl,
    groupOrdersMenuKey,
    newGroupOrderParams,
    useCanChangePastGroupOrders,
    useHasGroupOrdersRight,
} from "./groupOrdersMenu";
import CreateGroupOrderFields from "./CreateGroupOrderFields";
import GroupChangeOrderFields from "./GroupChangeOrderFields";
import InitialGroupOrderFields from "./InitialGroupOrderFields";

//ბრძანების რედაქტორი (GROUP_ORDERS.md §4): საერთო ველები (თარიღი, ნომერი, გამოცემის თარიღი, სტატუსი) და ტიპის ნაწილი.
//ახალი ბრძანება: /groupOrderEdit?orderType=N[&groupId=M], შენახული: /groupOrderEdit/:orderId. შეცვლა აღარ შეიძლება
//(თარიღის ან უფლების გამო, D184) ან ტიპი უცნობია: ბრძანება მხოლოდ სანახავია
const GroupOrderEdit: FC = () => {
    const { orderId: orderIdParam } = useParams<{ orderId: string }>();
    const orderId = orderIdParam ? Number(orderIdParam) : undefined;
    const [searchParams] = useSearchParams();
    const { orderType: newOrderType, groupId: newGroupId } = useMemo(
        () => newGroupOrderParams(searchParams),
        [searchParams]
    );
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    const hasRight = useHasGroupOrdersRight();
    const canChangePastOrders = useCanChangePastGroupOrders();

    //წლები, მიმდინარე წელი და უცვლელი სიები (სიის გვერდთან საერთო ქეში)
    const { data: lookups } = useGetGroupOrderFormLookupsQuery({}, { skip: !hasRight });
    //გლობალურად არჩეული (ზედა მენიუ) ან მიმდინარე სასწავლო წელი (ნაწილი 20)
    const defaultAcademicYearId = useDefaultAcademicYearId(lookups);
    const { data: order, isFetching: orderLoading } = useGetGroupOrderQuery(orderId ?? 0, {
        skip: !hasRight || orderId === undefined,
    });
    const [createGroupOrder, { isLoading: creating }] = useCreateGroupOrderMutation();
    const [updateGroupOrder, { isLoading: updating }] = useUpdateGroupOrderMutation();
    const [deleteGroupOrder, { isLoading: deleting }] = useDeleteGroupOrderMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [form, setForm] = useState<IGroupOrderForm | null>(null);
    //შენახული ბრძანების ხაზები: მოხსნილი და ხელახლა მონიშნული მოსწავლე თავის ხაზს (და სტრიქონს) იბრუნებს
    const [savedLines, setSavedLines] = useState<IOrderStudentLine[]>([]);
    const [formKey, setFormKey] = useState<string | null>(null);
    //მოსწავლის სტატუსი, რომლის კოდის შეთავაზებასაც ცარიელი კოდი ელოდება (D186)
    const [codeSuggestionFor, setCodeSuggestionFor] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const orderType = orderId === undefined ? newOrderType : (order?.orderType ?? null);
    //უცნობი ტიპი (ახალი სერვერიდან) მხოლოდ საერთო ველებით ჩანს
    const isEditorType = orderType !== null && groupOrderTypes.includes(orderType);

    //ცნობარები ფორმის მიხედვით: წლის ჯგუფები და კონტრაქტები, ჯგუფების მდგომარეობა, ნაგულისხმევი ტარიფი, კოდის
    //შეთავაზება. მდგომარეობა სხვა მომხმარებლის ბრძანებებზეა დამოკიდებული, ამიტომ ყოველ გახსნაზე იტვირთება
    const {
        data: editLookups,
        currentData: currentLookups,
        error: editLookupsError,
        isFetching: editLookupsFetching,
    } = useGetGroupOrderEditLookupsQuery(form ? groupOrderLookupsArgs(form, orderId) : {}, {
        skip: !hasRight || !form || !isEditorType,
        refetchOnMountOrArgChange: true,
    });

    //ფორმა ერთხელ ივსება თითო ბრძანებაზე (ან ახალზე), რომ ხელახალმა ჩატვირთვამ შეყვანილი არ წაშალოს
    //რენდერისას და არა ეფექტში (react-hooks/set-state-in-effect)
    const currentKey =
        orderId === undefined ? `new/${newOrderType}/${newGroupId}` : `edit/${orderId}`;
    if (formKey !== currentKey && lookups) {
        if (orderId === undefined) {
            if (newOrderType !== null) {
                setForm(
                    newGroupOrderForm(
                        newOrderType,
                        todayDateInputValue(),
                        defaultAcademicYearId,
                        newGroupId
                    )
                );
                setSavedLines([]);
                setCodeSuggestionFor(null);
                setFormKey(currentKey);
            }
        } else if (order && order.id === orderId && !orderLoading) {
            const loaded = groupOrderToForm(order);
            setForm(loaded);
            setSavedLines(loaded.students);
            setCodeSuggestionFor(null);
            setFormKey(currentKey);
        }
    }

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch, currentKey]);

    const groupState = currentLookups?.group ?? null;

    //ჯგუფის გვერდიდან გახსნილი ახალი ბრძანება: სიის წელი ჯგუფის წელია
    useEffect(() => {
        if (!groupState) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- მოსული მონაცემი უკვე შევსებულ ფორმას არგებს (ეფექტები რიგით)
        setForm((f) =>
            f && f.academicYearId === "" && f.groupId === groupState.grpId.toString()
                ? { ...f, academicYearId: groupState.academicYearId.toString() }
                : f
        );
    }, [groupState]);

    //ჯგუფის მდგომარეობა ფორმაში: 6-ისა და 10-ის ახალი განრიგი ნაგულისხმევად მოქმედია, 10-ში ყველა მოქმედი მოსწავლეა,
    //9-ში მოქმედი მასწავლებელი (withGroupState). სხვა ჯგუფის მდგომარეობა (ჯგუფი ახლახან შეიცვალა) არ გამოიყენება
    useEffect(() => {
        if (!groupState) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- მოსული მონაცემი უკვე შევსებულ ფორმას არგებს (ეფექტები რიგით)
        setForm((f) =>
            f && f.groupId === groupState.grpId.toString()
                ? withGroupState(f, groupState, savedLines)
                : f
        );
    }, [groupState, savedLines]);

    //ხაზების კვირის საათები (3, 5, 8): ჯგუფის ან გადაყვანის სამიზნის განრიგიდან. მათი ცვლილება ხაზების გადასახადს
    //გადაითვლის (D187). შექმნისა და კვირის საათების ბრძანებაში საათებს საკუთარი განრიგი იძლევა
    const linesWeeklyHours =
        orderType === GroupOrderType.TransferStudents
            ? currentLookups?.targetGroup?.weeklyHours
            : groupState?.weeklyHours;
    useEffect(() => {
        if (linesWeeklyHours === undefined) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- მოსული მონაცემი უკვე შევსებულ ფორმას არგებს (ეფექტები რიგით)
        setForm((f) =>
            f && !usesOwnScheduleHours(f.orderType) ? withLinesWeeklyHours(f, linesWeeklyHours) : f
        );
    }, [linesWeeklyHours]);

    //სტატუსის არჩევის შემდეგ მოსული შეთავაზება ცარიელ კოდს ავსებს (D186)
    const suggestedGroupCode = currentLookups?.suggestedGroupCode ?? null;
    const suggestionArrived = currentLookups !== undefined && !editLookupsFetching;
    useEffect(() => {
        if (codeSuggestionFor === null || !suggestionArrived) return;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- მოსული შეთავაზება უკვე შევსებულ ფორმას ავსებს (ეფექტები რიგით)
        setForm((f) =>
            f &&
            f.groupCode.trim() === "" &&
            f.studentStatusId === codeSuggestionFor &&
            suggestedGroupCode !== null
                ? { ...f, groupCode: suggestedGroupCode }
                : f
        );
        setCodeSuggestionFor(null);
    }, [codeSuggestionFor, suggestionArrived, suggestedGroupCode]);

    //სიაზე იმავე ფილტრით დაბრუნება; პირდაპირ გახსნილი ფორმიდან (ისტორიის გარეშე) სიაზე
    function close() {
        if (location.key === "default") navigate(`/${groupOrdersMenuKey}`);
        else navigate(-1);
    }

    const closeButton = (
        <Button variant="secondary" className="me-2" onClick={close}>
            <FontAwesomeIcon icon="window-close" /> დახურვა
        </Button>
    );

    if (hasRight === false) return <h5>ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (orderId === undefined && newOrderType === null)
        return (
            <div>
                <h5>ახალი ბრძანება</h5>
                <Alert variant="danger">ბრძანების ტიპი არასწორია</Alert>
                {closeButton}
            </div>
        );

    if (!lookups || !form || formKey !== currentKey) return <Loading />;

    const editability = groupOrderEditability(order, todayDateInputValue(), canChangePastOrders);
    const readOnly = !isEditorType || editability.readOnly;
    const saving = creating || updating;
    const lookupsErrors = editLookupsError ? buildErrorMessage(editLookupsError) : [];
    const isInitialOrder = form.orderType === GroupOrderType.Initial;
    const isCreateOrder = form.orderType === GroupOrderType.CreateGroup;
    const pauseMessage = isCreateOrder
        ? createOrderPauseMessage(order?.isPaused, isCreateOrderPaused(form))
        : null;
    const initialOverlaps = isInitialOrder ? initialOrderOverlaps(form) : null;
    //ახალი განრიგის ყველა სტრიქონი ბრძანების თარიღიდან იწყება (1, 6, 10)
    const hasNewSchedule =
        isCreateOrder ||
        form.orderType === GroupOrderType.ChangeSchedule ||
        form.orderType === GroupOrderType.ChangeWeeklyHours;

    //შეთავაზება მხოლოდ ცარიელ კოდს ავსებს: კოდი შეიძლება მის მოსვლამდეც აიკრიფოს
    function changeStudentStatus(studentStatusId: string) {
        setForm((f) => (f ? { ...f, studentStatusId } : f));
        setCodeSuggestionFor(studentStatusId);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!form) return;
        //ერთი კვირის დღე ორჯერ ან გადამფარავი პერიოდები: გაფრთხილება სტრიქონებთან უკვე ჩანს, სერვერიც უარს იტყოდა (D55)
        if (hasNewSchedule && repeatedWeekDayKeys(form.dayTimePlaces).size > 0) return;
        if (initialOverlaps && hasInitialOrderOverlaps(initialOverlaps)) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        const request = groupOrderFormToRequest(form);
        try {
            if (orderId === undefined) await createGroupOrder(request).unwrap();
            else await updateGroupOrder({ orderId, request }).unwrap();
            close();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს (409 ბრძანების ნომრით, D185)
        }
    }

    async function handleDelete() {
        setShowDeleteConfirm(false);
        if (orderId === undefined) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await deleteGroupOrder(orderId).unwrap();
            close();
        } catch {
            //მაგალითად, შექმნის ბრძანების ჯგუფს გადაყვანა აკავშირებს (D191)
        }
    }

    const typeName = groupOrderTypeName(form.orderType);
    const plainField = (id: string, caption: string, value: string) => (
        <Form.Group className="mb-2">
            <Form.Label htmlFor={id}>{caption}</Form.Label>
            <Form.Control id={id} plaintext readOnly value={value} />
        </Form.Group>
    );

    return (
        <Form onSubmit={handleSubmit}>
            <Row className="mb-2">
                <Col sm="8">
                    <h5>
                        {orderId === undefined
                            ? `ახალი ბრძანება: ${typeName}`
                            : `ბრძანება${order?.number ? ` № ${order.number}` : ""}: ${typeName}`}
                    </h5>
                </Col>
                <Col sm="4" className="text-end">
                    {/* შენახული ბრძანება იბეჭდება, სანახავიც (D193, D215); ახალ ჩანართში, რომ ფორმაში შეყვანილი
                        არ დაიკარგოს */}
                    {orderId !== undefined && order && isGroupOrderPrintable(order) && (
                        <Link
                            className="btn btn-outline-primary me-2"
                            to={groupOrderPrintUrl(orderId)}
                            target="_blank"
                            title="ბეჭდვის ფორმა იხსნება ახალ ჩანართში"
                        >
                            <FontAwesomeIcon icon="print" /> ბეჭდვის ფორმა
                        </Link>
                    )}
                    {orderId !== undefined && !readOnly && editability.canDelete && (
                        <Button
                            variant="danger"
                            onClick={() => setShowDeleteConfirm(true)}
                            disabled={deleting}
                        >
                            <FontAwesomeIcon icon="trash" /> წაშლა
                            {deleting && <Spinner size="sm" animation="border" />}
                        </Button>
                    )}
                </Col>
            </Row>

            {!isEditorType && (
                <Alert variant="info">
                    ამ ტიპის ბრძანება რედაქტორში არ იცვლება: ჩანს მხოლოდ მისი საერთო ველები
                </Alert>
            )}
            {isEditorType && editability.reason && (
                <Alert variant="info">{editability.reason}</Alert>
            )}

            <fieldset disabled={readOnly}>
                <Row>
                    <Col sm="2">
                        <Form.Group className="mb-2">
                            <Form.Label htmlFor="orderDate">ბრძანების თარიღი</Form.Label>
                            {/* D222: საწყისი ბრძანების თარიღი ჯგუფის პირველი მოქმედი დღეა და სტრიქონებით ითვლება */}
                            <DateInput
                                id="orderDate"
                                required
                                disabled={isInitialOrder}
                                min={readOnly ? undefined : editability.minOrderDate}
                                value={isInitialOrder ? initialOrderDate(form) : form.orderDate}
                                onChange={(orderDate) =>
                                    setForm((f) => (f ? { ...f, orderDate } : f))
                                }
                            />
                            {isInitialOrder && (
                                <Form.Text>ჯგუფის პირველი მოქმედი დღე</Form.Text>
                            )}
                        </Form.Group>
                    </Col>
                    <Col sm="2">{plainField("orderNumber", "ნომერი", order?.number ?? "")}</Col>
                    <Col sm="2">
                        {plainField("issueDate", "გამოცემის თარიღი", formatDate(order?.issueDate))}
                    </Col>
                    <Col sm="2">{plainField("orderStatus", "სტატუსი", groupOrderStatusText(order))}</Col>
                    {editLookupsFetching && (
                        <Col sm="1" className="d-flex align-items-center">
                            <Spinner size="sm" animation="border" aria-label="ცნობარები იტვირთება" />
                        </Col>
                    )}
                </Row>

                {lookupsErrors.map((error) => (
                    <Alert key={error.errorCode} variant="danger">
                        {error.errorMessage}
                    </Alert>
                ))}

                {isEditorType && isInitialOrder && initialOverlaps && (
                    <>
                        {initialGroupFirstActiveDay(form) === null && (
                            <Alert variant="warning">
                                სტრიქონებით ჯგუფი არცერთ დღეს არ არის მოქმედი: ბრძანების თარიღი არ
                                იცვლება
                            </Alert>
                        )}
                        <InitialGroupOrderFields
                            form={form}
                            lookups={lookups}
                            contracts={editLookups?.studentContracts}
                            overlaps={initialOverlaps}
                            setForm={(change) => setForm((f) => (f ? change(f) : f))}
                        />
                    </>
                )}
                {isEditorType && isCreateOrder && (
                    <>
                        {pauseMessage && <Alert variant="warning">{pauseMessage}</Alert>}
                        <CreateGroupOrderFields
                            form={form}
                            lookups={lookups}
                            contracts={editLookups?.studentContracts}
                            tariffs={currentLookups?.studentTariffs ?? []}
                            setForm={(change) => setForm((f) => (f ? change(f) : f))}
                            onStudentStatusChange={changeStudentStatus}
                        />
                    </>
                )}
                {isEditorType && !isCreateOrder && !isInitialOrder && (
                    <GroupChangeOrderFields
                        form={form}
                        lookups={lookups}
                        groups={editLookups?.groups ?? []}
                        contracts={editLookups?.studentContracts}
                        current={currentLookups}
                        savedLines={savedLines}
                        setForm={(change) => setForm((f) => (f ? change(f) : f))}
                    />
                )}
            </fieldset>

            <AlertMessages alertKind={EAlertKind.ApiMutation} />

            <div className="text-end mt-2">
                {closeButton}
                {!readOnly && (
                    <Button
                        type="submit"
                        disabled={saving || editLookupsFetching || lookupsErrors.length > 0}
                    >
                        <FontAwesomeIcon icon="save" />
                        {orderId === undefined ? " შექმნა" : " შენახვა"}
                        {saving && <Spinner size="sm" animation="border" />}
                    </Button>
                )}
            </div>

            {order && (
                <MessageBox
                    show={showDeleteConfirm}
                    title="იშლება ბრძანება"
                    text={deleteOrderConfirmText(order)}
                    primaryButtonText="დიახ"
                    secondaryButtonText="არა"
                    onConfirmed={handleDelete}
                    onClosed={() => setShowDeleteConfirm(false)}
                />
            )}
        </Form>
    );
};

export default GroupOrderEdit;
