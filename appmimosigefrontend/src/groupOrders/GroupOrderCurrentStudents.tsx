//GroupOrderCurrentStudents.tsx

import type { FC } from "react";
import { Alert, Form, Table } from "react-bootstrap";
import type { IGroupStudent } from "../redux/types/groupsTypes";
import type { IOrderStudentLine } from "./groupOrderForm";
import { formatHours, studentTariffCaptions } from "./groupOrderTariff";
import StudentTariffCells from "./StudentTariffCells";

type GroupOrderCurrentStudentsProps = {
    //ჯგუფის ბრძანების თარიღზე მოქმედი მოსწავლეები (ცნობარების მდგომარეობიდან)
    currentStudents: IGroupStudent[];
    //მონიშნული მოსწავლეების ხაზები
    lines: IOrderStudentLine[];
    //მონიშვნის სვეტის სათაური: "გაყვანა", "გადაყვანა" ან "შეცვლა"; null: ბრძანებაში ყველა მოქმედი მოსწავლეა (10) და
    //მონიშვნის სვეტი არ არის
    action: string | null;
    //გადაყვანისას, საფასურისა და კვირის საათების შეცვლისას (5, 8, 10) ხაზს ტარიფი აქვს, გაყვანისას (4) მხოლოდ შენიშვნა
    withTariff: boolean;
    //ძველი ტარიფი და შენიშვნა ჩანს (8, 10): მოუნიშნავ მოსწავლესთან ტექსტად, მონიშნულთან ველების ქვეშ
    showCurrent?: boolean;
    //ხაზების კვირის საათები: გადაყვანისას სამიზნე ჯგუფისა, 10-ში ახალი განრიგისა (D187)
    weeklyHours: number | null;
    //მონიშვნა და მოხსნა; მონიშვნის სვეტის გარეშე (action null) არ გამოიყენება
    onCheck?: (student: IGroupStudent) => void;
    onUncheck?: (studentContractId: string) => void;
    onLineChange: (line: IOrderStudentLine) => void;
};

interface IStudentRow {
    studentContractId: string;
    name: string;
    current: IGroupStudent | undefined;
    line: IOrderStudentLine | undefined;
}

//ჯგუფის მოქმედი მოსწავლეების არჩევა (ბრძანებები 4, 5, 8) და კვირის საათების ბრძანების (10) მოსწავლეები. ხაზი, რომლის
//მოსწავლეც ბრძანების თარიღზე ჯგუფში აღარ არის (მაგალითად, თარიღის შეცვლის შემდეგ), მონიშნული ჩანს, რომ მოიხსნას:
//სერვერი მას არ მიიღებს
const GroupOrderCurrentStudents: FC<GroupOrderCurrentStudentsProps> = (props) => {
    const {
        currentStudents,
        lines,
        action,
        withTariff,
        showCurrent = false,
        weeklyHours,
        onCheck,
        onUncheck,
        onLineChange,
    } = props;

    const rows: IStudentRow[] = [
        ...currentStudents.map((current) => {
            const studentContractId = current.studentContractId.toString();
            return {
                studentContractId,
                name: current.studentContractName,
                current,
                line: lines.find((l) => l.studentContractId === studentContractId),
            };
        }),
        ...lines
            .filter(
                (line) =>
                    !currentStudents.some(
                        (s) => s.studentContractId.toString() === line.studentContractId
                    )
            )
            .map((line) => ({
                studentContractId: line.studentContractId,
                name: line.studentContractName,
                current: undefined,
                line,
            })),
    ];
    const hasMissing = rows.some((row) => row.current === undefined);

    //მოუნიშნავი მოსწავლის ძველი ტარიფი (8)
    const currentTariffCells = (row: IStudentRow) =>
        showCurrent && row.current ? (
            <>
                <td>{row.current.hoursCoefficient}</td>
                <td className="text-end">{formatHours(row.current.fourWeekHours)}</td>
                <td>{row.current.oneHourFee}</td>
                <td>{row.current.fourWeekFee}</td>
            </>
        ) : (
            <td colSpan={studentTariffCaptions.length}></td>
        );

    const noteCell = (row: IStudentRow, index: number) => {
        if (!row.line) return <td>{showCurrent ? (row.current?.note ?? "") : ""}</td>;
        const line = row.line;
        return (
            <td>
                <Form.Control
                    aria-label={`შენიშვნა ${index + 1}`}
                    maxLength={255}
                    value={line.note}
                    onChange={(e) => onLineChange({ ...line, note: e.target.value })}
                />
                {showCurrent && row.current && (
                    <Form.Text as="div" aria-label={`ძველი შენიშვნა ${index + 1}`}>
                        ძველი: {row.current.note ?? ""}
                    </Form.Text>
                )}
            </td>
        );
    };

    return (
        <>
            <Table size="sm" bordered responsive>
                <thead>
                    <tr>
                        {action !== null && <th>{action}</th>}
                        <th>მოსწავლე / კონტრაქტი</th>
                        {withTariff &&
                            studentTariffCaptions.map((caption) => <th key={caption}>{caption}</th>)}
                        <th>შენიშვნა</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr
                            key={row.studentContractId}
                            className={row.current === undefined ? "table-danger" : undefined}
                        >
                            {action !== null && (
                                <td>
                                    <Form.Check
                                        aria-label={`${action}: ${row.name}`}
                                        checked={row.line !== undefined}
                                        onChange={(e) => {
                                            if (!e.target.checked) onUncheck?.(row.studentContractId);
                                            else if (row.current) onCheck?.(row.current);
                                        }}
                                    />
                                </td>
                            )}
                            <td>{row.name}</td>
                            {withTariff &&
                                (row.line ? (
                                    <StudentTariffCells
                                        line={row.line}
                                        index={index}
                                        weeklyHours={weeklyHours}
                                        onChange={onLineChange}
                                        previous={showCurrent ? row.current : undefined}
                                    />
                                ) : (
                                    currentTariffCells(row)
                                ))}
                            {noteCell(row, index)}
                        </tr>
                    ))}
                </tbody>
            </Table>
            {currentStudents.length === 0 && (
                <Alert variant="info">ბრძანების თარიღზე ჯგუფში მოსწავლე არ არის</Alert>
            )}
            {hasMissing && (
                <Alert variant="danger">
                    მონიშნული მოსწავლეები ბრძანების თარიღზე ჯგუფში არ არიან: მოხსენით ისინი ან
                    შეცვალეთ თარიღი
                </Alert>
            )}
        </>
    );
};

export default GroupOrderCurrentStudents;
