//GroupOrderStudentLines.tsx

import type { FC } from "react";
import { Button, Form, Table } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IGroupOrderStudentTariff } from "../redux/types/groupOrdersTypes";
import type { IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import {
    type IOrderStudentLine,
    newOrderStudentLine,
    selectOrderStudentContract,
} from "./groupOrderForm";
import { studentTariffCaptions } from "./groupOrderTariff";
import StudentTariffCells from "./StudentTariffCells";

type GroupOrderStudentLinesProps = {
    lines: IOrderStudentLine[];
    //სასწავლო წლის კონტრაქტები; undefined, სანამ იტვირთება
    contracts: IGroupStudentContractLookup[] | undefined;
    //კონტრაქტების ნაგულისხმევი ტარიფი ჯგუფის საგნითა და ზომით (D187, D218)
    tariffs: IGroupOrderStudentTariff[];
    weeklyHours: number | null;
    //მონიშნული ხაზები: მაგალითად, მოსწავლე ბრძანების თარიღზე ჯგუფში უკვე არის
    marked: Set<number>;
    onChange: (lines: IOrderStudentLine[]) => void;
};

//ახალი მოსწავლეები (ბრძანებები 1 და 3): კონტრაქტი, ტარიფი და შენიშვნა. ერთი მოსწავლე ბრძანებაში ორჯერ ვერ იქნება,
//ამიტომ სხვა ხაზში არჩეული კონტრაქტი სიაში აღარ ჩანს
const GroupOrderStudentLines: FC<GroupOrderStudentLinesProps> = (props) => {
    const { lines, contracts, tariffs, weeklyHours, marked, onChange } = props;

    const setLine = (line: IOrderStudentLine) =>
        onChange(lines.map((l) => (l.key === line.key ? line : l)));

    return (
        <>
            <Table size="sm" bordered responsive>
                <thead>
                    <tr>
                        <th>მოსწავლე / კონტრაქტი</th>
                        {studentTariffCaptions.map((caption) => (
                            <th key={caption}>{caption}</th>
                        ))}
                        <th>შენიშვნა</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {lines.map((line, index) => {
                        const takenElsewhere = new Set(
                            lines.filter((l) => l.key !== line.key).map((l) => l.studentContractId)
                        );
                        return (
                            <tr
                                key={line.key}
                                className={marked.has(line.key) ? "table-danger" : undefined}
                            >
                                <td>
                                    <Form.Select
                                        aria-label={`მოსწავლე ${index + 1}`}
                                        style={{ minWidth: "14rem" }}
                                        required
                                        value={line.studentContractId}
                                        onChange={(e) =>
                                            setLine(
                                                selectOrderStudentContract(
                                                    line,
                                                    contracts?.find(
                                                        (c) => c.scId.toString() === e.target.value
                                                    ),
                                                    tariffs,
                                                    weeklyHours
                                                )
                                            )
                                        }
                                    >
                                        <option value="">-- აირჩიეთ --</option>
                                        {/* სხვა წლის (ან ჯერ ჩაუტვირთავ) კონტრაქტს სახელი ხაზიდან აქვს */}
                                        {line.studentContractId !== "" &&
                                            !contracts?.some(
                                                (c) => c.scId.toString() === line.studentContractId
                                            ) && (
                                                <option value={line.studentContractId}>
                                                    {line.studentContractName}
                                                </option>
                                            )}
                                        {contracts
                                            ?.filter((c) => !takenElsewhere.has(c.scId.toString()))
                                            .map((c) => (
                                                <option key={c.scId} value={c.scId}>
                                                    {c.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                </td>
                                <StudentTariffCells
                                    line={line}
                                    index={index}
                                    weeklyHours={weeklyHours}
                                    onChange={setLine}
                                />
                                <td>
                                    <Form.Control
                                        aria-label={`შენიშვნა ${index + 1}`}
                                        maxLength={255}
                                        value={line.note}
                                        onChange={(e) => setLine({ ...line, note: e.target.value })}
                                    />
                                </td>
                                <td>
                                    <Button
                                        variant="outline-danger"
                                        size="sm"
                                        title="მოსწავლის წაშლა ბრძანებიდან"
                                        onClick={() =>
                                            onChange(lines.filter((l) => l.key !== line.key))
                                        }
                                    >
                                        <FontAwesomeIcon icon="minus" />
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </Table>
            <Button
                variant="outline-primary"
                size="sm"
                onClick={() => onChange([...lines, newOrderStudentLine()])}
            >
                <FontAwesomeIcon icon="plus" /> მოსწავლის დამატება
            </Button>
        </>
    );
};

export default GroupOrderStudentLines;
