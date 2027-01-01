//App.test.tsx

import { library } from "@fortawesome/fontawesome-svg-core";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "./App";

//Only the routes are tested here: every page is replaced by its name and its route parameters
vi.mock("./appcarcass/common/PrivateApp", async () => ({ default: (await import("react-router-dom")).Outlet }));
vi.mock("./appcarcass/common/Layout", async () => ({ default: (await import("react-router-dom")).Outlet }));
vi.mock("./appcarcass/user/Profile", async () => (await import("./testUtils/pageStub")).pageStub("Profile"));
vi.mock("./appcarcass/rights/FrmRights", async () => (await import("./testUtils/pageStub")).pageStub("FrmRights"));
vi.mock("./appcarcass/masterdata/MdList", async () => (await import("./testUtils/pageStub")).pageStub("MdList"));
vi.mock("./appcarcass/masterdata/MdItemEdit", async () => (await import("./testUtils/pageStub")).pageStub("MdItemEdit"));
vi.mock("./studentContracts/StudentContracts", async () => (await import("./testUtils/pageStub")).pageStub("StudentContracts"));
vi.mock("./studentContracts/StudentContractEdit", async () => (await import("./testUtils/pageStub")).pageStub("StudentContractEdit"));
vi.mock("./teacherContracts/TeacherContracts", async () => (await import("./testUtils/pageStub")).pageStub("TeacherContracts"));
vi.mock("./teacherContracts/TeacherContractEdit", async () => (await import("./testUtils/pageStub")).pageStub("TeacherContractEdit"));
vi.mock("./groups/Groups", async () => (await import("./testUtils/pageStub")).pageStub("Groups"));
vi.mock("./groups/GroupEdit", async () => (await import("./testUtils/pageStub")).pageStub("GroupEdit"));
vi.mock("./groupOrders/GroupOrders", async () => (await import("./testUtils/pageStub")).pageStub("GroupOrders"));
vi.mock("./groupOrders/GroupOrderEdit", async () => (await import("./testUtils/pageStub")).pageStub("GroupOrderEdit"));
vi.mock("./groupOrders/GroupOrderPrint", async () => (await import("./testUtils/pageStub")).pageStub("GroupOrderPrint"));
vi.mock("./groupOrders/GroupOrdersMode", async () => (await import("./testUtils/pageStub")).pageStub("GroupOrdersMode"));
vi.mock("./lessonGenerator/LessonGeneratorLog", async () => (await import("./testUtils/pageStub")).pageStub("LessonGeneratorLog"));
vi.mock("./lessons/Lessons", async () => (await import("./testUtils/pageStub")).pageStub("Lessons"));
vi.mock("./lessons/LessonEdit", async () => (await import("./testUtils/pageStub")).pageStub("LessonEdit"));
vi.mock("./payments/Payments", async () => (await import("./testUtils/pageStub")).pageStub("Payments"));
vi.mock("./payments/PaymentEdit", async () => (await import("./testUtils/pageStub")).pageStub("PaymentEdit"));
vi.mock("./bankTransactions/BankTransactions", async () => (await import("./testUtils/pageStub")).pageStub("BankTransactions"));
vi.mock("./bankTransactions/BankTransactionEdit", async () => (await import("./testUtils/pageStub")).pageStub("BankTransactionEdit"));
vi.mock("./chargesAndPayments/ChargesAndPayments", async () => (await import("./testUtils/pageStub")).pageStub("ChargesAndPayments"));
vi.mock("./deposits/Deposits", async () => (await import("./testUtils/pageStub")).pageStub("Deposits"));
vi.mock("./crmCalls/CrmCalls", async () => (await import("./testUtils/pageStub")).pageStub("CrmCalls"));
vi.mock("./crmCalls/CrmCallEdit", async () => (await import("./testUtils/pageStub")).pageStub("CrmCallEdit"));
vi.mock("./workHours/WorkHours", async () => (await import("./testUtils/pageStub")).pageStub("WorkHours"));
vi.mock("./workHours/WorkHourEdit", async () => (await import("./testUtils/pageStub")).pageStub("WorkHourEdit"));
vi.mock("./salary/Salary", async () => (await import("./testUtils/pageStub")).pageStub("Salary"));
vi.mock("./salary/SalaryEdit", async () => (await import("./testUtils/pageStub")).pageStub("SalaryEdit"));
vi.mock("./salaryOrders/SalaryOrders", async () => (await import("./testUtils/pageStub")).pageStub("SalaryOrders"));
vi.mock("./salaryOrders/SalaryOrderEdit", async () => (await import("./testUtils/pageStub")).pageStub("SalaryOrderEdit"));
vi.mock("./salaryOrders/SalaryOrderPrint", async () => (await import("./testUtils/pageStub")).pageStub("SalaryOrderPrint"));
vi.mock("./salaryOrders/SalaryDayOrderEdit", async () => (await import("./testUtils/pageStub")).pageStub("SalaryDayOrderEdit"));
vi.mock("./salaryOrders/SalaryDayOrderPrint", async () => (await import("./testUtils/pageStub")).pageStub("SalaryDayOrderPrint"));
vi.mock("./holidays/Holidays", async () => (await import("./testUtils/pageStub")).pageStub("Holidays"));
vi.mock("./academicYear/NewAcademicYear", async () => (await import("./testUtils/pageStub")).pageStub("NewAcademicYear"));
vi.mock("./reports/Reports", async () => (await import("./testUtils/pageStub")).pageStub("Reports"));
vi.mock("./appcarcass/common/PageNotFound", async () => (await import("./testUtils/pageStub")).pageStub("PageNotFound"));
vi.mock("./appcarcass/common/LoginPage", async () => (await import("./testUtils/pageStub")).pageStub("LoginPage"));
vi.mock("./appcarcass/common/RegistrationPage", async () => (await import("./testUtils/pageStub")).pageStub("RegistrationPage"));
vi.mock("./appcarcass/common/ConfirmEmailPage", async () => (await import("./testUtils/pageStub")).pageStub("ConfirmEmailPage"));
vi.mock("./appcarcass/common/ChangeRequiredPasswordPage", async () => (await import("./testUtils/pageStub")).pageStub("ChangeRequiredPasswordPage"));
vi.mock("./appcarcass/common/ForgotPasswordPage", async () => (await import("./testUtils/pageStub")).pageStub("ForgotPasswordPage"));
vi.mock("./appcarcass/common/ResetPasswordPage", async () => (await import("./testUtils/pageStub")).pageStub("ResetPasswordPage"));
vi.mock("./appcarcass/common/ExternalLoginPage", async () => (await import("./testUtils/pageStub")).pageStub("ExternalLoginPage"));
vi.mock("./privacy/PrivacyPage", async () => (await import("./testUtils/pageStub")).pageStub("PrivacyPage"));
vi.mock("./pages/Home", async () => (await import("./testUtils/pageStub")).pageStub("Home"));

function openedPage(url: string): unknown {
    window.history.pushState({}, "", url);
    render(<App />);
    return JSON.parse(screen.getByTestId("page").textContent ?? "");
}

describe("App routes", () => {
    beforeEach(() => {
        window.history.pushState({}, "", "/");
    });

    it.each([
        ["/", "Home", {}],
        ["/profile", "Profile", {}],
        ["/Rights/v1/Roles/k1", "FrmRights", { rView: "v1", dtTable: "Roles", key: "k1" }],
        ["/Rights/v1/Roles", "FrmRights", { rView: "v1", dtTable: "Roles" }],
        ["/Rights/v1", "FrmRights", { rView: "v1" }],
        ["/Rights", "FrmRights", {}],
        ["/mdList/Courses/5", "MdList", { tableName: "Courses", recName: "5" }],
        ["/mdList/Courses", "MdList", { tableName: "Courses" }],
        ["/mdItemEdit/Courses/6", "MdItemEdit", { tableName: "Courses", mdIdValue: "6" }],
        ["/mdItemEdit/Courses", "MdItemEdit", { tableName: "Courses" }],
        ["/studentContracts", "StudentContracts", {}],
        ["/studentContractEdit/7", "StudentContractEdit", { scId: "7" }],
        ["/studentContractEdit", "StudentContractEdit", {}],
        ["/teacherContracts", "TeacherContracts", {}],
        ["/teacherContractEdit/7", "TeacherContractEdit", { id: "7" }],
        ["/teacherContractEdit", "TeacherContractEdit", {}],
        ["/groups", "Groups", {}],
        ["/groupEdit/7", "GroupEdit", { grpId: "7" }],
        ["/groupEdit", "GroupEdit", {}],
        ["/groupOrders", "GroupOrders", {}],
        ["/groupOrderEdit/7", "GroupOrderEdit", { orderId: "7" }],
        ["/groupOrderEdit", "GroupOrderEdit", {}],
        ["/groupOrderPrint/7", "GroupOrderPrint", { orderId: "7" }],
        ["/groupOrdersMode", "GroupOrdersMode", {}],
        ["/lessonGeneratorLog", "LessonGeneratorLog", {}],
        ["/lessons", "Lessons", {}],
        ["/lessonEdit/7", "LessonEdit", { lessonId: "7" }],
        ["/payments", "Payments", {}],
        ["/paymentEdit/7", "PaymentEdit", { paymentId: "7" }],
        ["/paymentEdit", "PaymentEdit", {}],
        ["/bankTransactions", "BankTransactions", {}],
        ["/bankTransactionEdit/7", "BankTransactionEdit", { bankTransactionId: "7" }],
        ["/chargesAndPayments", "ChargesAndPayments", {}],
        ["/deposits", "Deposits", {}],
        ["/crmCalls", "CrmCalls", {}],
        ["/crmCallEdit/7", "CrmCallEdit", { crmCallId: "7" }],
        ["/crmCallEdit", "CrmCallEdit", {}],
        ["/workHours", "WorkHours", {}],
        ["/workHourEdit/7", "WorkHourEdit", { whId: "7" }],
        ["/workHourEdit", "WorkHourEdit", {}],
        ["/salary", "Salary", {}],
        ["/salaryEdit/7", "SalaryEdit", { shId: "7" }],
        ["/salaryEdit", "SalaryEdit", {}],
        ["/salaryOrders", "SalaryOrders", {}],
        ["/salaryOrderEdit/7", "SalaryOrderEdit", { orderId: "7" }],
        ["/salaryOrderEdit", "SalaryOrderEdit", {}],
        ["/salaryOrderPrint/7", "SalaryOrderPrint", { orderId: "7" }],
        ["/salaryDayOrderEdit/7", "SalaryDayOrderEdit", { orderId: "7" }],
        ["/salaryDayOrderEdit", "SalaryDayOrderEdit", {}],
        ["/salaryDayOrderPrint/7", "SalaryDayOrderPrint", { orderId: "7" }],
        ["/mdList/Holidays/5", "Holidays", { recName: "5" }],
        ["/mdList/Holidays", "Holidays", {}],
        ["/newAcademicYear", "NewAcademicYear", {}],
        ["/reports", "Reports", {}],
        ["/login", "LoginPage", {}],
        ["/registration", "RegistrationPage", {}],
        ["/confirm-email", "ConfirmEmailPage", {}],
        ["/change-required-password", "ChangeRequiredPasswordPage", {}],
        ["/forgot-password", "ForgotPasswordPage", {}],
        ["/reset-password", "ResetPasswordPage", {}],
        ["/external-login", "ExternalLoginPage", {}],
        ["/privacy", "PrivacyPage", {}],
    ])("opens %s on %s", (url, page, params) => {
        expect(openedPage(url)).toEqual([page, params]);
    });

    it("shows the not found page for an unknown address", () => {
        expect(openedPage("/noSuchPage")).toEqual(["PageNotFound", {}]);
    });
});

describe("App icons", () => {
    //setupTests registers every icon itself, so what App registers is read from its own call
    it("registers the icons the menu and the buttons name", async () => {
        const add = vi.spyOn(library, "add");
        vi.resetModules();

        await import("./App");

        const names = add.mock.calls.flat().map((icon) => (icon as { iconName: string }).iconName);
        expect(names).toEqual(
            expect.arrayContaining(["users-gear", "house", "floppy-disk", "trash", "plus", "print", "xmark"])
        );
    });
});
