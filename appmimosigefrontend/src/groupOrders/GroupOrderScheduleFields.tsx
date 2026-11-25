//GroupOrderScheduleFields.tsx

import type { FC } from "react";
import { Alert } from "react-bootstrap";
import type {
    IGroupOrderFormLookups,
    IGroupOrderGroupState,
} from "../redux/types/groupOrdersTypes";
import GroupDayTimePlacesTab from "../groups/GroupDayTimePlacesTab";
import {
    type IGroupOrderForm,
    repeatedWeekDayKeys,
    scheduleWeeklyHours,
    withDayTimePlaces,
} from "./groupOrderForm";
import { isSameSchedule, scheduleHasOrderWeekDay, weekDayIdOf } from "./groupOrderSchedule";
import { formatHours, hoursTolerance } from "./groupOrderTariff";
import { GroupOrderType } from "./groupOrderTypes";

type GroupOrderScheduleFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    //ჯგუფის მდგომარეობა ბრძანების თარიღზე, ბრძანებამდე: მისი განრიგი მოქმედია
    group: IGroupOrderGroupState;
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
};

//განრიგის (6) და კვირის საათების (10) ბრძანების ახალი განრიგი (D188): ნაგულისხმევად მოქმედი განრიგია, ჩანს ძველი და ახალი
//კვირის საათები. გაფრთხილებები სერვერის უარებია: ახალი განრიგი მოქმედს ემთხვევა, 6-ში ჯამი იცვლება, ბრძანების
//თარიღის კვირის დღე ახალ განრიგში არ არის. ერთი კვირის დღე ორჯერ რედაქტორში მოინიშნება და არ ინახება (D55)
const GroupOrderScheduleFields: FC<GroupOrderScheduleFieldsProps> = (props) => {
    const { form, lookups, group, setForm } = props;
    const newWeeklyHours = scheduleWeeklyHours(form.dayTimePlaces);
    const weekDayId = weekDayIdOf(form.orderDate);
    const weekDayName = lookups.weekDays.find((d) => d.id === weekDayId)?.name ?? `${weekDayId}`;
    const keepsWeeklyHours = form.orderType === GroupOrderType.ChangeSchedule;

    return (
        <>
            <h6 className="mt-2">
                ახალი განრიგი (კვირის საათები: ძველი {formatHours(group.weeklyHours)}, ახალი{" "}
                {formatHours(newWeeklyHours)})
            </h6>
            <GroupDayTimePlacesTab
                rows={form.dayTimePlaces}
                lookups={lookups}
                overlapping={repeatedWeekDayKeys(form.dayTimePlaces)}
                withDates={false}
                onChange={(dayTimePlaces) => setForm((f) => withDayTimePlaces(f, dayTimePlaces))}
            />
            {isSameSchedule(form.dayTimePlaces, group.dayTimePlaces) && (
                <Alert variant="warning" className="mt-2">
                    ახალი განრიგი მოქმედს ემთხვევა: შეცვალეთ ის
                </Alert>
            )}
            {keepsWeeklyHours && Math.abs(newWeeklyHours - group.weeklyHours) > hoursTolerance && (
                <Alert variant="danger" className="mt-2">
                    განრიგის შეცვლისას კვირის საათების ჯამი ({formatHours(group.weeklyHours)}) უცვლელი
                    უნდა დარჩეს: საათები კვირის საათების შეცვლის ბრძანებით იცვლება
                </Alert>
            )}
            {!scheduleHasOrderWeekDay(form.dayTimePlaces, form.orderDate) && (
                <Alert variant="danger" className="mt-2">
                    ბრძანების თარიღის კვირის დღე ({weekDayName}) ახალი განრიგის ერთ-ერთი დღე უნდა იყოს
                </Alert>
            )}
        </>
    );
};

export default GroupOrderScheduleFields;
