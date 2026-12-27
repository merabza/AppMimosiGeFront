//MonthInput.tsx

import { useEffect, useRef, useState, type FC } from "react";
import { Button, Form, InputGroup, Overlay, Popover } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays } from "@fortawesome/free-solid-svg-icons";
import MonthPicker from "./MonthPicker";
import { formatMonthText, monthTextError, monthTextPlaceholder, parseMonthText } from "./monthText";

type MonthInputProps = {
    id: string;
    //"YYYY-MM" ან ""
    value: string;
    //იძახება მხოლოდ სრული სწორი თვით ან ""-ით
    onChange: (value: string) => void;
    required?: boolean;
};

//თვის ველი <input type="month">-ის ნაცვლად, DateInput-ის მსგავსად: ტექსტი "ნოემბერი 2026", ღილაკით ან Alt+↓-ით კი
//წლისა და თვის ასარჩევი იხსნება. ბრაუზერის საკუთარი ასარჩევი თვეებს ბრაუზერის ენით წერს, ამიტომ არ გამოიყენება
const MonthInput: FC<MonthInputProps> = ({ id, value, onChange, required }) => {
    const [text, setText] = useState(() => formatMonthText(value));
    const [shownValue, setShownValue] = useState(value);
    const [open, setOpen] = useState(false);
    const textRef = useRef<HTMLInputElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    //მნიშვნელობა გარედან შეიცვალა (მაგალითად, ჩატვირთვით)
    if (value !== shownValue) {
        setShownValue(value);
        if (parseMonthText(text) !== value) setText(formatMonthText(value));
    }

    const error = monthTextError(text);

    useEffect(() => {
        textRef.current?.setCustomValidity(error);
    }, [error]);

    const changeText = (newText: string) => {
        setText(newText);
        const parsed = parseMonthText(newText);
        if (parsed !== null && parsed !== value) onChange(parsed);
    };

    const closeToText = () => {
        setOpen(false);
        textRef.current?.focus();
    };

    return (
        <>
            <InputGroup hasValidation>
                <Form.Control
                    ref={textRef}
                    id={id}
                    type="text"
                    autoComplete="off"
                    style={{ paddingLeft: "0.5rem", paddingRight: "0.25rem" }}
                    placeholder={monthTextPlaceholder}
                    title={error || undefined}
                    value={text}
                    required={required}
                    isInvalid={error !== ""}
                    onChange={(e) => changeText(e.target.value)}
                    onBlur={() => {
                        //"11.2026" -> "ნოემბერი 2026"
                        const parsed = parseMonthText(text);
                        if (parsed !== null) setText(formatMonthText(parsed));
                    }}
                    onKeyDown={(e) => {
                        if (e.altKey && e.key === "ArrowDown") {
                            e.preventDefault();
                            setOpen(true);
                        }
                    }}
                />
                <Button
                    ref={buttonRef}
                    variant="outline-secondary"
                    className="px-2"
                    title="თვის არჩევა (Alt+↓)"
                    aria-label="თვის არჩევა"
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    tabIndex={-1}
                    onClick={() => setOpen(!open)}
                >
                    <FontAwesomeIcon icon={faCalendarDays} />
                </Button>
            </InputGroup>
            <Overlay
                target={buttonRef}
                show={open}
                placement="bottom-end"
                transition={false}
                rootClose
                onHide={() => setOpen(false)}
            >
                <Popover
                    id={`${id}Picker`}
                    role="dialog"
                    aria-label="თვის არჩევა"
                    style={{ width: "21rem", maxWidth: "none" }}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") closeToText();
                    }}
                >
                    <Popover.Body className="p-2">
                        <MonthPicker
                            value={parseMonthText(text) || value}
                            onPick={(month) => {
                                changeText(formatMonthText(month));
                                closeToText();
                            }}
                        />
                    </Popover.Body>
                </Popover>
            </Overlay>
        </>
    );
};

export default MonthInput;
