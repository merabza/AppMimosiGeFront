//WeekDaysGroup.tsx

import type { FC } from "react";
import { Form } from "react-bootstrap";
import { toggleWeekDay, weekDays } from "./weekDays";

type WeekDaysGroupProps = {
    //დღეების მოსანიშნების id: `${id}1` … `${id}7`
    id: string;
    label: string;
    weekDayIds: number[];
    onChange: (weekDayIds: number[]) => void;
    //error note-ის ნაცვლად ჩანს
    error?: string | null;
    note: string;
};

//კვირის დღეების მოსანიშნები
const WeekDaysGroup: FC<WeekDaysGroupProps> = ({ id: groupId, label, weekDayIds, onChange, error, note }) => (
    <Form.Group className="mb-2" role="group" aria-labelledby={`${groupId}Label`}>
        <Form.Label id={`${groupId}Label`} as="div">
            {label}
        </Form.Label>
        {weekDays.map(({ id, name }) => (
            <Form.Check
                key={id}
                inline
                id={`${groupId}${id}`}
                label={name}
                checked={weekDayIds.includes(id)}
                onChange={(e) => onChange(toggleWeekDay(weekDayIds, id, e.target.checked))}
            />
        ))}
        <div>
            {error ? <Form.Text className="text-danger">{error}</Form.Text> : <Form.Text>{note}</Form.Text>}
        </div>
    </Form.Group>
);

export default WeekDaysGroup;
