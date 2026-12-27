//GroupOrders.tsx

import { useCallback, useEffect, useMemo, useRef, type FC } from "react";
import { Alert, Col, Dropdown, DropdownButton, Form, Row } from "react-bootstrap";
import { Link, useSearchParams } from "react-router-dom";
import GridView from "../appcarcass/grid/GridView";
import CustomColumn from "../appcarcass/grid/columns/CustomColumn";
import type {
    IGridColumn,
    ISortField,
} from "../appcarcass/grid/GridViewTypes";
import Loading from "../appcarcass/common/Loading";
import AlertMessages from "../appcarcass/common/AlertMessages";
import { EAlertKind } from "../appcarcass/redux/slices/alertSlice";
import { useAlert } from "../appcarcass/hooks/useAlert";
import {
    useGetGroupOrderFormLookupsQuery,
    useLazyGetGroupOrdersRowsDataQuery,
} from "../redux/api/groupOrdersApi";
import type { IGroupOrderRow } from "../redux/types/groupOrdersTypes";
import { formatDate } from "../studentContracts/dateFormat";
import { useDefaultAcademicYearId } from "../academicYear/academicYearChoice";
import DateInput from "../appcarcass/editorParts/DateInput";
import {
    groupOrderEditUrl,
    newGroupOrderUrl,
    useHasGroupOrdersRight,
} from "./groupOrdersMenu";
import {
    groupOrderTypeName,
    groupOrderTypes,
    newGroupOrderTypes,
} from "./groupOrderTypes";
import {
    buildGroupOrdersFilterFields,
    filterFromSearchParams,
    filterToSearchParams,
    isDateRangeInvalid,
    withDefaultAcademicYear,
    type IGroupOrdersListFilter,
} from "./groupOrdersListFilter";

interface IGridState {
    offset: number;
    rowsCount: number;
    sortByFields: ISortField[];
}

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

const dateColumn = (fieldName: string, caption: string) =>
    column(
        fieldName,
        caption,
        <CustomColumn onGetCell={(value) => formatDate(value)} />
    );

//ველების სახელებით სერვერი ალაგებს (backend-ის EGroupOrderSortField); ნომრით ჯერ წელი, მერე რიგითი ნომერი
//ლაგდება, დალაგების გარეშე კი ახალი ბრძანებებია პირველი (D217). ტიპი ბმულია, რადგან საწყის ბრძანებას ნომერი არ აქვს
const columns: IGridColumn[] = [
    column("number", "ნომერი"),
    column(
        "orderType",
        "ტიპი",
        <CustomColumn
            onGetCell={(_, record) => {
                const row = record as IGroupOrderRow;
                return (
                    <Link to={groupOrderEditUrl(row.id)}>
                        {groupOrderTypeName(row.orderType)}
                    </Link>
                );
            }}
        />
    ),
    dateColumn("orderDate", "თარიღი"),
    column("groupCode", "ჯგუფი"),
    column("targetGroupCode", "სამიზნე ჯგუფი"),
    column(
        "isPaused",
        "სტატუსი",
        <CustomColumn
            onGetCell={(_, record) =>
                (record as IGroupOrderRow).isPaused ? "დაპაუზებული" : ""
            }
        />
    ),
    dateColumn("issueDate", "გამოცემის თარიღი"),
    column("academicYearName", "სასწ. წელი"),
    //GridView-ს გასაღები სვეტი სჭირდება; id-ით სერვერი არ ალაგებს
    { ...column("id", "ID"), isKey: true, visible: false, sortable: false },
];

//ჯგუფების ბრძანებების სია (GROUP_ORDERS.md §6): ფილტრები წლით, ჯგუფით, ტიპით, სტატუსითა და თარიღებით, და ახალი
//ბრძანება ტიპის არჩევით
const GroupOrders: FC = () => {
    const hasRight = useHasGroupOrdersRight();
    //წლები და მიმდინარე წელი; ჯგუფები მხოლოდ წლით მოდის
    const { data: lookups, isLoading: lookupsLoading } =
        useGetGroupOrderFormLookupsQuery({}, { skip: !hasRight });
    //გლობალურად არჩეული (ზედა მენიუ) ან მიმდინარე სასწავლო წელი (ნაწილი 20)
    const defaultAcademicYearId = useDefaultAcademicYearId(lookups);
    const [getRowsData, { data: rowsData, isFetching }] =
        useLazyGetGroupOrdersRowsDataQuery();
    const [ApiLoadHaveErrors] = useAlert(EAlertKind.ApiLoad);
    const [searchParams, setSearchParams] = useSearchParams();

    const urlFilter = useMemo(
        () => filterFromSearchParams(searchParams),
        [searchParams]
    );
    const filter = useMemo(
        () => withDefaultAcademicYear(urlFilter, defaultAcademicYearId),
        [urlFilter, defaultAcademicYearId]
    );
    const { data: yearLookups } = useGetGroupOrderFormLookupsQuery(
        { academicYearId: Number(filter.academicYearId) },
        { skip: !lookups || filter.academicYearId === "" }
    );
    const rangeInvalid = isDateRangeInvalid(filter);
    const gridState = useRef<IGridState>({
        offset: 0,
        rowsCount: 10,
        sortByFields: [],
    });

    const load = useCallback(
        (state: IGridState) => {
            gridState.current = state;
            //ნაგულისხმევი წელი ცნობარებიდან მოდის
            if (!lookups || rangeInvalid) return;
            getRowsData({
                ...state,
                filterFields: buildGroupOrdersFilterFields(filter),
            });
        },
        [getRowsData, lookups, filter, rangeInvalid]
    );

    //ფილტრის შეცვლისას სია პირველი გვერდიდან იტვირთება
    useEffect(() => {
        load({ ...gridState.current, offset: 0 });
    }, [load]);

    if (hasRight === undefined || lookupsLoading) return <Loading />;

    if (!hasRight) return <h5>ბრძანებების ნახვის უფლება არ გაქვთ</h5>;

    if (ApiLoadHaveErrors || !lookups)
        return (
            <div>
                <h5>ჩატვირთვის პრობლემა</h5>
                <AlertMessages alertKind={EAlertKind.ApiLoad} />
            </div>
        );

    const setFilter = (changes: Partial<IGroupOrdersListFilter>) =>
        setSearchParams(filterToSearchParams({ ...filter, ...changes }), {
            replace: true,
        });

    //ჯგუფი წლისაა: ყველა წლისთვის ჯგუფით ფილტრი არ არის
    const groups = filter.academicYearId === "" ? [] : (yearLookups?.groups ?? []);

    return (
        <div>
            <Form className="mb-2" onSubmit={(e) => e.preventDefault()}>
                <Row>
                    <Col sm="2">
                        <Form.Label htmlFor="filterAcademicYear">
                            სასწავლო წელი
                        </Form.Label>
                        <Form.Select
                            id="filterAcademicYear"
                            value={filter.academicYearId}
                            onChange={(e) =>
                                setFilter({
                                    academicYearId: e.target.value,
                                    groupId: "",
                                })
                            }
                        >
                            <option value="">ყველა</option>
                            {lookups.academicYears.map((ay) => (
                                <option key={ay.id} value={ay.id}>
                                    {ay.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Col>
                    <Col sm="2">
                        <Form.Label htmlFor="filterGroup">ჯგუფი</Form.Label>
                        <Form.Select
                            id="filterGroup"
                            value={filter.groupId}
                            disabled={filter.academicYearId === ""}
                            onChange={(e) => setFilter({ groupId: e.target.value })}
                        >
                            <option value="">ყველა</option>
                            {groups.map((g) => (
                                <option key={g.grpId} value={g.grpId}>
                                    {g.groupCode}
                                </option>
                            ))}
                        </Form.Select>
                    </Col>
                    <Col sm="3">
                        <Form.Label htmlFor="filterOrderType">ტიპი</Form.Label>
                        <Form.Select
                            id="filterOrderType"
                            value={filter.orderType}
                            onChange={(e) => setFilter({ orderType: e.target.value })}
                        >
                            <option value="">ყველა</option>
                            {groupOrderTypes.map((orderType) => (
                                <option key={orderType} value={orderType}>
                                    {groupOrderTypeName(orderType)}
                                </option>
                            ))}
                        </Form.Select>
                    </Col>
                    <Col sm="2">
                        <Form.Label htmlFor="filterIsPaused">სტატუსი</Form.Label>
                        <Form.Select
                            id="filterIsPaused"
                            value={filter.isPaused}
                            onChange={(e) => setFilter({ isPaused: e.target.value })}
                        >
                            <option value="">ყველა</option>
                            <option value="true">დაპაუზებული</option>
                            <option value="false">დაპაუზებულის გარეშე</option>
                        </Form.Select>
                    </Col>
                </Row>
                <Row className="mt-2">
                    <Col sm="2">
                        <Form.Label htmlFor="filterDateFrom">თარიღიდან</Form.Label>
                        <DateInput
                            id="filterDateFrom"
                            value={filter.dateFrom}
                            onChange={(value) => setFilter({ dateFrom: value })}
                        />
                    </Col>
                    <Col sm="2">
                        <Form.Label htmlFor="filterDateTo">თარიღამდე</Form.Label>
                        <DateInput
                            id="filterDateTo"
                            value={filter.dateTo}
                            onChange={(value) => setFilter({ dateTo: value })}
                        />
                    </Col>
                </Row>
            </Form>
            {rangeInvalid && (
                <Alert variant="warning">
                    დაწყების თარიღი დასრულების თარიღზე გვიან არის
                </Alert>
            )}
            <Row>
                <Col>
                    <h4>ბრძანებები</h4>
                </Col>
                <Col xs="auto">
                    <DropdownButton
                        id="newGroupOrder"
                        title="ახალი ბრძანება"
                        align="end"
                    >
                        {newGroupOrderTypes.map((orderType) => (
                            <Dropdown.Item
                                key={orderType}
                                as={Link}
                                to={newGroupOrderUrl(orderType)}
                            >
                                {groupOrderTypeName(orderType)}
                            </Dropdown.Item>
                        ))}
                    </DropdownButton>
                </Col>
            </Row>
            <GridView
                showCountColumn
                columns={columns}
                rowsData={rangeInvalid ? undefined : rowsData}
                loading={isFetching}
                onLoadRows={(offset, rowsCount, sortByFields) =>
                    load({ offset, rowsCount, sortByFields })
                }
            />
        </div>
    );
};

export default GroupOrders;
