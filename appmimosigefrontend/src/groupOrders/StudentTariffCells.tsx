//StudentTariffCells.tsx

import { Form } from "react-bootstrap";
import type { IGroupStudent } from "../redux/types/groupsTypes";
import {
    afterFourWeekFeeChange,
    afterOneHourFeeChange,
    formatHours,
    type IOrderTariffFields,
    orderFourWeekHours,
    studentTariffCaptions,
} from "./groupOrderTariff";

type StudentTariffCellsProps<T extends IOrderTariffFields> = {
    line: T;
    //ხაზის რიგითი ნომერი ველების წარწერებისთვის (0-დან)
    index: number;
    //ხაზის ჯგუფის კვირის საათები (შექმნის ბრძანებაში საკუთარი განრიგისა, გადაყვანისას სამიზნისა); null: უცნობია
    weeklyHours: number | null;
    onChange: (line: T) => void;
    //ძველი ტარიფი, რომელსაც ბრძანება ცვლის (8, 10): ის ყოველი ველის ქვეშ ჩანს
    previous?: IGroupStudent;
};

//მოსწავლის ხაზის ტარიფის უჯრები (D187), studentTariffCaptions-ის რიგით: კოეფიციენტი, 4 კვირის საათები ფორმულით (მხოლოდ
//საჩვენებლად), საათის ფასი და 4 კვირის გადასახადი. საათის ფასიდან ან კოეფიციენტიდან გასვლისას (onBlur, როგორც Access-ის
//AfterUpdate) გადასახადი ითვლება, გადასახადიდან გასვლისას კი საათის ფასი. ფასები ბაზაში 0-ზე მეტია და 4 ათწილადამდე
//ინახება (money), ამიტომ ნაბიჯი არ იზღუდება
function StudentTariffCells<T extends IOrderTariffFields>(props: StudentTariffCellsProps<T>) {
    const { line, index, weeklyHours, onChange, previous } = props;
    const hours = orderFourWeekHours(line.hoursCoefficient, weeklyHours);
    const number = index + 1;

    const previousValue = (caption: string, value: string) =>
        previous && (
            <Form.Text as="div" aria-label={`ძველი ${caption} ${number}`}>
                ძველი: {value}
            </Form.Text>
        );

    const input = (
        field: keyof IOrderTariffFields,
        caption: string,
        min: string,
        recalculate: (changed: T) => T,
        previousText: string | undefined
    ) => (
        <td>
            <Form.Control
                aria-label={`${caption} ${number}`}
                type="number"
                required
                min={min}
                step="any"
                value={line[field]}
                onChange={(e) => onChange({ ...line, [field]: e.target.value })}
                onBlur={() => onChange(recalculate(line))}
            />
            {previousText !== undefined && previousValue(caption, previousText)}
        </td>
    );

    return (
        <>
            {input(
                "hoursCoefficient",
                studentTariffCaptions[0],
                "0.01",
                (changed) => afterOneHourFeeChange(changed, hours),
                previous?.hoursCoefficient.toString()
            )}
            <td className="text-end align-middle">
                <span aria-label={`${studentTariffCaptions[1]} ${number}`}>{formatHours(hours)}</span>
                {previous && previousValue(studentTariffCaptions[1], formatHours(previous.fourWeekHours))}
            </td>
            {input(
                "oneHourFee",
                studentTariffCaptions[2],
                "0.0001",
                (changed) => afterOneHourFeeChange(changed, hours),
                previous?.oneHourFee.toString()
            )}
            {input(
                "fourWeekFee",
                studentTariffCaptions[3],
                "0.0001",
                (changed) => afterFourWeekFeeChange(changed, hours),
                previous?.fourWeekFee.toString()
            )}
        </>
    );
}

export default StudentTariffCells;
