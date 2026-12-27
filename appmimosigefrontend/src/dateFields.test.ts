import { describe, expect, it } from "vitest";

//Every date in the project is entered through the shared fields of src/appcarcass/editorParts: DateInput or
//DateTimeInput, and in the master-data editor OneDateBoxControl, which uses them. The browser's own date field has no
//common format, calendar button or clear button, so this test refuses it anywhere in src. A month is entered through
//src/monthInput/MonthInput: the browser's month field writes the month names in the browser's language
const sources = import.meta.glob<string>("./**/*.tsx", { query: "?raw", import: "default", eager: true });

const browserDateField = /(?<![A-Za-z])type=\{?["'`](?:date|datetime|datetime-local|month)["'`]/;

describe("date fields", () => {
    it("recognizes the browser's date field", () => {
        expect('<Form.Control type="date" />').toMatch(browserDateField);
        expect("<input type={'datetime-local'} />").toMatch(browserDateField);
        expect('<Form.Control type="month" />').toMatch(browserDateField);
        expect('<TextPickerInput pickerType="date" />').not.toMatch(browserDateField);
    });

    it("are all the shared ones", () => {
        const files = Object.entries(sources).filter(([path]) => !path.endsWith(".test.tsx"));
        expect(files.length).toBeGreaterThan(100);

        const wrong = files
            .filter(([, text]) =>
                text.split("\n").some((line) => !line.trim().startsWith("//") && browserDateField.test(line))
            )
            .map(([path]) => path);

        expect(wrong).toEqual([]);
    });
});
