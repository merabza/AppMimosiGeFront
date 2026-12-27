//Salary.tsx

import { useEffect, useState, type FC } from "react";
import { Button, Col, Form, Row, Spinner, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import {
    useDownloadDeclarationFileMutation,
    useDownloadDeclarationXmlFileMutation,
    useGetSalaryHeadersQuery,
} from "../redux/api/salaryApi";
import { formatDate } from "../studentContracts/dateFormat";
import MonthInput from "../monthInput/MonthInput";
import { formatMoney, formatMonth, previousMonthInputValue } from "./salaryForm";
import { salaryEditUrl, useHasSalaryRight } from "./salaryMenu";

//Access-ის FrmSalary-ის უწყისები (ხელფასის თვით და დარიცხვის თარიღით) და დეკლარაციის ფაილი თვის მიხედვით
const Salary: FC = () => {
    const dispatch = useAppDispatch();
    const hasRight = useHasSalaryRight();
    const { data: headers } = useGetSalaryHeadersQuery(undefined, { skip: !hasRight });
    const [downloadDeclaration, { isLoading: downloadingCsv }] = useDownloadDeclarationFileMutation();
    const [downloadDeclarationXml, { isLoading: downloadingXml }] = useDownloadDeclarationXmlFileMutation();
    const downloading = downloadingCsv || downloadingXml;
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);
    const [month, setMonth] = useState(previousMonthInputValue);

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch]);

    if (hasRight === false) return <h5>ხელფასების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!headers) return <Loading />;

    async function handleDeclaration(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        await download(downloadDeclaration);
    }

    async function download(downloadFile: (month: string) => { unwrap: () => Promise<string> }) {
        dispatch(clearAlert(EAlertKind.ApiMutation));
        try {
            await downloadFile(month).unwrap();
        } catch {
            //შეცდომა უკვე ჩაიწერა ApiMutation-ში და ქვემოთ ჩანს
        }
    }

    return (
        <div>
            <Row className="mb-2">
                <Col sm="8">
                    <h5>ხელფასები</h5>
                </Col>
                <Col sm="4" className="text-end">
                    <Link to={salaryEditUrl()} className="btn btn-primary">
                        <FontAwesomeIcon icon="plus" /> ახალი უწყისი
                    </Link>
                </Col>
            </Row>

            <Table striped bordered hover size="sm">
                <thead>
                    <tr>
                        <th>ხელფასის თვე</th>
                        <th>დარიცხვის თარიღი</th>
                        <th>გადარიცხვის თარიღი</th>
                        <th className="text-end">სტრიქონები</th>
                        <th className="text-end">გადასარიცხი</th>
                    </tr>
                </thead>
                <tbody>
                    {headers.map((header) => (
                        <tr key={header.shId}>
                            <td>{formatMonth(header.shSalaryMonth)}</td>
                            <td>
                                <Link to={salaryEditUrl(header.shId)}>{formatDate(header.shChargeDate)}</Link>
                            </td>
                            <td>{formatDate(header.shTransferDate)}</td>
                            <td className="text-end">{header.linesCount}</td>
                            <td className="text-end">{formatMoney(header.amountNetSum)}</td>
                        </tr>
                    ))}
                    {headers.length === 0 && (
                        <tr>
                            <td colSpan={5}>უწყისები არ არის</td>
                        </tr>
                    )}
                </tbody>
            </Table>

            <Form onSubmit={handleDeclaration}>
                <Row className="align-items-end">
                    <Col sm="3">
                        <Form.Group>
                            <Form.Label htmlFor="declarationMonth">დეკლარაციის თვე</Form.Label>
                            <MonthInput id="declarationMonth" required value={month} onChange={setMonth} />
                        </Form.Group>
                    </Col>
                    <Col sm="9">
                        <Button type="submit" disabled={downloading || month === ""}>
                            <FontAwesomeIcon icon="file-export" /> დეკლარაციის ფაილის მომზადება
                            {downloadingCsv && <Spinner size="sm" animation="border" />}
                        </Button>{" "}
                        <Button
                            type="button"
                            disabled={downloading || month === ""}
                            onClick={(e) => {
                                //submit არ არის, ამიტომ არასწორად აკრეფილ თვეს თვითონ ამოწმებს
                                if (e.currentTarget.form?.reportValidity()) void download(downloadDeclarationXml);
                            }}
                        >
                            <FontAwesomeIcon icon="file-export" /> დეკლარაციის ფაილის მომზადება XML
                            {downloadingXml && <Spinner size="sm" animation="border" />}
                        </Button>
                    </Col>
                </Row>
                <Form.Text>
                    ყველა უწყისის სტრიქონი, რომლის გადარიცხვის თარიღი ამ თვეშია
                </Form.Text>
            </Form>

            <AlertMessages alertKind={EAlertKind.ApiMutation} />
        </div>
    );
};

export default Salary;
