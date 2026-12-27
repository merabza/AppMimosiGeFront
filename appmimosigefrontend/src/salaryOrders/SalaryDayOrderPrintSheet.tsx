//SalaryDayOrderPrintSheet.tsx

import type { FC } from "react";
import { georgianDate } from "../groupOrders/groupOrderPrintText";
import type { ISalaryDayOrderPrint } from "../redux/types/salaryDayOrdersTypes";
import {
    salaryDayOrderPrintFields,
    salaryDayOrderPrintIntro,
    salaryDayOrderPrintTitle,
    salaryDayOrderPrintTransfer,
} from "./salaryDayOrderPrintText";
import { salaryOrderSignatureLine } from "./salaryOrderPrintText";

type SalaryDayOrderPrintSheetProps = {
    print: ISalaryDayOrderPrint;
};

//ხელფასის დარიცხვის რიცხვის ბრძანების ფურცელი, ხელფასის სხვა ბრძანებების განლაგებით (groupOrderPrint.css)
const SalaryDayOrderPrintSheet: FC<SalaryDayOrderPrintSheetProps> = ({ print }) => (
    <div className="group-order-sheet" data-testid="salaryDayOrderSheet">
        <div className="group-order-head">
            {print.organizationName !== "" && <div>{print.organizationName}</div>}
            <div>ბრძანება № {print.number}</div>
        </div>
        <p className="group-order-date">{georgianDate(print.issueDate)}</p>
        <p className="group-order-title">{salaryDayOrderPrintTitle}</p>
        <p>{salaryDayOrderPrintIntro(print)}</p>
        <table className="group-order-fields">
            <tbody>
                {salaryDayOrderPrintFields(print).map(([caption, value]) => (
                    <tr key={caption}>
                        <th>{caption}:</th>
                        <td>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p>{salaryDayOrderPrintTransfer}</p>
        <p className="group-order-signature">{salaryOrderSignatureLine(print)}</p>
    </div>
);

export default SalaryDayOrderPrintSheet;
