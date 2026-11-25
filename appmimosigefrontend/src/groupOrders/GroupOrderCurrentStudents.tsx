//GroupOrderCurrentStudents.tsx

import type { FC } from "react";
import { Alert, Form, Table } from "react-bootstrap";
import type { IGroupStudent } from "../redux/types/groupsTypes";
import type { IOrderStudentLine } from "./groupOrderForm";
import { studentTariffCaptions } from "./groupOrderTariff";
import StudentTariffCells from "./StudentTariffCells";

type GroupOrderCurrentStudentsProps = {
    //ჯგუფის ბრძანების თარიღზე მოქმედი მოსწავლეები (ცნობარების მდგომარეობიდან)
    currentStudents: IGroupStudent[];
    //მონიშნული მოსწავლეების ხაზები
    lines: IOrderStudentLine[];
    //მონიშვნის სვეტის სათაური: "გაყვანა" ან "გადაყვანა"
    action: string;
    //გადაყვანისას (5) ხაზს ტარიფი აქვს, გაყვანისას (4) მხოლოდ შენიშვნა
    withTariff: boolean;
    //გადაყვანის სამიზნე ჯგუფის კვირის საათები (D187)
    weeklyHours: number | null;
    onCheck: (student: IGroupStudent) => void;
    onUncheck: (studentContractId: string) => void;
    onLineChange: (line: IOrderStudentLine) => void;
};

interface IStudentRow {
    studentContractId: string;
    name: string;
    current: IGroupStudent | undefined;
    line: IOrderStudentLine | undefined;
}

//ჯგუფის მოქმედი მოსწავლეების არჩევა (ბრძანებები 4 და 5). ხაზი, რომლის მოსწავლეც ბრძანების თარიღზე ჯგუფში აღარ არის
//(მაგალითად, თარიღის შეცვლის შემდეგ), მონიშნული ჩანს, რომ მოიხსნას: სერვერი მას არ მიიღებს
const GroupOrderCurrentStudents: FC<GroupOrderCurrentStudentsProps> = (props) => {
    const {
        currentStudents,
        lines,
        action,
        withTariff,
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

    return (
        <>
            <Table size="sm" bordered responsive>
                <thead>
                    <tr>
                        <th>{action}</th>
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
                            <td>
                                <Form.Check
                                    aria-label={`${action}: ${row.name}`}
                                    checked={row.line !== undefined}
                                    onChange={(e) => {
                                        if (!e.target.checked) onUncheck(row.studentContractId);
                                        else if (row.current) onCheck(row.current);
                                    }}
                                />
                            </td>
                            <td>{row.name}</td>
                            {withTariff &&
                                (row.line ? (
                                    <StudentTariffCells
                                        line={row.line}
                                        index={index}
                                        weeklyHours={weeklyHours}
                                        onChange={onLineChange}
                                    />
                                ) : (
                                    <td colSpan={studentTariffCaptions.length}></td>
                                ))}
                            <td>
                                {row.line && (
                                    <Form.Control
                                        aria-label={`შენიშვნა ${index + 1}`}
                                        maxLength={255}
                                        value={row.line.note}
                                        onChange={(e) =>
                                            row.line &&
                                            onLineChange({ ...row.line, note: e.target.value })
                                        }
                                    />
                                )}
                            </td>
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
