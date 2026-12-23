//WeekDaysOrderPrint.tsx

import type { FC } from "react";
import { Button } from "react-bootstrap";
import { useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { usePageTitleOverride } from "../appcarcass/common/pageTitle";
import { useAlert } from "../appcarcass/hooks/useAlert";
import { EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useGetWeekDaysOrderPrintQuery } from "../redux/api/weekDaysOrdersApi";
import { useHasWeekDaysOrdersRight } from "./weekDaysOrdersMenu";
import WeekDaysOrderPrintSheet from "./WeekDaysOrderPrintSheet";
import "../groupOrders/groupOrderPrint.css";

//კვირის დღეების ბრძანების ბეჭდვის ფორმა, /weekDaysOrderPrint/:orderId: ეკრანზე A4 ფურცელია, „ბეჭდვა“ ბრაუზერის
//ბეჭდვას ხსნის, ქაღალდზე კი მხოლოდ ფურცელი იბეჭდება (ჯგუფის ბრძანებების groupOrderPrint.css)
const WeekDaysOrderPrint: FC = () => {
    const { orderId } = useParams<{ orderId: string }>();
    const hasRight = useHasWeekDaysOrdersRight();
    const { currentData: print } = useGetWeekDaysOrderPrintQuery(Number(orderId), { skip: !hasRight });
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);
    //ჩანართის სათაური PDF-ად შენახვისას ფაილის სახელი ხდება
    usePageTitleOverride(print ? `ბრძანება № ${print.number}` : "ბრძანების ბეჭდვა");

    if (hasRight === false) return <h5>კვირის დღეების ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    if (!print) return <Loading />;

    return (
        <div className="group-order-print">
            <div className="no-print mb-2">
                <Button onClick={() => window.print()}>
                    <FontAwesomeIcon icon="print" /> ბეჭდვა
                </Button>
            </div>
            <WeekDaysOrderPrintSheet print={print} />
        </div>
    );
};

export default WeekDaysOrderPrint;
