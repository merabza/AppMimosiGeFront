//GroupOrderPrintSheet.tsx

import type { FC } from "react";
import { Table } from "react-bootstrap";
import type {
    IGroupOrderPrint,
    IGroupOrderPrintDayTimePlace,
    IGroupOrderPrintStudent,
} from "../redux/types/groupOrdersTypes";
import { formatAmount } from "../payments/paymentsListFilter";
import { formatHours } from "./groupOrderTariff";
import { GroupOrderType } from "./groupOrderTypes";
import {
    georgianDate,
    groupOrderPrintIntro,
    groupOrderPrintTitle,
    scheduleWeeklyHours,
    signatureLine,
    teacherWithScheme,
} from "./groupOrderPrintText";

//ცხრილის წინა წარწერა
function Caption({ text }: { text: string }) {
    return <p className="group-order-caption">{text}</p>;
}

function OrderTable({ children }: { children: React.ReactNode }) {
    return (
        <Table size="sm" bordered className="group-order-table">
            {children}
        </Table>
    );
}

//განრიგი: დღე, დაწყება, საათები, ოთახი (GROUP_ORDERS.md §7). ჯამი ბოლო სტრიქონშია და არა tfoot-ში, რომელიც ბეჭდვისას
//ცხრილის ყოველ გვერდზე მეორდება
function ScheduleTable({
    caption,
    dayTimePlaces,
}: {
    caption: string;
    dayTimePlaces: IGroupOrderPrintDayTimePlace[];
}) {
    return (
        <>
            <Caption text={caption} />
            <OrderTable>
                <thead>
                    <tr>
                        <th>დღე</th>
                        <th>დაწყება</th>
                        <th>საათები</th>
                        <th>ოთახი</th>
                    </tr>
                </thead>
                <tbody>
                    {dayTimePlaces.map((d, index) => (
                        <tr key={index}>
                            <td>{d.weekDayName}</td>
                            <td>{d.lessonStartTime}</td>
                            <td className="text-end">{formatHours(d.hoursCount)}</td>
                            <td>{d.roomName}</td>
                        </tr>
                    ))}
                    <tr className="fw-bold">
                        <td colSpan={2}>კვირაში სულ</td>
                        <td className="text-end">{formatHours(scheduleWeeklyHours(dayTimePlaces))}</td>
                        <td />
                    </tr>
                </tbody>
            </OrderTable>
        </>
    );
}

//მოსწავლეები ტარიფით (1, 3, 5): №, მოსწავლე, საათის ფასი, 4 კვირაში საათები, 4 კვირის გადასახადი, შენიშვნა
function TariffsTable({ students }: { students: IGroupOrderPrintStudent[] }) {
    return (
        <OrderTable>
            <thead>
                <tr>
                    <th>№</th>
                    <th>მოსწავლე</th>
                    <th>საათის ფასი</th>
                    <th>4 კვირაში საათები</th>
                    <th>4 კვირის გადასახადი</th>
                    <th>შენიშვნა</th>
                </tr>
            </thead>
            <tbody>
                {students.map((s, index) => (
                    <tr key={index}>
                        <td className="text-end">{index + 1}</td>
                        <td>{s.studentName}</td>
                        <td className="text-end">{formatAmount(s.oneHourFee)}</td>
                        <td className="text-end">{formatHours(s.fourWeekHours)}</td>
                        <td className="text-end">{formatAmount(s.fourWeekFee)}</td>
                        <td>{s.note}</td>
                    </tr>
                ))}
            </tbody>
        </OrderTable>
    );
}

//გაყვანილი მოსწავლეების სია (4): გაყვანის ხაზს ტარიფი არ აქვს
function StudentsList({ students }: { students: IGroupOrderPrintStudent[] }) {
    return (
        <OrderTable>
            <thead>
                <tr>
                    <th>№</th>
                    <th>მოსწავლე</th>
                    <th>შენიშვნა</th>
                </tr>
            </thead>
            <tbody>
                {students.map((s, index) => (
                    <tr key={index}>
                        <td className="text-end">{index + 1}</td>
                        <td>{s.studentName}</td>
                        <td>{s.note}</td>
                    </tr>
                ))}
            </tbody>
        </OrderTable>
    );
}

//ტარიფის ცვლილება (8, 10): ყოველი სიდიდე ძველით და ახლით, გვერდიგვერდ
function TariffChangesTable({ students }: { students: IGroupOrderPrintStudent[] }) {
    return (
        <OrderTable>
            <thead>
                <tr>
                    <th rowSpan={2}>№</th>
                    <th rowSpan={2}>მოსწავლე</th>
                    <th colSpan={2}>საათის ფასი</th>
                    <th colSpan={2}>4 კვირაში საათები</th>
                    <th colSpan={2}>4 კვირის გადასახადი</th>
                    <th rowSpan={2}>შენიშვნა</th>
                </tr>
                <tr>
                    <th>ძველი</th>
                    <th>ახალი</th>
                    <th>ძველი</th>
                    <th>ახალი</th>
                    <th>ძველი</th>
                    <th>ახალი</th>
                </tr>
            </thead>
            <tbody>
                {students.map((s, index) => (
                    <tr key={index}>
                        <td className="text-end">{index + 1}</td>
                        <td>{s.studentName}</td>
                        <td className="text-end">{formatAmount(s.previousOneHourFee)}</td>
                        <td className="text-end">{formatAmount(s.oneHourFee)}</td>
                        <td className="text-end">{formatHours(s.previousFourWeekHours)}</td>
                        <td className="text-end">{formatHours(s.fourWeekHours)}</td>
                        <td className="text-end">{formatAmount(s.previousFourWeekFee)}</td>
                        <td className="text-end">{formatAmount(s.fourWeekFee)}</td>
                        <td>{s.note}</td>
                    </tr>
                ))}
            </tbody>
        </OrderTable>
    );
}

//შექმნის ბრძანების ჯგუფის მონაცემები და მასწავლებელი სქემით
function GroupFields({ print }: { print: IGroupOrderPrint }) {
    const fields: [string, string][] = [
        ["სასწავლო წელი", print.academicYearName],
        ["საგანი", print.courseName],
        ["ზომა", print.groupSizeName],
        ["მოსწავლის სტატუსი", print.studentStatusName],
    ];
    if (print.teacher) fields.push(["მასწავლებელი", teacherWithScheme(print.teacher)]);
    return (
        <table className="group-order-fields">
            <tbody>
                {fields.map(([caption, value]) => (
                    <tr key={caption}>
                        <th>{caption}:</th>
                        <td>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

//ძველი განრიგი (6, 10) მხოლოდ მაშინ, როცა ბრძანების თარიღზე განრიგი იყო
function ScheduleChange({ print }: { print: IGroupOrderPrint }) {
    return (
        <>
            {print.previousDayTimePlaces.length > 0 && (
                <ScheduleTable caption="ძველი განრიგი:" dayTimePlaces={print.previousDayTimePlaces} />
            )}
            <ScheduleTable caption="ახალი განრიგი:" dayTimePlaces={print.dayTimePlaces} />
        </>
    );
}

//ტიპის ცხრილები (GROUP_ORDERS.md §7). 2, 7 და 9 მხოლოდ ტექსტია
function OrderBody({ print }: { print: IGroupOrderPrint }) {
    switch (print.orderType) {
        case GroupOrderType.CreateGroup:
            return (
                <>
                    <GroupFields print={print} />
                    <ScheduleTable caption="განრიგი:" dayTimePlaces={print.dayTimePlaces} />
                    <Caption text="მოსწავლეები:" />
                    <TariffsTable students={print.students} />
                </>
            );
        case GroupOrderType.AddStudents:
        case GroupOrderType.TransferStudents:
            return <TariffsTable students={print.students} />;
        case GroupOrderType.RemoveStudents:
            return <StudentsList students={print.students} />;
        case GroupOrderType.ChangeSchedule:
            return <ScheduleChange print={print} />;
        case GroupOrderType.ChangeStudentFees:
            return <TariffChangesTable students={print.students} />;
        case GroupOrderType.ChangeWeeklyHours:
            return (
                <>
                    <ScheduleChange print={print} />
                    <Caption text="მოსწავლეების საათები და ფასები:" />
                    <TariffChangesTable students={print.students} />
                </>
            );
        default:
            return null;
    }
}

type GroupOrderPrintSheetProps = {
    print: IGroupOrderPrint;
};

//ბრძანების ფურცელი (GROUP_ORDERS.md §7): ცენტრში ორგანიზაცია და ნომერი, მარჯვნივ გამოცემის თარიღი, ცენტრში სათაური;
//მერე ტექსტი, ტიპის ცხრილები ფასებით (D193) და ხელმოწერა. ორგანიზაცია და ხელმომწერი ბრძანებიდან მოდის
const GroupOrderPrintSheet: FC<GroupOrderPrintSheetProps> = ({ print }) => {
    const intro = groupOrderPrintIntro(print);
    return (
        <div className="group-order-sheet" data-testid="groupOrderSheet">
            <div className="group-order-head">
                {print.organizationName !== "" && <div>{print.organizationName}</div>}
                <div>ბრძანება № {print.number}</div>
            </div>
            <p className="group-order-date">{georgianDate(print.issueDate)}</p>
            <p className="group-order-title">{groupOrderPrintTitle(print.orderType)}</p>
            {intro !== null && <p>{intro}</p>}
            <OrderBody print={print} />
            <p className="group-order-signature">{signatureLine(print)}</p>
        </div>
    );
};

export default GroupOrderPrintSheet;
