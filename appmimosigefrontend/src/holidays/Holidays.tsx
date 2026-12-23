//Holidays.tsx

import { useEffect, type FC } from "react";
import { Alert, Button, Spinner } from "react-bootstrap";
import { useParams } from "react-router-dom";
import AlertMessages from "../appcarcass/common/AlertMessages";
import Loading from "../appcarcass/common/Loading";
import { NzInt } from "../appcarcass/common/myFunctions";
import MdGridView from "../appcarcass/masterdata/MdGridView";
import { useAppDispatch, useAppSelector } from "../appcarcass/redux/hooks";
import { clearAlert, EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { holidaysTableName, useRegisterEasterDaysMutation } from "../redux/api/holidaysApi";
import { easterDaysText } from "./easterDaysText";

//უქმე დღეები, /mdList/Holidays და /mdList/Holidays/:recName (AppMimosiGe#16): carcass-ის ცხრილი და ღილაკი, რომელიც
//მიმდინარე წლის აღდგომის დღეებს აფიქსირებს
const Holidays: FC = () => {
    const { recName } = useParams<{ recName: string }>();
    const dispatch = useAppDispatch();
    const { flatMenu, isMenuLoading } = useAppSelector((state) => state.navMenuState);
    const [registerEasterDays, { data: easterDays, isLoading: registering }] = useRegisterEasterDaysMutation();

    useEffect(() => {
        dispatch(clearAlert(EAlertKind.ApiMutation));
    }, [dispatch]);

    if (isMenuLoading || !flatMenu) return <Loading />;

    if (!flatMenu.some((f) => f.menLinkKey === "mdList" && f.menValue === holidaysTableName))
        return <h5>უქმე დღეების ნახვის უფლება არ გაქვთ</h5>;

    function handleEasterDays() {
        dispatch(clearAlert(EAlertKind.ApiMutation));
        void registerEasterDays();
    }

    return (
        <div>
            <div className="mb-2">
                <Button onClick={handleEasterDays} disabled={registering}>
                    აღდგომის დღეები
                    {registering && <Spinner size="sm" animation="border" />}
                </Button>
            </div>
            {easterDays && <Alert variant="info">{easterDaysText(easterDays)}</Alert>}
            <AlertMessages alertKind={EAlertKind.ApiMutation} />
            <MdGridView tableName={holidaysTableName} recId={NzInt(recName)} />
        </div>
    );
};

export default Holidays;
