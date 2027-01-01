//PrivacyPage.test.tsx

import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

import { store } from "../redux/store";
import PrivacyPage from "./PrivacyPage";

afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

it("tells what Facebook gives and how it is deleted, at the address given to Meta", () => {
    //jsdom-ს scrollIntoView არ აქვს
    const scrolledTo: string[] = [];
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
        scrolledTo.push(this.id);
    });
    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={["/privacy#facebook-data-deletion"]}>
                <PrivacyPage />
            </MemoryRouter>
        </Provider>
    );

    expect(screen.getByRole("heading", { level: 1, name: "კონფიდენციალურობის პოლიტიკა" })).toBeInTheDocument();
    expect(screen.getByText(/თუ Facebook-ით შედიხართ/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Facebook-ისგან მიღებული მონაცემების წაშლა" })).toHaveAttribute(
        "id",
        "facebook-data-deletion"
    );
    expect(scrolledTo).toEqual(["facebook-data-deletion"]);
});
