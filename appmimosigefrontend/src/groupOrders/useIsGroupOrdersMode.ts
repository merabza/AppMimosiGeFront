//useIsGroupOrdersMode.ts

import { useGetGroupOrdersModeQuery } from "../redux/api/groupOrdersApi";
import { useHasGroupOrdersRight } from "./groupOrdersMenu";

//ჯგუფის გვერდების რეჟიმი (D183): true — ჯგუფი მხოლოდ ბრძანებით იცვლება; undefined — ჯერ იტვირთება. რეჟიმის
//endpoint-ი ბრძანებების უფლებას ამოწმებს: მის გარეშე გვერდი ჯგუფების რეჟიმისაა, ბრძანებების რეჟიმში ჯგუფის შენახვას
//კი სერვერი უარყოფს (409). რეჟიმი ყოველ გახსნაზე იტვირთება, რომ სხვის გადართვას ქეში არ მალავდეს
export function useIsGroupOrdersMode(): boolean | undefined {
    const hasOrdersRight = useHasGroupOrdersRight();
    const { data: mode } = useGetGroupOrdersModeQuery(undefined, {
        skip: hasOrdersRight !== true,
        refetchOnMountOrArgChange: true,
    });
    if (hasOrdersRight === undefined) return undefined;
    if (!hasOrdersRight) return false;
    return mode?.isOrdersMode;
}
