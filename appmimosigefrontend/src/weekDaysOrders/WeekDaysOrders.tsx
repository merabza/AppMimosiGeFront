//WeekDaysOrders.tsx

import { useEffect, type FC } from "react";
import { Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { useAppDispatch } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import { useGetWeekDaysOrdersQuery } from "../redux/api/weekDaysOrdersApi";
import { formatDate } from "../studentContracts/dateFormat";
import { weekDayNames } from "./weekDays";
import { useHasWeekDaysOrdersRight, weekDaysOrderEditRoute, weekDaysOrderEditUrl } from "./weekDaysOrdersMenu";

//კვირის დღეების ბრძანებები (AppMimosiGe#16) ამოქმედების თარიღის კლებადობით; ბრძანებები ცოტაა, ამიტომ სია გვერდებად
//არ იყოფა
const WeekDaysOrders: FC = () => {
    const dispatch = useAppDispatch();
    const hasRight = useHasWeekDaysOrdersRight();
    const { data: orders } = useGetWeekDaysOrdersQuery(undefined, { skip: !hasRight });
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch]);

    if (hasRight === false) return <h5>კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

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
                <Col sm="8">
                    <h5>კვირის დღეების ბრძანებები</h5>
                </Col>
                <Col sm="4" className="text-end">
                    <Link to={`/${weekDaysOrderEditRoute}`} className="btn btn-primary">
                        <FontAwesomeIcon icon="plus" /> ახალი ბრძანება
                    </Link>
                </Col>
            </Row>

            <Table striped bordered hover size="sm">
                <thead>
                    <tr>
                        <th>№</th>
                        <th>გამოცემის თარიღი</th>
                        <th>ამოქმედების თარიღი</th>
                        <th>ოფიციალური დასვენება</th>
                        <th>ჩვენი დასვენება</th>
                        <th>შენიშვნა</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order.id}>
                            <td>
                                <Link to={weekDaysOrderEditUrl(order.id)}>{order.number}</Link>
                            </td>
                            <td>{formatDate(order.issueDate)}</td>
                            <td>{formatDate(order.effectiveDate)}</td>
                            <td>{weekDayNames(order.days, (day) => day.isOfficial)}</td>
                            <td>{weekDayNames(order.days, (day) => day.isOwn)}</td>
                            <td>{order.isLocked ? "ხელფასი გაცემულია, აღარ იცვლება" : ""}</td>
                        </tr>
                    ))}
                    {orders.length === 0 && (
                        <tr>
                            <td colSpan={6}>ბრძანებები არ არის: ცენტრში მხოლოდ კვირა ისვენებს</td>
                        </tr>
                    )}
                </tbody>
            </Table>
        </div>
    );
};

export default WeekDaysOrders;
