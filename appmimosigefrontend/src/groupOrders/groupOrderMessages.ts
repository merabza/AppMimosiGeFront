//groupOrderMessages.ts

import type { IGroupOrder } from "../redux/types/groupOrdersTypes";
import { GroupOrderType, groupOrderTypeName } from "./groupOrderTypes";

//ბრძანების სტატუსი: ახალი (შეუნახავი), დაპაუზებული (შექმნის ბრძანება მასწავლებლის ან განრიგის გარეშე, D186) ან მოქმედი
export function groupOrderStatusText(order: IGroupOrder | undefined): string {
    if (!order) return "ახალი";
    return order.isPaused ? "დაპაუზებული" : "მოქმედი";
}

//შექმნის ბრძანების შენახვის შედეგი სტატუსისთვის (D186, D213). savedIsPaused: შენახული ბრძანებისა (undefined: ახალი);
//willBePaused: ფორმას მასწავლებელი ან განრიგი აკლია. null: სტატუსი არ იცვლება
export function createOrderPauseMessage(
    savedIsPaused: boolean | undefined,
    willBePaused: boolean
): string | null {
    if (willBePaused)
        return savedIsPaused === false
            ? "მასწავლებლის ან განრიგის გარეშე ბრძანება ისევ დაპაუზდება: ჯგუფი წაიშლება გაკვეთილებითა და " +
                  "დასწრებით, ბრძანება კი თავისი ნომრითა და კოდით დარჩება"
            : "მასწავლებლის ან განრიგის გარეშე ბრძანება დაპაუზებულად შეინახება: ჯგუფი ჯერ არ შეიქმნება, კოდი " +
                  "კი დაკავებული იქნება. ბრძანება გააქტიურდება, როცა მასწავლებელი და განრიგი შეივსება";
    return savedIsPaused === true
        ? "მასწავლებელი და განრიგი შევსებულია: შენახვისას ბრძანება გააქტიურდება და ჯგუფი შეიქმნება"
        : null;
}

//წაშლის დადასტურება (D191, D192): შექმნის ბრძანება ჯგუფს შლის, ნომერი კი აღარ გამოიყენება
export function deleteOrderConfirmText(order: IGroupOrder): string {
    const name = `ბრძანება${order.number ? ` № ${order.number}` : ""} (${groupOrderTypeName(order.orderType)})`;
    const question = `დარწმუნებული ხართ, რომ გსურთ წაშალოთ ${name}?`;
    const group =
        order.orderType === GroupOrderType.CreateGroup && !order.isPaused
            ? ` ჯგუფი ${order.groupCode ?? ""} წაიშლება მისი სტრიქონებით, გაკვეთილებით, დასწრებითა და სხვა ბრძანებებით.`
            : "";
    const number = order.number ? " ბრძანების ნომერი აღარ გამოიყენება." : "";
    return `${question}${group}${number}`;
}
