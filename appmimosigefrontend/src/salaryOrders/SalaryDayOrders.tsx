//SalaryDayOrders.tsx

import type { FC } from "react";
import { Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import { useGetSalaryDayOrdersQuery } from "../redux/api/salaryDayOrdersApi";
import { formatDate } from "../studentContracts/dateFormat";
import { salaryMonthKindName } from "./salaryMonthKind";
import { salaryDayOrderEditUrl } from "./salaryOrdersMenu";
import { weekDayNames } from "./weekDays";

//ხელფასის დარიცხვის რიცხვის ბრძანებები (AppMimosiGe#15), ნომრის კლებადობით: ხელფასის ბრძანებების გვერდის ნაწილი.
//უფლებას და ჩატვირთვის შეცდომას გვერდი ამოწმებს
const SalaryDayOrders: FC = () => {
    const { data: orders } = useGetSalaryDayOrdersQuery();

    return (
        <section aria-labelledby="salaryDayOrders">
            <Row className="mt-4 mb-2">
                <Col sm="6">
                    <h5 id="salaryDayOrders">ხელფასის დარიცხვის რიცხვი</h5>
                </Col>
                <Col sm="6" className="text-end">
                    <Link to={salaryDayOrderEditUrl()} className="btn btn-primary">
                        <FontAwesomeIcon icon="plus" /> ახალი დარიცხვის რიცხვი
                    </Link>
                </Col>
            </Row>
            {orders ? (
                <Table striped bordered hover size="sm">
                    <thead>
                        <tr>
                            <th>№</th>
                            <th>გამოცემის თარიღი</th>
                            <th>მოქმედების დაწყება</th>
                            <th className="text-end">რიცხვი</th>
                            <th>ხელფასის თვე</th>
                            <th>ოფიციალურად არასამუშაო</th>
                            <th>ჩვენი არასამუშაო</th>
                            <th>შენიშვნა</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((order) => (
                            <tr key={order.id}>
                                <td>
                                    <Link to={salaryDayOrderEditUrl(order.id)}>{order.number}</Link>
                                </td>
                                <td>{formatDate(order.issueDate)}</td>
                                <td>{formatDate(order.orderDate)}</td>
                                <td className="text-end">{order.salaryDay}</td>
                                <td>{salaryMonthKindName(order.monthKind)}</td>
                                <td>{weekDayNames(order.officialNonWorkingWeekDayIds)}</td>
                                <td>{weekDayNames(order.ownNonWorkingWeekDayIds)}</td>
                                <td>{order.isLocked ? "ხელფასი გაცემულია, აღარ იცვლება" : ""}</td>
                            </tr>
                        ))}
                        {orders.length === 0 && (
                            <tr>
                                <td colSpan={8}>დარიცხვის რიცხვი ჯერ არ არის დამტკიცებული</td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            ) : (
                <Loading />
            )}
        </section>
    );
};

export default SalaryDayOrders;
