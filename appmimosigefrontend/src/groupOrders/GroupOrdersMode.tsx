//GroupOrdersMode.tsx

import { useEffect, useState, type FC } from "react";
import { Alert, Button, Card, Spinner, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import MessageBox from "../appcarcass/common/MessageBox";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import {
    useDownloadGroupOrdersExportFileMutation,
    useGetGroupOrdersModeQuery,
    useSwitchToGroupEditingMutation,
    useSwitchToGroupOrdersMutation,
} from "../redux/api/groupOrdersApi";
import type {
    ISwitchToGroupEditing,
    ISwitchToGroupOrders,
} from "../redux/types/groupOrdersTypes";
import { formatDate } from "../studentContracts/dateFormat";
import { groupEditRoute } from "../groups/groupsMenu";
import { useHasGroupOrdersModeRight } from "./groupOrdersMenu";
import {
    canSwitchToGroupOrders,
    groupOrdersModeText,
    groupsWithoutInitialOrderText,
    lastSwitchText,
    splitSwitchGroups,
    switchConfirmText,
    switchReportSummary,
    switchToGroupEditingConfirmText,
    switchToGroupEditingResultText,
    switchToGroupEditingWarning,
} from "./groupOrdersModeReport";

//ჯგუფი ახალ ჩანართში იხსნება, რომ დარღვევის გასწორების შემდეგ რეპორტი აქ დარჩეს
const GroupLink: FC<{ grpId: number; groupCode: string }> = ({ grpId, groupCode }) => (
    <Link to={`/${groupEditRoute}/${grpId}`} target="_blank" title="ჯგუფი იხსნება ახალ ჩანართში">
        {groupCode}
    </Link>
);

//ვიზარდი 1-ის რეპორტი (D194): დარღვევები, ჯგუფები საწყისი ბრძანების გარეშე და ჯგუფები მისი თარიღით
const SwitchReport: FC<{ report: ISwitchToGroupOrders }> = ({ report }) => {
    const summary = switchReportSummary(report);
    const { withInitialOrder, withoutInitialOrder } = splitSwitchGroups(report);
    return (
        <div className="mt-3">
            <Alert variant={summary.variant}>{summary.text}</Alert>
            {report.violations.length > 0 && (
                <>
                    <h6>დარღვევები ({report.violations.length})</h6>
                    <Table striped bordered size="sm" aria-label="დარღვევები">
                        <thead>
                            <tr>
                                <th>ჯგუფი</th>
                                <th>წესი</th>
                                <th>თარიღი</th>
                                <th>სტრიქონი</th>
                            </tr>
                        </thead>
                        <tbody>
                            {report.violations.map((violation, index) => (
                                <tr key={`${violation.grpId}-${index}`}>
                                    <td>
                                        <GroupLink grpId={violation.grpId} groupCode={violation.groupCode} />
                                    </td>
                                    <td title={violation.errorCode}>{violation.errorText}</td>
                                    <td>{formatDate(violation.date)}</td>
                                    <td>{violation.row ?? ""}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </>
            )}
            {withoutInitialOrder.length > 0 && (
                <>
                    <h6>ჯგუფები საწყისი ბრძანების გარეშე ({withoutInitialOrder.length})</h6>
                    <p>{groupsWithoutInitialOrderText}</p>
                    <Table striped bordered size="sm" aria-label="ჯგუფები საწყისი ბრძანების გარეშე">
                        <thead>
                            <tr>
                                <th>ჯგუფი</th>
                            </tr>
                        </thead>
                        <tbody>
                            {withoutInitialOrder.map((group) => (
                                <tr key={group.grpId}>
                                    <td>
                                        <GroupLink grpId={group.grpId} groupCode={group.groupCode} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </>
            )}
            {withInitialOrder.length > 0 && (
                <>
                    <h6>ჯგუფები საწყისი ბრძანებით ({withInitialOrder.length})</h6>
                    <Table striped bordered size="sm" aria-label="ჯგუფები საწყისი ბრძანებით">
                        <thead>
                            <tr>
                                <th>ჯგუფი</th>
                                <th>საწყისი ბრძანების თარიღი</th>
                            </tr>
                        </thead>
                        <tbody>
                            {withInitialOrder.map((group) => (
                                <tr key={group.grpId}>
                                    <td>
                                        <GroupLink grpId={group.grpId} groupCode={group.groupCode} />
                                    </td>
                                    <td>{formatDate(group.initialOrderDate)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </>
            )}
        </div>
    );
};

//ბრძანებების რეჟიმის ვიზარდები (D194, D195), მხოლოდ ადმინისტრატორისთვის. ჯგუფების რეჟიმში: შემოწმება (dry-run)
//და გადასვლა; ბრძანებების რეჟიმში: დაბრუნება გაფრთხილებით, მერე ფაილის გადმოწერა. შედეგი რეჟიმის შეცვლის
//შემდეგაც ჩანს
const GroupOrdersMode: FC = () => {
    const dispatch = useAppDispatch();
    const hasRight = useHasGroupOrdersModeRight();
    const { data: mode } = useGetGroupOrdersModeQuery(undefined, {
        skip: !hasRight,
        refetchOnMountOrArgChange: true,
    });
    const [switchToGroupOrders, { isLoading: switching, originalArgs: switchDryRun }] =
        useSwitchToGroupOrdersMutation();
    const [switchToGroupEditing, { isLoading: returning }] = useSwitchToGroupEditingMutation();
    const [downloadExportFile, { isLoading: downloading }] =
        useDownloadGroupOrdersExportFileMutation();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    const [report, setReport] = useState<ISwitchToGroupOrders | null>(null);
    const [returnResult, setReturnResult] = useState<ISwitchToGroupEditing | null>(null);
    const [showSwitchConfirm, setShowSwitchConfirm] = useState(false);
    const [showReturnConfirm, setShowReturnConfirm] = useState(false);

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch]);

    if (hasRight === false) return <h5>ბრძანებების რეჟიმის შეცვლის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!mode) return <Loading />;

    async function runSwitch(dryRun: boolean) {
        setShowSwitchConfirm(false);
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            setReport(await switchToGroupOrders(dryRun).unwrap());
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    async function runReturn() {
        setShowReturnConfirm(false);
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            setReturnResult(await switchToGroupEditing().unwrap());
            setReport(null);
        } catch {
            //მაგალითად, ფაილი ვერ ჩაიწერა: მაშინ არაფერი წაიშალა (D195)
        }
    }

    async function download(fileName: string) {
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await downloadExportFile(fileName).unwrap();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    const modeText = groupOrdersModeText(mode);
    const lastSwitch = lastSwitchText(mode);

    return (
        <div>
            <h5>ბრძანებების რეჟიმი</h5>
            <p>
                მიმდინარე რეჟიმი: <strong>{modeText.name}</strong>. {modeText.description}.
                {lastSwitch && ` ${lastSwitch}.`}
            </p>

            {returnResult && (
                <Alert variant="success">
                    {switchToGroupEditingResultText(returnResult)} ფაილი:{" "}
                    <Button
                        variant="link"
                        className="p-0 align-baseline"
                        disabled={downloading}
                        onClick={() => download(returnResult.fileName)}
                    >
                        <FontAwesomeIcon icon="file-export" /> {returnResult.fileName}
                    </Button>
                    {downloading && <Spinner size="sm" animation="border" className="ms-1" />}
                </Alert>
            )}

            {report?.switched && (
                <Alert variant="success">{switchReportSummary(report).text}</Alert>
            )}

            {!mode.isOrdersMode && (
                <Card className="mb-3">
                    <Card.Header>ბრძანებებზე გადასვლა</Card.Header>
                    <Card.Body>
                        <p>
                            შემოწმება ამოწმებს ჯგუფებს, რომლებიც საწყის ბრძანებას მიიღებენ, და არაფერს ცვლის.
                            დარღვევები ჯგუფის ფორმით სწორდება. გადასვლა ყველაფერს ხელახლა ამოწმებს, თითო ჯგუფს
                            საწყის ბრძანებას უქმნის და ამის შემდეგ ჯგუფი მხოლოდ ბრძანებით იცვლება.
                        </p>
                        <Button
                            variant="secondary"
                            className="me-2"
                            disabled={switching}
                            onClick={() => runSwitch(true)}
                        >
                            <FontAwesomeIcon icon="microscope" /> შემოწმება
                            {switching && switchDryRun === true && (
                                <Spinner size="sm" animation="border" />
                            )}
                        </Button>
                        <Button
                            disabled={switching || !canSwitchToGroupOrders(report)}
                            onClick={() => setShowSwitchConfirm(true)}
                        >
                            <FontAwesomeIcon icon="check" /> გადასვლა
                            {switching && switchDryRun === false && (
                                <Spinner size="sm" animation="border" />
                            )}
                        </Button>
                        {report && !report.switched && <SwitchReport report={report} />}
                    </Card.Body>
                </Card>
            )}

            {mode.isOrdersMode && (
                <Card className="mb-3">
                    <Card.Header>ჯგუფების რედაქტირებაზე დაბრუნება</Card.Header>
                    <Card.Body>
                        <Alert variant="warning">{switchToGroupEditingWarning}</Alert>
                        <Button
                            variant="danger"
                            disabled={returning}
                            onClick={() => setShowReturnConfirm(true)}
                        >
                            <FontAwesomeIcon icon="arrow-down" /> დაბრუნება
                            {returning && <Spinner size="sm" animation="border" />}
                        </Button>
                    </Card.Body>
                </Card>
            )}

            <AlertMessages alertKind={EAlertKind.ApiMutation} />

            {report && (
                <MessageBox
                    show={showSwitchConfirm}
                    title="ბრძანებებზე გადასვლა"
                    text={switchConfirmText(report)}
                    primaryButtonText="დიახ"
                    secondaryButtonText="არა"
                    onConfirmed={() => runSwitch(false)}
                    onClosed={() => setShowSwitchConfirm(false)}
                />
            )}
            <MessageBox
                show={showReturnConfirm}
                title="ჯგუფების რედაქტირებაზე დაბრუნება"
                text={switchToGroupEditingConfirmText}
                primaryButtonText="დიახ"
                secondaryButtonText="არა"
                onConfirmed={runReturn}
                onClosed={() => setShowReturnConfirm(false)}
            />
        </div>
    );
};

export default GroupOrdersMode;
