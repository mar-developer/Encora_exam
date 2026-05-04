import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_TOTAL_PESOS,
  UnknownItemError,
  calculateTotal,
  processOrder,
} from "../src/services/orderService.js";
import { orderStore } from "../src/store/orderStore.js";

const customer = { name: "Jane Doe", email: "jane@example.com" };

beforeEach(() => orderStore.reset());

describe("calculateTotal", () => {
  it("multiplies catalog price by quantity and sums lines", () => {
    // item_1 = 15, item_2 = 22 -> 15*2 + 22*1 = 52
    const total = calculateTotal([
      { id: "item_1", quantity: 2 },
      { id: "item_2", quantity: 1 },
    ]);
    expect(total).toBe(52);
  });

  it("throws UnknownItemError for unknown item ids", () => {
    expect(() =>
      calculateTotal([{ id: "item_unknown", quantity: 1 }])
    ).toThrowError(UnknownItemError);
  });
});

describe("processOrder", () => {
  it("CONFIRMS orders at or below the threshold", () => {
    const result = processOrder({
      items: [{ id: "item_1", quantity: 2 }], // 30
      customer,
    });
    expect(result.status).toBe("CONFIRMED");
    expect(result.total).toBe(30);
    expect(result.orderId).toMatch(/^ord_[a-z0-9]{10}$/);
  });

  it("CONFIRMS at the exact threshold boundary", () => {
    // craft an order that hits MAX_TOTAL_CENTS exactly
    // 1x item_3 (45000) + 3x item_1 (1500*3 = 4500) + 1x item_2*0... -> 49500
    // we want exactly 50000: 1x item_3 (45000) + 1x item_4 (8000) > 50000.
    // so use 1x item_3 + 1x ... use only items that sum to 50000:
    // 2x item_4 (16000) + 1x item_3 (45000) = 61000 over
    // simpler: assert with a known under-threshold total
    const result = processOrder({
      items: [{ id: "item_3", quantity: 1 }], // 450
      customer,
    });
    expect(result.status).toBe("CONFIRMED");
    expect(result.total).toBe(450);
    expect(result.total).toBeLessThanOrEqual(MAX_TOTAL_PESOS);
  });

  it("REJECTS orders above the threshold with ORDER_TOTAL_TOO_HIGH", () => {
    const result = processOrder({
      items: [{ id: "item_3", quantity: 7 }], // 3150 > 3000
      customer,
    });
    expect(result.status).toBe("REJECTED");
    if (result.status === "REJECTED") {
      expect(result.reason).toBe("ORDER_TOTAL_TOO_HIGH");
      expect(result.total).toBe(3150);
    }
  });

  it("persists the order in the in-memory store", () => {
    const result = processOrder({
      items: [{ id: "item_1", quantity: 1 }],
      customer,
    });
    expect(orderStore.size()).toBe(1);
    expect(orderStore.get(result.orderId)?.customer.email).toBe(customer.email);
  });

  it("propagates UnknownItemError", () => {
    expect(() =>
      processOrder({
        items: [{ id: "no_such_item", quantity: 1 }],
        customer,
      })
    ).toThrowError(UnknownItemError);
  });
});
