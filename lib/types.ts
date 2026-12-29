import type { Cart } from "./catalog";
export type Order = {
  id: string;
  cart: Cart;
  address: string;
  slot: string;
  payment: string;
  total: number;
  status: number;
  date: string;
  delivery_day?: string;
  store: number;
  refund?: string;
};
export type State = {
  kitchen?: import("./kitchen").KitchenData;
  prices?: Cart;
  family?: string;
  shared?: Cart;
  role: string;
  orders: Order[];
  stock: Cart[];
  audit: string[];
  user: string;
};
export const slots = [
  "Tomorrow • 7–10 am",
  "Tomorrow • 12–3 pm",
  "Tomorrow • 5–8 pm",
];
