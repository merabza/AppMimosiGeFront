//SalaryOrders.tsx

import { useEffect, type FC } from "react";
import { Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import { useGetSalaryOrdersQuery } from "../redux/api/salaryOrdersApi";
import { formatAmount } from "../payments/paymentsListFilter";
import { formatDate } from "../studentContracts/dateFormat";
import SalaryDayOrders from "./SalaryDayOrders";
import { salaryOrderNote } from "./salaryOrderForm";
import { newSalaryOrderUrl, salaryOrderEditUrl, useHasSalaryOrdersRight } from "./salaryOrdersMenu";
import { SalaryOrderType, salaryOrderTypeName } from "./salaryOrderType";

//ხელფასის ბრძანებები (D223–D230) ნომრის კლებადობით; ბრძანებები ცოტაა, ამიტომ სია გვერდებად არ იყოფა. ქვემოთ
//დარიცხვის რიცხვის ბრძანებებია
const SalaryOrders: FC = () => {
    const dispatch = useAppDispatch();
    const hasRight = useHasSalaryOrdersRight();
    const { data: orders } = useGetSalaryOrdersQuery(undefined, { skip: !hasRight });
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch]);

    if (hasRight === false) return <h5>ხელფასის ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!orders) return <Loading />;

    return (
        <div>
            <Row className="mb-2">
                <Col sm="4">
                    <h5>ხელფასის ბრძანებები</h5>
                </Col>
                <Col sm="8" className="d-flex flex-wrap justify-content-end gap-2">
                    <Link to={newSalaryOrderUrl(SalaryOrderType.Assignment)} className="btn btn-primary">
                        <FontAwesomeIcon icon="plus" /> ახალი დანიშვნა
                    </Link>
                    <Link to={newSalaryOrderUrl(SalaryOrderType.Removal)} className="btn btn-outline-primary">
                        <FontAwesomeIcon icon="plus" /> ახალი მოხსნა
                    </Link>
                    <Link to={newSalaryOrderUrl(SalaryOrderType.TuitionDeduction)} className="btn btn-outline-primary">
                        <FontAwesomeIcon icon="plus" /> სწავლის საფასური
                    </Link>
                    <Link to={newSalaryOrderUrl(SalaryOrderType.TaxFreeMinimum)} className="btn btn-outline-primary">
                        <FontAwesomeIcon icon="plus" /> დაუბეგრავი მინიმუმი
                    </Link>
                    <Link
                        to={newSalaryOrderUrl(SalaryOrderType.TaxFreeMinimumCancellation)}
                        className="btn btn-outline-primary"
                    >
                        <FontAwesomeIcon icon="plus" /> მინიმუმის გაუქმება
                    </Link>
                </Col>
            </Row>

            <Table striped bordered hover responsive size="sm">
                <thead>
                    <tr>
                        <th>№</th>
                        <th>სახე</th>
                        <th>გამოცემის თარიღი</th>
                        <th>თარიღი</th>
                        <th>თანამშრომელი</th>
                        <th>ხელფასის სახე</th>
                        <th className="text-end">დარიცხული</th>
                        <th className="text-end">ხელზე ასაღები</th>
                        {/* სწავლის საფასურის შენიშვნა გრძელია: ვიწრო ეკრანზე სვეტი ძალიან არ უნდა შევიწროვდეს */}
                        <th style={{ minWidth: "16rem" }}>შენიშვნა</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order.id}>
                            <td>
                                <Link to={salaryOrderEditUrl(order.id)}>{order.number}</Link>
                            </td>
                            <td>{salaryOrderTypeName(order.orderType)}</td>
                            <td>{formatDate(order.issueDate)}</td>
                            <td>{formatDate(order.orderDate)}</td>
                            <td>{order.employeeName}</td>
                            <td>{order.salaryPartTypeName ?? ""}</td>
                            <td className="text-end">{formatAmount(order.grossAmount)}</td>
                            <td className="text-end">{formatAmount(order.netAmount)}</td>
                            <td>{salaryOrderNote(order)}</td>
                        </tr>
                    ))}
                    {orders.length === 0 && (
                        <tr>
                            <td colSpan={9}>ბრძანებები არ არის</td>
                        </tr>
                    )}
                </tbody>
            </Table>

            <SalaryDayOrders />
        </div>
    );
};

export default SalaryOrders;
