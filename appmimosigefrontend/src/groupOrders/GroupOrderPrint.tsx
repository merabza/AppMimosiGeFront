//GroupOrderPrint.tsx

import type { FC } from "react";
import { Button } from "react-bootstrap";
import { useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { usePageTitleOverride } from "../appcarcass/common/pageTitle";
import { useAlert } from "../appcarcass/hooks/useAlert";
import { EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useGetGroupOrderPrintQuery } from "../redux/api/groupOrdersApi";
import { useHasGroupOrdersRight } from "./groupOrdersMenu";
import GroupOrderPrintSheet from "./GroupOrderPrintSheet";
import "./groupOrderPrint.css";

//ბრძანების ბეჭდვის ფორმა, /groupOrderPrint/:orderId (D193, GROUP_ORDERS.md §7): ეკრანზე A4 ფურცელია, „ბეჭდვა“
//ბრაუზერის ბეჭდვას ხსნის, ქაღალდზე კი მხოლოდ ფურცელი იბეჭდება (groupOrderPrint.css). საწყისი და დაპაუზებული ბრძანება
//არ იბეჭდება: რედაქტორი მათ ბმულს არ აჩვენებს, სერვერი კი 409-ს აბრუნებს (D215)
const GroupOrderPrint: FC = () => {
    const { orderId } = useParams<{ orderId: string }>();
    const hasRight = useHasGroupOrdersRight();
    const { currentData: print } = useGetGroupOrderPrintQuery(Number(orderId), {
        skip: !hasRight,
    });
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);
    //ჩანართის სათაური PDF-ად შენახვისას ფაილის სახელი ხდება
    usePageTitleOverride(print ? `ბრძანება № ${print.number}` : "ბრძანების ბეჭდვა");

    if (hasRight === false) return <h5>ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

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
            <GroupOrderPrintSheet print={print} />
        </div>
    );
};

export default GroupOrderPrint;
