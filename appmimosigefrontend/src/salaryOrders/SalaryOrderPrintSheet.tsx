//SalaryOrderPrintSheet.tsx

import type { FC } from "react";
import { georgianDate } from "../groupOrders/groupOrderPrintText";
import type { ISalaryOrderPrint } from "../redux/types/salaryOrdersTypes";
import {
    salaryOrderPrintFields,
    salaryOrderPrintIntro,
    salaryOrderPrintTitle,
    salaryOrderSignatureLine,
} from "./salaryOrderPrintText";

type SalaryOrderPrintSheetProps = {
    print: ISalaryOrderPrint;
};

//ხელფასის ბრძანების ფურცელი (D226) ჯგუფის ბრძანების ფურცლის სტილით (groupOrderPrint.css): ცენტრში ორგანიზაცია და
//ნომერი, მარჯვნივ გამოცემის თარიღი, ცენტრში სათაური, მერე ტექსტი, ველები და ხელმოწერა
const SalaryOrderPrintSheet: FC<SalaryOrderPrintSheetProps> = ({ print }) => (
    <div className="group-order-sheet" data-testid="salaryOrderSheet">
        <div className="group-order-head">
            {print.organizationName !== "" && <div>{print.organizationName}</div>}
            <div>ბრძანება № {print.number}</div>
        </div>
        <p className="group-order-date">{georgianDate(print.issueDate)}</p>
        <p className="group-order-title">{salaryOrderPrintTitle(print.orderType)}</p>
        <p>{salaryOrderPrintIntro(print)}</p>
        <table className="group-order-fields">
            <tbody>
                {salaryOrderPrintFields(print).map(([caption, value]) => (
                    <tr key={caption}>
                        <th>{caption}:</th>
                        <td>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="group-order-signature">{salaryOrderSignatureLine(print)}</p>
    </div>
);

export default SalaryOrderPrintSheet;
