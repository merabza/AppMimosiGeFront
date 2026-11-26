//GroupPageOrders.tsx

import type { FC } from "react";
import { Dropdown, DropdownButton } from "react-bootstrap";
import { Link } from "react-router-dom";
import GridView from "../appcarcass/grid/GridView";
import CustomColumn from "../appcarcass/grid/columns/CustomColumn";
import type { IGridColumn } from "../appcarcass/grid/GridViewTypes";
import { useLazyGetGroupOrdersRowsDataQuery } from "../redux/api/groupOrdersApi";
import type { IGroupOrderRow } from "../redux/types/groupOrdersTypes";
import { formatDate } from "../studentContracts/dateFormat";
import { groupOrderEditUrl, newGroupOrderUrl } from "./groupOrdersMenu";
import { groupOrderTypeName } from "./groupOrderTypes";
import {
    groupPageOrderTypeText,
    groupPageOrdersFilterFields,
    groupPageOrderTypes,
} from "./groupPageOrdersText";

//ჯგუფის გვერდი ბრძანებების რეჟიმში (D199): ამ ჯგუფის ახალი ბრძანება და ჯგუფის ბრძანებების სია

//ტიპის არჩევა ხსნის ახალ ბრძანებას ამ ჯგუფით (რედაქტორი წელს ჯგუფიდან იღებს)
export const NewGroupPageOrder: FC<{ grpId: number }> = ({ grpId }) => (
    <DropdownButton id="newGroupOrder" title="ახალი ბრძანება" align="end">
        {groupPageOrderTypes.map((orderType) => (
            <Dropdown.Item key={orderType} as={Link} to={newGroupOrderUrl(orderType, grpId)}>
                {groupOrderTypeName(orderType)}
            </Dropdown.Item>
        ))}
    </DropdownButton>
);

function column(
    fieldName: string,
    caption: string,
    control: React.ReactNode | null = null
): IGridColumn {
    return {
        caption,
        visible: true,
        sortable: true,
        nullable: true,
        fieldName,
        isKey: false,
        control,
        changingFieldName: "",
        typeName: "",
    };
}

//სვეტის სახელით სერვერი ალაგებს (EGroupOrderSortField); დალაგების გარეშე ახალი ბრძანებებია პირველი (D217).
//ტიპი ბმულია, რადგან საწყის ბრძანებას ნომერი არ აქვს
const columns: IGridColumn[] = [
    column("number", "ნომერი"),
    column(
        "orderType",
        "ტიპი",
        <CustomColumn
            onGetCell={(_, record) => {
                const row = record as IGroupOrderRow;
                return <Link to={groupOrderEditUrl(row.id)}>{groupPageOrderTypeText(row)}</Link>;
            }}
        />
    ),
    column("orderDate", "თარიღი", <CustomColumn onGetCell={(value) => formatDate(value)} />),
    column(
        "isPaused",
        "სტატუსი",
        <CustomColumn
            onGetCell={(_, record) => ((record as IGroupOrderRow).isPaused ? "დაპაუზებული" : "")}
        />
    ),
    //GridView-ს გასაღები სვეტი სჭირდება; id-ით სერვერი არ ალაგებს
    { ...column("id", "ID"), isKey: true, visible: false, sortable: false },
];

//ჯგუფის ბრძანებები გვერდებად. სხვა ჯგუფისთვის კომპონენტი თავიდან უნდა შეიქმნას (key), რომ ძველი სია არ დარჩეს
export const GroupPageOrdersList: FC<{ grpId: number }> = ({ grpId }) => {
    const [getRowsData, { data: rowsData, isFetching }] = useLazyGetGroupOrdersRowsDataQuery();
    return (
        <GridView
            gridHeader="ბრძანებები"
            showCountColumn
            columns={columns}
            rowsData={rowsData}
            loading={isFetching}
            onLoadRows={(offset, rowsCount, sortByFields) =>
                getRowsData({
                    offset,
                    rowsCount,
                    sortByFields,
                    filterFields: groupPageOrdersFilterFields(grpId),
                })
            }
        />
    );
};
