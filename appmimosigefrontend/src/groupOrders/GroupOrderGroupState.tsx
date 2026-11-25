//GroupOrderGroupState.tsx

import type { FC } from "react";
import { Alert, Card } from "react-bootstrap";
import type {
    IGroupOrderFormLookups,
    IGroupOrderGroupState,
} from "../redux/types/groupOrdersTypes";
import type { ILookupItem } from "../redux/types/studentContractsTypes";
import { formatDate, toDateInputValue } from "../studentContracts/dateFormat";
import { formatHours } from "./groupOrderTariff";

type GroupOrderGroupStateProps = {
    state: IGroupOrderGroupState;
    //ბრძანების თარიღი, "YYYY-MM-DD"
    orderDate: string;
    lookups: IGroupOrderFormLookups;
    //"ჯგუფი", გადაყვანისას "საიდან" ან "სად"
    caption: string;
};

const nameOf = (items: ILookupItem[], id: number) =>
    items.find((item) => item.id === id)?.name ?? `${id}`;

//ჯგუფის მდგომარეობა ბრძანების თარიღზე, ბრძანებამდე (ცნობარები, C3): მოქმედი სტრიქონები და კვირის საათები.
//გაფრთხილებები სერვერის უარებია: D202, ჯგუფის დაწყებამდე და დახურვის შემდეგ ბრძანება არ ინახება (D190)
const GroupOrderGroupState: FC<GroupOrderGroupStateProps> = (props) => {
    const { state, orderDate, lookups, caption } = props;
    const startDate = toDateInputValue(state.startDate);
    const voidDate = toDateInputValue(state.voidDate);

    return (
        <Card className="mb-2" aria-label={`${caption} ${state.groupCode}`}>
            <Card.Body className="py-2">
                <div>
                    <strong>
                        {caption} {state.groupCode}
                    </strong>{" "}
                    {formatDate(orderDate)}-ზე, ბრძანებამდე:{" "}
                    {state.isActive ? "მოქმედია" : "უმოქმედოა"}
                </div>
                <div>
                    მასწავლებელი:{" "}
                    {state.teachers.length === 0
                        ? "არ ჰყავს"
                        : state.teachers
                              .map(
                                  (t) =>
                                      `${nameOf(lookups.teacherContracts, t.teacherContractId)} (${nameOf(
                                          lookups.salarySchemes,
                                          t.salarySchemaId
                                      )})`
                              )
                              .join("; ")}
                </div>
                <div>
                    განრიგი:{" "}
                    {state.dayTimePlaces.length === 0
                        ? "არ არის"
                        : state.dayTimePlaces
                              .map(
                                  (d) =>
                                      `${nameOf(lookups.weekDays, d.weekDayId)} ${nameOf(
                                          lookups.lessonStartTimes,
                                          d.lessonStartTimeId
                                      )} (${formatHours(d.hoursCount)} სთ, ოთახი ${nameOf(
                                          lookups.rooms,
                                          d.roomId
                                      )})`
                              )
                              .join("; ")}
                    ; კვირის საათები: {formatHours(state.weeklyHours)}
                </div>
                <div>
                    მოსწავლეები ({state.students.length})
                    {state.students.length > 0 &&
                        `: ${state.students.map((s) => s.studentContractName).join("; ")}`}
                </div>
                {!state.canHaveOrders && (
                    <Alert variant="danger" className="mt-2 mb-0">
                        ამ ჯგუფს ბრძანება ვერ შეექმნება: მას არც საწყისი ბრძანება აქვს და არც
                        გააქტიურებული შექმნის ბრძანება
                    </Alert>
                )}
                {startDate !== "" && orderDate < startDate && (
                    <Alert variant="danger" className="mt-2 mb-0">
                        ბრძანების თარიღი ჯგუფის დაწყებაზე ({formatDate(startDate)}) ადრეა
                    </Alert>
                )}
                {voidDate !== "" && voidDate <= orderDate && (
                    <Alert variant="danger" className="mt-2 mb-0">
                        ჯგუფი {formatDate(voidDate)}-დან დახურულია
                    </Alert>
                )}
            </Card.Body>
        </Card>
    );
};

export default GroupOrderGroupState;
