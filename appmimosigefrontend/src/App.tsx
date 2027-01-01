//App.tsx

import "./App.css";

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryParamProvider } from "use-query-params";
import { ReactRouter6Adapter } from "use-query-params/adapters/react-router-6";

import LoginPage from "./appcarcass/common/LoginPage";
import PrivateApp from "./appcarcass/common/PrivateApp";
import RegistrationPage from "./appcarcass/common/RegistrationPage";
import ConfirmEmailPage from "./appcarcass/common/ConfirmEmailPage";
import ChangeRequiredPasswordPage from "./appcarcass/common/ChangeRequiredPasswordPage";
import ForgotPasswordPage from "./appcarcass/common/ForgotPasswordPage";
import ResetPasswordPage from "./appcarcass/common/ResetPasswordPage";
import ExternalLoginPage from "./appcarcass/common/ExternalLoginPage";

import { library } from "@fortawesome/fontawesome-svg-core";
import {
    faCheckSquare,
    faCoffee,
    faSync,
    faSave,
    faSignOutAlt,
    faHome,
    faAlignLeft,
    faBarcode,
    faArrowsAltH,
    faLongArrowAltDown,
    faSquare,
    faMicroscope,
    faFolder,
    faFolderOpen,
    faEdit,
    faTrash,
    faPlus,
    faPlusSquare,
    faMinusSquare,
    faWindowClose,
    faSignInAlt,
    faUserPlus,
    faUser,
    faUserMinus,
    faKey,
    faFileAlt,
    faMinus,
    faBezierCurve,
    faShapes,
    faArrowDown,
    faArrowUp,
    faChevronLeft,
    faFileExport,
    faTimes,
    faCheck,
    faUsersCog,
    faStream,
    faCheckCircle,
    faRobot,
    faPaperclip,
    faAngleLeft,
    faAngleDoubleLeft,
    faAngleRight,
    faAngleDoubleRight,
    faSort,
    faSortUp,
    faSortDown,
    faPaperPlane,
    faPrint,
} from "@fortawesome/free-solid-svg-icons";
import Layout from "./appcarcass/common/Layout";
import Profile from "./appcarcass/user/Profile";
import FrmRights from "./appcarcass/rights/FrmRights";
import Home from "./pages/Home";
import MdItemEdit from "./appcarcass/masterdata/MdItemEdit";
import PageNotFound from "./appcarcass/common/PageNotFound";
import type { FC } from "react";
import MdList from "./appcarcass/masterdata/MdList";
import StudentContracts from "./studentContracts/StudentContracts";
import StudentContractEdit from "./studentContracts/StudentContractEdit";
import TeacherContracts from "./teacherContracts/TeacherContracts";
import TeacherContractEdit from "./teacherContracts/TeacherContractEdit";
import Groups from "./groups/Groups";
import GroupEdit from "./groups/GroupEdit";
import GroupOrders from "./groupOrders/GroupOrders";
import GroupOrderEdit from "./groupOrders/GroupOrderEdit";
import GroupOrderPrint from "./groupOrders/GroupOrderPrint";
import GroupOrdersMode from "./groupOrders/GroupOrdersMode";
import LessonGeneratorLog from "./lessonGenerator/LessonGeneratorLog";
import Lessons from "./lessons/Lessons";
import LessonEdit from "./lessons/LessonEdit";
import Payments from "./payments/Payments";
import PaymentEdit from "./payments/PaymentEdit";
import BankTransactions from "./bankTransactions/BankTransactions";
import BankTransactionEdit from "./bankTransactions/BankTransactionEdit";
import ChargesAndPayments from "./chargesAndPayments/ChargesAndPayments";
import Deposits from "./deposits/Deposits";
import CrmCalls from "./crmCalls/CrmCalls";
import CrmCallEdit from "./crmCalls/CrmCallEdit";
import WorkHours from "./workHours/WorkHours";
import WorkHourEdit from "./workHours/WorkHourEdit";
import Salary from "./salary/Salary";
import SalaryEdit from "./salary/SalaryEdit";
import SalaryOrders from "./salaryOrders/SalaryOrders";
import SalaryOrderEdit from "./salaryOrders/SalaryOrderEdit";
import SalaryOrderPrint from "./salaryOrders/SalaryOrderPrint";
import SalaryDayOrderEdit from "./salaryOrders/SalaryDayOrderEdit";
import SalaryDayOrderPrint from "./salaryOrders/SalaryDayOrderPrint";
import Holidays from "./holidays/Holidays";
import NewAcademicYear from "./academicYear/NewAcademicYear";
import PrivacyPage from "./privacy/PrivacyPage";
import Reports from "./reports/Reports";

library.add(
    faCheckSquare,
    faCoffee,
    faSync,
    faSave,
    faSignOutAlt,
    faHome,
    faAlignLeft,
    faBarcode,
    faArrowsAltH,
    faLongArrowAltDown,
    faSquare,
    faMicroscope,
    faFolder,
    faFolderOpen,
    faEdit,
    faTrash,
    faPlus,
    faPlusSquare,
    faMinusSquare,
    faWindowClose,
    faSignInAlt,
    faUserPlus,
    faUser,
    faUserMinus,
    faKey,
    faFileAlt,
    faMinus,
    faBezierCurve,
    faShapes,
    faArrowDown,
    faArrowUp,
    faChevronLeft,
    faFileExport,
    faTimes,
    faCheck,
    faUsersCog,
    faStream,
    faCheckCircle,
    faRobot,
    faPaperclip,
    faAngleLeft,
    faAngleDoubleLeft,
    faAngleRight,
    faAngleDoubleRight,
    faSort,
    faSortUp,
    faSortDown,
    faPaperPlane,
    faPrint
);

const App: FC = () => {
    // console.log("App start");

    return (
        <BrowserRouter>
            <QueryParamProvider adapter={ReactRouter6Adapter}>
                {/* <div className="content-wrapper"> */}
                <Routes>
                    <Route path="/" element={<PrivateApp />}>
                        <Route path="/*" element={<Layout />}>
                            <Route index element={<Home />} />

                            <Route path="profile" element={<Profile />} />

                            <Route
                                path="Rights/:rView/:dtTable/:key"
                                element={<FrmRights />}
                            />
                            <Route
                                path="Rights/:rView/:dtTable"
                                element={<FrmRights />}
                            />
                            <Route
                                path="Rights/:rView"
                                element={<FrmRights />}
                            />
                            <Route path="Rights" element={<FrmRights />} />

                            <Route
                                path="mdList/:tableName/:recName"
                                element={<MdList />}
                            />
                            <Route
                                path="mdList/:tableName"
                                element={<MdList />}
                            />

                            <Route
                                path="mdItemEdit/:tableName/:mdIdValue"
                                element={<MdItemEdit />}
                            />
                            <Route
                                path="mdItemEdit/:tableName"
                                element={<MdItemEdit />}
                            />

                            {/* Project AppRoutes start */}
                            <Route
                                path="studentContracts"
                                element={<StudentContracts />}
                            />
                            <Route
                                path="studentContractEdit/:scId"
                                element={<StudentContractEdit />}
                            />
                            <Route
                                path="studentContractEdit"
                                element={<StudentContractEdit />}
                            />
                            <Route
                                path="teacherContracts"
                                element={<TeacherContracts />}
                            />
                            <Route
                                path="teacherContractEdit/:id"
                                element={<TeacherContractEdit />}
                            />
                            <Route
                                path="teacherContractEdit"
                                element={<TeacherContractEdit />}
                            />
                            <Route path="groups" element={<Groups />} />
                            <Route
                                path="groupEdit/:grpId"
                                element={<GroupEdit />}
                            />
                            <Route path="groupEdit" element={<GroupEdit />} />
                            <Route path="groupOrders" element={<GroupOrders />} />
                            <Route
                                path="groupOrderEdit/:orderId"
                                element={<GroupOrderEdit />}
                            />
                            <Route path="groupOrderEdit" element={<GroupOrderEdit />} />
                            <Route
                                path="groupOrderPrint/:orderId"
                                element={<GroupOrderPrint />}
                            />
                            <Route path="groupOrdersMode" element={<GroupOrdersMode />} />
                            <Route
                                path="lessonGeneratorLog"
                                element={<LessonGeneratorLog />}
                            />
                            <Route path="lessons" element={<Lessons />} />
                            <Route
                                path="lessonEdit/:lessonId"
                                element={<LessonEdit />}
                            />
                            <Route path="payments" element={<Payments />} />
                            <Route
                                path="paymentEdit/:paymentId"
                                element={<PaymentEdit />}
                            />
                            <Route path="paymentEdit" element={<PaymentEdit />} />
                            <Route
                                path="bankTransactions"
                                element={<BankTransactions />}
                            />
                            <Route
                                path="bankTransactionEdit/:bankTransactionId"
                                element={<BankTransactionEdit />}
                            />
                            <Route
                                path="chargesAndPayments"
                                element={<ChargesAndPayments />}
                            />
                            <Route path="deposits" element={<Deposits />} />
                            <Route path="crmCalls" element={<CrmCalls />} />
                            <Route
                                path="crmCallEdit/:crmCallId"
                                element={<CrmCallEdit />}
                            />
                            <Route path="crmCallEdit" element={<CrmCallEdit />} />
                            <Route path="workHours" element={<WorkHours />} />
                            <Route
                                path="workHourEdit/:whId"
                                element={<WorkHourEdit />}
                            />
                            <Route path="workHourEdit" element={<WorkHourEdit />} />
                            <Route path="salary" element={<Salary />} />
                            <Route path="salaryEdit/:shId" element={<SalaryEdit />} />
                            <Route path="salaryEdit" element={<SalaryEdit />} />
                            <Route path="salaryOrders" element={<SalaryOrders />} />
                            <Route
                                path="salaryOrderEdit/:orderId"
                                element={<SalaryOrderEdit />}
                            />
                            <Route path="salaryOrderEdit" element={<SalaryOrderEdit />} />
                            <Route
                                path="salaryOrderPrint/:orderId"
                                element={<SalaryOrderPrint />}
                            />
                            <Route
                                path="salaryDayOrderEdit/:orderId"
                                element={<SalaryDayOrderEdit />}
                            />
                            <Route path="salaryDayOrderEdit" element={<SalaryDayOrderEdit />} />
                            <Route
                                path="salaryDayOrderPrint/:orderId"
                                element={<SalaryDayOrderPrint />}
                            />
                            {/* mdList/:tableName-ზე ზუსტი მისამართი: ცხრილს აღდგომის დღეების ღილაკი აქვს */}
                            <Route path="mdList/Holidays/:recName" element={<Holidays />} />
                            <Route path="mdList/Holidays" element={<Holidays />} />
                            <Route path="newAcademicYear" element={<NewAcademicYear />} />
                            <Route path="reports" element={<Reports />} />

                            {/* Project AppRoutes finish */}

                            {/* 👇️ only match this when no other routes match */}
                            <Route path="*" element={<PageNotFound />} />
                        </Route>
                    </Route>
                    <Route path="login" element={<LoginPage />} />
                    <Route path="registration" element={<RegistrationPage />} />
                    <Route path="confirm-email" element={<ConfirmEmailPage />} />
                    <Route path="change-required-password" element={<ChangeRequiredPasswordPage />} />
                    <Route path="forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="reset-password" element={<ResetPasswordPage />} />
                    <Route path="external-login" element={<ExternalLoginPage />} />
                    <Route path="privacy" element={<PrivacyPage />} />
                </Routes>
                {/* </div> */}
            </QueryParamProvider>
        </BrowserRouter>
    );
};

export default App;
