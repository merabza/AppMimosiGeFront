//MonthInput.test.tsx

import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { monthNames } from "./monthNames";
import MonthInput from "./MonthInput";
import { formatMonthText, monthValue } from "./monthText";

function renderInput(initial: string) {
    const onChange = vi.fn();
    const Host = () => {
        const [value, setValue] = useState(initial);
        return (
            <>
                <label htmlFor="month">თვე</label>
                <MonthInput
                    id="month"
                    required
                    value={value}
                    onChange={(newValue) => {
                        onChange(newValue);
                        setValue(newValue);
                    }}
                />
                <button onClick={() => setValue("2025-02")}>outside</button>
            </>
        );
    };
    render(<Host />);
    return onChange;
}

const input = () => screen.getByLabelText("თვე") as HTMLInputElement;
const opener = () => screen.getByRole("button", { name: "თვის არჩევა" });
const picker = () => screen.queryByRole("dialog", { name: "თვის არჩევა" });
const month = (name: string) => within(picker()!).getByRole("button", { name });

describe("MonthInput", () => {
    it("shows the month with its Georgian name", () => {
        renderInput("2026-11");

        expect(input()).toHaveValue("ნოემბერი 2026");
        expect(picker()).not.toBeInTheDocument();
        expect(opener()).toHaveAttribute("aria-expanded", "false");
    });

    it("offers the twelve Georgian months of the chosen year and no days", async () => {
        const user = userEvent.setup();
        renderInput("2026-11");

        await user.click(opener());

        const names = within(picker()!)
            .getAllByRole("button")
            .map((button) => button.textContent);
        expect(names.filter((name) => name !== "")).toEqual(monthNames);
        expect(within(picker()!).getByText("2026")).toBeInTheDocument();
        expect(month("ნოემბერი")).toHaveAttribute("aria-pressed", "true");
        expect(month("ოქტომბერი")).toHaveAttribute("aria-pressed", "false");
        expect(month("ნოემბერი")).toHaveFocus();
    });

    it("picks a month of another year, closes and returns to the field", async () => {
        const user = userEvent.setup();
        const onChange = renderInput("2026-11");
        await user.click(opener());

        await user.click(month("შემდეგი წელი"));
        await user.click(month("წინა წელი"));
        await user.click(month("წინა წელი"));
        expect(onChange).not.toHaveBeenCalled();
        await user.click(month("მარტი"));

        expect(onChange.mock.calls).toEqual([["2025-03"]]);
        expect(input()).toHaveValue("მარტი 2025");
        expect(input()).toHaveFocus();
        expect(picker()).not.toBeInTheDocument();
    });

    it.each([
        ["2000-01", "წინა წელი", "შემდეგი წელი"],
        ["2099-12", "შემდეგი წელი", "წინა წელი"],
    ])("%s is the last year in its direction", async (value, blocked, free) => {
        renderInput(value);
        await userEvent.click(opener());

        expect(month(blocked)).toBeDisabled();
        expect(month(free)).toBeEnabled();
    });

    it("opens an empty field on the current month", async () => {
        const now = new Date();
        renderInput("");
        await userEvent.click(opener());

        const current = month(monthNames[now.getMonth()]);
        expect(within(picker()!).getByText(String(now.getFullYear()))).toBeInTheDocument();
        expect(current).toHaveAttribute("aria-current", "date");
        expect(current).toHaveAttribute("aria-pressed", "false");
        expect(current).toHaveFocus();
        await userEvent.click(current);
        expect(input()).toHaveValue(formatMonthText(monthValue(now.getFullYear(), now.getMonth() + 1)));
    });

    it("opens with Alt+↓ and closes with Escape", async () => {
        const user = userEvent.setup();
        const onChange = renderInput("2026-11");
        input().focus();

        await user.keyboard("{ArrowDown}");
        expect(picker()).not.toBeInTheDocument();
        await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
        expect(picker()).toBeInTheDocument();
        await user.keyboard("{Escape}");

        expect(picker()).not.toBeInTheDocument();
        expect(input()).toHaveFocus();
        expect(onChange).not.toHaveBeenCalled();
    });

    it("closes with the button and with a click elsewhere", async () => {
        const user = userEvent.setup();
        renderInput("2026-11");

        await user.click(opener());
        await user.click(opener());
        expect(picker()).not.toBeInTheDocument();

        await user.click(opener());
        await user.click(document.body);
        expect(picker()).not.toBeInTheDocument();
    });

    it("reports a typed month only when it is complete and writes it by name", async () => {
        const user = userEvent.setup();
        const onChange = renderInput("2026-11");

        await user.clear(input());
        await user.type(input(), "3.2027");
        expect(onChange.mock.calls).toEqual([[""], ["2027-03"]]);
        expect(input()).toHaveValue("3.2027");
        await user.tab();

        expect(input()).toHaveValue("მარტი 2027");
    });

    it("marks an unreadable text and keeps it", () => {
        const onChange = renderInput("2026-11");

        fireEvent.change(input(), { target: { value: "ნოემბერი 20" } });
        fireEvent.blur(input());

        expect(input()).toHaveValue("ნოემბერი 20");
        expect(input()).toBeInvalid();
        expect(input()).toHaveClass("is-invalid");
        expect(onChange).not.toHaveBeenCalled();
        fireEvent.change(input(), { target: { value: "ნოემბერი 2026" } });
        expect(input()).toBeValid();
        expect(input()).not.toHaveClass("is-invalid");
    });

    it("shows a value changed from outside", async () => {
        renderInput("2026-11");

        await userEvent.click(screen.getByRole("button", { name: "outside" }));

        expect(input()).toHaveValue("თებერვალი 2025");
    });
});
