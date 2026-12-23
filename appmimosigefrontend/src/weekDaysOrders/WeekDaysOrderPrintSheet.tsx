//WeekDaysOrderPrintSheet.tsx

import type { FC } from "react";
import { georgianDate } from "../groupOrders/groupOrderPrintText";
import type { IWeekDaysOrderPrint } from "../redux/types/weekDaysOrdersTypes";
import {
    weekDaysOrderPrintFields,
    weekDaysOrderPrintIntro,
    weekDaysOrderPrintTitle,
    weekDaysOrderSignatureLine,
} from "./weekDaysOrderPrintText";

type WeekDaysOrderPrintSheetProps = {
    print: IWeekDaysOrderPrint;
};

//კვირის დღეების ბრძანების ფურცელი (AppMimosiGe#16) ჯგუფის ბრძანების ფურცლის სტილით (groupOrderPrint.css): ცენტრში ორგანიზაცია და
//ნომერი, მარჯვნივ გამოცემის თარიღი, ცენტრში სათაური, მერე ტექსტი, ველები და ხელმოწერა
const WeekDaysOrderPrintSheet: FC<WeekDaysOrderPrintSheetProps> = ({ print }) => (
    <div className="group-order-sheet" data-testid="weekDaysOrderSheet">
        <div className="group-order-head">
            {print.organizationName !== "" && <div>{print.organizationName}</div>}
            <div>ბრძანება № {print.number}</div>
        </div>
        <p className="group-order-date">{georgianDate(print.issueDate)}</p>
        <p className="group-order-title">{weekDaysOrderPrintTitle}</p>
        <p>{weekDaysOrderPrintIntro(print)}</p>
        <table className="group-order-fields">
            <tbody>
                {weekDaysOrderPrintFields(print).map(([caption, value]) => (
                    <tr key={caption}>
                        <th>{caption}:</th>
                        <td>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        <p className="group-order-signature">{weekDaysOrderSignatureLine(print)}</p>
    </div>
);

export default WeekDaysOrderPrintSheet;
