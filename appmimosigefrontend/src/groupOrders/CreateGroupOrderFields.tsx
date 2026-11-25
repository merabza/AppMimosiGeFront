//CreateGroupOrderFields.tsx

import type { FC } from "react";
import type {
    IGroupOrderFormLookups,
    IGroupOrderStudentTariff,
} from "../redux/types/groupOrdersTypes";
import type { IGroupStudentContractLookup } from "../redux/types/groupsTypes";
import GroupDayTimePlacesTab from "../groups/GroupDayTimePlacesTab";
import {
    formWeeklyHours,
    type IGroupOrderForm,
    repeatedWeekDayKeys,
    withDayTimePlaces,
} from "./groupOrderForm";
import { formatHours } from "./groupOrderTariff";
import GroupOrderGroupFields from "./GroupOrderGroupFields";
import GroupOrderTeacherFields from "./GroupOrderTeacherFields";
import GroupOrderStudentLines from "./GroupOrderStudentLines";

type CreateGroupOrderFieldsProps = {
    form: IGroupOrderForm;
    lookups: IGroupOrderFormLookups;
    //ჯგუფის სასწავლო წლის კონტრაქტები; undefined, სანამ იტვირთება
    contracts: IGroupStudentContractLookup[] | undefined;
    //კონტრაქტების ნაგულისხმევი ტარიფი ჯგუფის საგნითა და ზომით (D218)
    tariffs: IGroupOrderStudentTariff[];
    setForm: (change: (form: IGroupOrderForm) => IGroupOrderForm) => void;
    //სტატუსის არჩევისას ცარიელ კოდს შეთავაზება ავსებს (D186)
    onStudentStatusChange: (studentStatusId: string) => void;
};

//ჯგუფის შექმნის ბრძანება (1, D186): ჯგუფის ველები, მასწავლებელი სქემით, განრიგი და მოსწავლეები. ყველა სტრიქონი
//ბრძანების თარიღიდან იწყება, ამიტომ თარიღები არ ჩანს. მოსწავლის საათებს ბრძანების განრიგი იძლევა (D187)
const CreateGroupOrderFields: FC<CreateGroupOrderFieldsProps> = (props) => {
    const { form, lookups, contracts, tariffs, setForm, onStudentStatusChange } = props;
    const weeklyHours = formWeeklyHours(form);

    return (
        <>
            <GroupOrderGroupFields
                form={form}
                lookups={lookups}
                setForm={setForm}
                onStudentStatusChange={onStudentStatusChange}
            />

            <h6 className="mt-2">მასწავლებელი</h6>
            <GroupOrderTeacherFields
                teacher={form.teacher}
                teacherContracts={lookups.teacherContracts}
                salarySchemes={lookups.salarySchemes}
                required={false}
                caption="მასწავლებელი / კონტრაქტი"
                onChange={(teacher) => setForm((f) => ({ ...f, teacher }))}
            />

            <h6 className="mt-2">განრიგი (კვირის საათები: {formatHours(weeklyHours)})</h6>
            <GroupDayTimePlacesTab
                rows={form.dayTimePlaces}
                lookups={lookups}
                overlapping={repeatedWeekDayKeys(form.dayTimePlaces)}
                withDates={false}
                onChange={(dayTimePlaces) => setForm((f) => withDayTimePlaces(f, dayTimePlaces))}
            />

            <h6 className="mt-3">მოსწავლეები</h6>
            <GroupOrderStudentLines
                lines={form.students}
                contracts={contracts}
                tariffs={tariffs}
                weeklyHours={weeklyHours}
                marked={new Set<number>()}
                onChange={(students) => setForm((f) => ({ ...f, students }))}
            />
        </>
    );
};

export default CreateGroupOrderFields;
