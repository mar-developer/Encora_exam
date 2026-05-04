import { getCatalogItem } from "../data/catalog.js";
import { generateOrderId } from "../lib/orderId.js";
import type { OrderRequest, OrderResponse } from "../schemas/order.js";
import { orderStore } from "../store/orderStore.js";

export const MAX_TOTAL_PESOS = process.env.MAX_THRESHOLD_PESO 
  ? parseInt(process.env.MAX_THRESHOLD_PESO, 10) 
  : 3000;

export class UnknownItemError extends Error {
  constructor(public readonly itemId: string) {
    super(`Unknown item: ${itemId}`);
    this.name = "UnknownItemError";
  }
}

export function calculateTotal(items: OrderRequest["items"]): number {
  let total = 0;
  for (const line of items) {
    const item = getCatalogItem(line.id);
    if (!item) throw new UnknownItemError(line.id);
    total += item.price * line.quantity;
  }
  return total;
}

export function processOrder(input: OrderRequest): OrderResponse {
  const total = calculateTotal(input.items);
  const orderId = generateOrderId();
  const createdAt = new Date().toISOString();

  if (total > MAX_TOTAL_PESOS) {
    const stored = orderStore.save({
      orderId,
      customer: input.customer,
      items: input.items,
      total,
      status: "REJECTED",
      reason: "ORDER_TOTAL_TOO_HIGH",
      createdAt,
    });
    return {
      orderId: stored.orderId,
      status: "REJECTED",
      reason: "ORDER_TOTAL_TOO_HIGH",
      total: stored.total,
    };
  }

  const stored = orderStore.save({
    orderId,
    customer: input.customer,
    items: input.items,
    total,
    status: "CONFIRMED",
    createdAt,
  });
  return {
    orderId: stored.orderId,
    status: "CONFIRMED",
    total: stored.total,
  };
}
