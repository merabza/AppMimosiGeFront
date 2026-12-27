//MonthPicker.tsx

import { useEffect, useRef, useState, type FC } from "react";
import { Button } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { monthNames } from "./monthNames";
import { maxMonthYear, minMonthYear, monthValue } from "./monthText";

type MonthPickerProps = {
    //"YYYY-MM" ან ""
    value: string;
    onPick: (value: string) => void;
};

//წელი ისრებით და თორმეტი თვე ღილაკებად, დღეების გარეშე. იხსნება არჩეული თვის წელზე, ცარიელზე კი მიმდინარეზე
const MonthPicker: FC<MonthPickerProps> = ({ value, onPick }) => {
    const [now] = useState(() => new Date());
    const [year, setYear] = useState(() => (value === "" ? now.getFullYear() : Number(value.slice(0, 4))));
    const currentMonth = monthValue(now.getFullYear(), now.getMonth() + 1);
    const startRef = useRef<HTMLButtonElement>(null);

    //გახსნისას ფოკუსი არჩეულ თვეზე დგება (ცარიელზე მიმდინარეზე), რომ კლავიატურითაც აირჩეს
    useEffect(() => {
        startRef.current?.focus({ preventScroll: true });
    }, []);

    return (
        <>
            <div className="d-flex align-items-center justify-content-between mb-2">
                <Button
                    variant="outline-secondary"
                    size="sm"
                    aria-label="წინა წელი"
                    disabled={year <= minMonthYear}
                    onClick={() => setYear(year - 1)}
                >
                    <FontAwesomeIcon icon={faChevronLeft} />
                </Button>
                <strong aria-live="polite">{year}</strong>
                <Button
                    variant="outline-secondary"
                    size="sm"
                    aria-label="შემდეგი წელი"
                    disabled={year >= maxMonthYear}
                    onClick={() => setYear(year + 1)}
                >
                    <FontAwesomeIcon icon={faChevronRight} />
                </Button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.25rem" }}>
                {monthNames.map((name, index) => {
                    const month = monthValue(year, index + 1);
                    const isCurrent = month === currentMonth;
                    return (
                        <Button
                            key={name}
                            ref={month === (value || currentMonth) ? startRef : undefined}
                            variant={month === value ? "primary" : isCurrent ? "outline-primary" : "light"}
                            size="sm"
                            aria-pressed={month === value}
                            aria-current={isCurrent ? "date" : undefined}
                            onClick={() => onPick(month)}
                        >
                            {name}
                        </Button>
                    );
                })}
            </div>
        </>
    );
};

export default MonthPicker;
