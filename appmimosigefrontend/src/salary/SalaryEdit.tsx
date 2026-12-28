//SalaryEdit.tsx

import { useCallback, useEffect, useRef, useState, type FC } from "react";
import { Alert, Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { useNavigate, useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import {
    useCountSalaryMutation,
    useCreateSalaryHeaderMutation,
    useDeleteSalaryHeaderMutation,
    useDownloadTransferFileMutation,
    useGetSalaryFormLookupsQuery,
    useGetSalaryHeaderQuery,
    useLazyGetSalaryDatesQuery,
    useUpdateSalaryHeaderMutation,
} from "../redux/api/salaryApi";
import type { ISalaryCountResult, ISalaryDates } from "../redux/types/salaryTypes";
import { formatDate } from "../studentContracts/dateFormat";
import {
    formatMonth,
    newSalaryHeaderForm,
    salaryHeaderFormToRequest,
    salaryHeaderToForm,
    withSalaryDates,
    type ISalaryHeaderForm,
} from "./salaryForm";
import { salaryEditUrl, salaryMenuKey, useHasSalaryRight } from "./salaryMenu";
import SalaryParts from "./SalaryParts";
import SalaryLines from "./SalaryLines";
import DateInput from "../appcarcass/editorParts/DateInput";
import MonthInput from "../monthInput/MonthInput";

//Access-ის FrmSalary-ის ერთი უწყისი: ხელფასის თვე და თარიღები, მდგენელები, გამოთვლა, სტრიქონები და გადარიცხვის ფაილი
const SalaryEdit: FC = () => {
    const { shId: shIdParam } = useParams<{ shId: string }>();
    const shId = shIdParam ? Number(shIdParam) : undefined;
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const hasRight = useHasSalaryRight();

    const { data: lookups } = useGetSalaryFormLookupsQuery(undefined, { skip: !hasRight });
    const { data: header, isFetching: headerLoading } = useGetSalaryHeaderQuery(shId ?? 0, {
        skip: !hasRight || shId === undefined,
    });
    const [createHeader, { isLoading: creating }] = useCreateSalaryHeaderMutation();
    const [updateHeader, { isLoading: updating }] = useUpdateSalaryHeaderMutation();
    const [deleteHeader, { isLoading: deleting }] = useDeleteSalaryHeaderMutation();
    const [countSalary, { isLoading: counting }] = useCountSalaryMutation();
    const [loadDates] = useLazyGetSalaryDatesQuery();
    const [downloadTransfer, { isLoading: downloading }] = useDownloadTransferFileMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [form, setForm] = useState<ISalaryHeaderForm | null>(null);
    const [formKey, setFormKey] = useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showCountConfirm, setShowCountConfirm] = useState(false);
    const [countResult, setCountResult] = useState<ISalaryCountResult | null>(null);
    //ბოლოს ჩაწერილი თარიღების წყარო: მოქმედი ბრძანება ან ის, რომ თვეზე ბრძანება არ მოქმედებს
    const [salaryDates, setSalaryDates] = useState<ISalaryDates | null>(null);
    const [datesLoading, setDatesLoading] = useState(false);
    //თარიღების ბოლო მოთხოვნის ნომერი: თვის სწრაფი შეცვლისას წინა თვის დაგვიანებული პასუხი აღარ იწერება
    const datesRequest = useRef(0);

    //ფორმა ერთხელ ივსება თითო უწყისზე (ან ახალზე), რომ ხელახალმა ჩატვირთვამ შეყვანილი არ წაშალოს
    //რენდერისას და არა ეფექტში (react-hooks/set-state-in-effect)
    const currentKey = shId === undefined ? "new" : `edit/${shId}`;
    if (formKey !== currentKey) {
        if (shId === undefined) {
            setForm(newSalaryHeaderForm());
            setFormKey(currentKey);
        } else if (header && header.shId === shId && !headerLoading) {
            setForm(salaryHeaderToForm(header));
            setFormKey(currentKey);
        }
    }

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- სხვა უწყისზე გადასვლა: შეტყობინება dispatch-ით სუფთავდება, დათვლის შედეგიც მასთან ერთად
        setCountResult(null);
        setSalaryDates(null);
    }, [dispatch, currentKey]);

    //ხელფასის თვის თარიღები ბრძანებით (AppMimosiGe#15); ოპერატორს მათი შეცვლა მერე შეუძლია
    const fillDates = useCallback(
        async (month: string) => {
            const request = ++datesRequest.current;
            setSalaryDates(null);
            setDatesLoading(true);
            try {
                const dates = await loadDates(month).unwrap();
                if (request !== datesRequest.current) return;
                setForm((f) => (f ? withSalaryDates(f, dates) : f));
                setSalaryDates(dates);
            } catch {
                //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
            } finally {
                if (request === datesRequest.current) setDatesLoading(false);
            }
        },
        [loadDates]
    );

    const cancelDates = useCallback(() => {
        datesRequest.current++;
        setDatesLoading(false);
    }, []);

    //ახალი უწყისის თარიღები გახსნისთანავე ივსება; სხვა უწყისზე გადასვლა მოლოდინში მყოფ პასუხს აუქმებს
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- ჩატვირთვის დაწყება: მდგომარეობა სერვერის პასუხს ელოდება
        if (hasRight && currentKey === "new") void fillDates(newSalaryHeaderForm().shSalaryMonth);
        return cancelDates;
    }, [hasRight, currentKey, fillDates, cancelDates]);

    if (hasRight === false) return <h5>ხელფასების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!lookups || !form || formKey !== currentKey) return <Loading />;

    const saving = creating || updating;
    const savedForm = header ? salaryHeaderToForm(header) : null;
    //შეუნახავი თვით გამოთვლა და შეუნახავი თარიღით ფაილი ძველს გამოიყენებდა
    const dirty =
        savedForm === null ||
        savedForm.shSalaryMonth !== form.shSalaryMonth ||
        savedForm.shChargeDate !== form.shChargeDate ||
        savedForm.shTransferDate !== form.shTransferDate;

    const setField = <K extends keyof ISalaryHeaderForm>(field: K, value: ISalaryHeaderForm[K]) =>
        setForm((f) => (f ? { ...f, [field]: value } : f));

    //თვის შეცვლა ორივე თარიღს თავიდან ავსებს: ძველი თარიღები სხვა თვისაა
    function changeMonth(month: string) {
        setForm((f) => (f ? { ...f, shSalaryMonth: month, shChargeDate: "", shTransferDate: "" } : f));
        dispatch(clearAlert(EAlertKind.ApiMutation));
        if (month !== "") void fillDates(month);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!form) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        const request = salaryHeaderFormToRequest(form);
        try {
            if (shId === undefined) {
                const newId = await createHeader(request).unwrap();
                navigate(salaryEditUrl(newId), { replace: true });
            } else await updateHeader({ shId, request }).unwrap();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    async function handleDelete() {
        setShowDeleteConfirm(false);
        if (shId === undefined) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await deleteHeader(shId).unwrap();
            navigate(`/${salaryMenuKey}`);
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    async function handleCount() {
        setShowCountConfirm(false);
        if (shId === undefined) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        setCountResult(null);
        try {
            setCountResult(await countSalary(shId).unwrap());
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    async function handleTransferFile() {
        if (shId === undefined || !header) return;
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await downloadTransfer({ shId, transferDate: header.shTransferDate }).unwrap();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    return (
        <div>
            <Form onSubmit={handleSubmit}>
                <Row className="mb-2">
                    <Col sm="8">
                        <h5>
                            {header ? `ხელფასის უწყისი ${formatDate(header.shChargeDate)}` : "ახალი უწყისი"}
                        </h5>
                    </Col>
                    <Col sm="4" className="text-end">
                        {shId !== undefined && (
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
                <Row className="align-items-end">
                    <Col sm="3">
                        <Form.Group className="mb-2">
                            <Form.Label htmlFor="shSalaryMonth">ხელფასის თვე</Form.Label>
                            <MonthInput
                                id="shSalaryMonth"
                                required
                                value={form.shSalaryMonth}
                                onChange={changeMonth}
                            />
                        </Form.Group>
                    </Col>
                    <Col sm="3">
                        <Form.Group className="mb-2">
                            <Form.Label htmlFor="shChargeDate">დარიცხვის თარიღი</Form.Label>
                            <DateInput
                                id="shChargeDate"
                                required
                                value={form.shChargeDate}
                                onChange={(value) => setField("shChargeDate", value)}
                            />
                        </Form.Group>
                    </Col>
                    <Col sm="3">
                        <Form.Group className="mb-2">
                            <Form.Label htmlFor="shTransferDate">გადარიცხვის თარიღი</Form.Label>
                            <DateInput
                                id="shTransferDate"
                                required
                                value={form.shTransferDate}
                                onChange={(value) => setField("shTransferDate", value)}
                            />
                        </Form.Group>
                    </Col>
                    <Col sm="3" className="text-end mb-2">
                        <Button
                            variant="secondary"
                            className="me-2"
                            onClick={() => navigate(`/${salaryMenuKey}`)}
                        >
                            <FontAwesomeIcon icon="window-close" /> დახურვა
                        </Button>
                        <Button type="submit" disabled={saving || datesLoading || !dirty}>
                            <FontAwesomeIcon icon="save" />
                            {shId === undefined ? " შექმნა" : " შენახვა"}
                            {saving && <Spinner size="sm" animation="border" />}
                        </Button>
                    </Col>
                </Row>
                {salaryDates !== null && salaryDates.orderNumber === null && (
                    <Alert variant="warning">
                        ამ თვეზე ხელფასის დარიცხვის რიცხვის ბრძანება არ მოქმედებს: თარიღები ხელით შეიყვანეთ
                    </Alert>
                )}
                {salaryDates !== null && salaryDates.orderNumber !== null && (
                    <div>
                        <Form.Text>თარიღები შეივსო ბრძანებით № {salaryDates.orderNumber}</Form.Text>
                    </div>
                )}
                <Form.Text>
                    გამოთვლა ხელფასის თვის გაკვეთილებს პოულობს; თვის არჩევა თარიღებს ავსებს, მათი შეცვლა შეიძლება
                </Form.Text>
            </Form>

            {header && (
                <>
                    <div className="my-3">
                        <Button
                            className="me-2"
                            onClick={() => setShowCountConfirm(true)}
                            disabled={counting || dirty}
                        >
                            <FontAwesomeIcon icon="sync" /> გამოთვლა
                            {counting && <Spinner size="sm" animation="border" />}
                        </Button>
                        <Button
                            variant="outline-primary"
                            onClick={handleTransferFile}
                            disabled={downloading || dirty}
                        >
                            <FontAwesomeIcon icon="file-export" /> გადარიცხვის ფაილის მომზადება
                            {downloading && <Spinner size="sm" animation="border" />}
                        </Button>
                        {dirty && <Form.Text className="ms-2">ჯერ თვე და თარიღები შეინახეთ</Form.Text>}
                    </div>
                    {countResult && (
                        <Alert variant="success" show onClose={() => setCountResult(null)} dismissible>
                            გამოითვალა: {countResult.linesCount} სტრიქონი, ჩატარებული გაკვეთილების{" "}
                            {countResult.lessonPartsCount} მდგენელი, ბრძანებით დანიშნული ხელფასის{" "}
                            {countResult.orderPartsCount} მდგენელი, {countResult.detailsCount} დეტალი
                            {countResult.tuitionDeductionsCount > 0 &&
                                `, ხელფასიდან დაკავებული სწავლის საფასური: ${countResult.tuitionDeductionsCount}`}
                        </Alert>
                    )}
                    {/* ხელით ჩაწერილი გამოქვითვა შეიძლება იგივე საფასური იყოს (AppMimosiGe#14) */}
                    {countResult && countResult.manualDeductionEmployees.length > 0 && (
                        <Alert variant="warning">
                            ამ თანამშრომლებს სწავლის საფასურის ბრძანებაც აქვთ და ხელით ჩაწერილი გამოქვითვაც. შეამოწმეთ,
                            საფასური ორჯერ ხომ არ არის დაკავებული: {countResult.manualDeductionEmployees.join("; ")}
                        </Alert>
                    )}
                    {/* შემდეგი უწყისები ძველი ნაშთითაა დათვლილი (AppMimosiGe#17) */}
                    {countResult && countResult.monthsToRecount.length > 0 && (
                        <Alert variant="warning">
                            დაუბეგრავი მინიმუმის გამოყენებული თანხა შეიცვალა. თავიდან გამოთვალეთ იმავე წლის შემდეგი
                            უწყისებიც, რიგის მიხედვით. ხელფასის თვეები:{" "}
                            {countResult.monthsToRecount.map(formatMonth).join(", ")}
                        </Alert>
                    )}
                </>
            )}

            <AlertMessages alertKind={EAlertKind.ApiMutation} />

            {header && (
                <>
                    <SalaryParts shId={header.shId} parts={header.parts} lookups={lookups} />
                    <p className="text-muted small">
                        მდგენელების შეცვლის შემდეგ სტრიქონები ხელახლა გამოთვალეთ
                    </p>
                    <SalaryLines lines={header.lines} details={header.details} />
                </>
            )}

            <MessageBox
                show={showDeleteConfirm}
                title="იშლება უწყისი"
                text={`დარწმუნებული ხართ, რომ გსურთ წაშალოთ ${formatDate(header?.shChargeDate)}-ის უწყისი?`}
                primaryButtonText="დიახ"
                secondaryButtonText="არა"
                onConfirmed={handleDelete}
                onClosed={() => setShowDeleteConfirm(false)}
            />
            <MessageBox
                show={showCountConfirm}
                title="გამოთვლა"
                text={
                    header && header.lines.length > 0
                        ? "უწყისის სტრიქონები, ჩატარებული გაკვეთილების ხელფასი, ბრძანებით დანიშნული ხელფასი და დაკავებული სწავლის საფასური " +
                          "წაიშლება და თავიდან დაითვლება (ხელით შეტანილი მდგენელები რჩება). გავაგრძელო?"
                        : "უწყისი გამოითვლება. გავაგრძელო?"
                }
                primaryButtonText="დიახ"
                secondaryButtonText="არა"
                onConfirmed={handleCount}
                onClosed={() => setShowCountConfirm(false)}
            />
        </div>
    );
};

export default SalaryEdit;
