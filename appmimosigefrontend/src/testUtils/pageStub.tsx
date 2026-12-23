//pageStub.tsx

import type { FC } from "react";
import { useParams } from "react-router-dom";

//The module of a page replaced by its name and its route parameters
export function pageStub(name: string): { default: FC } {
    const PageStub: FC = () => {
        //"*" is the rest of the address the layout route matches
        const params = Object.entries(useParams()).filter(([key]) => key !== "*");
        return <div data-testid="page">{JSON.stringify([name, Object.fromEntries(params)])}</div>;
    };
    return { default: PageStub };
}
