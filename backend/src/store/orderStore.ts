import type { Customer, OrderItem, OrderResponse } from "../schemas/order.js";

export interface StoredOrder {
  orderId: string;
  customer: Customer;
  items: OrderItem[];
  total: number;
  status: OrderResponse["status"];
  reason?: "ORDER_TOTAL_TOO_HIGH";
  createdAt: string;
}

const orders = new Map<string, StoredOrder>();

export const orderStore = {
  save(order: StoredOrder): StoredOrder {
    orders.set(order.orderId, order);
    return order;
  },
  get(orderId: string): StoredOrder | undefined {
    return orders.get(orderId);
  },
  size(): number {
    return orders.size;
  },
  reset(): void {
    orders.clear();
  },
};
