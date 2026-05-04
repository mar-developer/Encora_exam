import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { orderStore } from "../src/store/orderStore.js";

const app = createApp();
const customer = { name: "Jane Doe", email: "jane@example.com" };

beforeEach(() => orderStore.reset());

describe("POST /orders", () => {
  it("returns CONFIRMED for a small order", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        items: [
          { id: "item_1", quantity: 2 },
          { id: "item_2", quantity: 1 },
        ],
        customer,
      });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("CONFIRMED");
    expect(res.body.total).toBe(52);
    expect(res.body.orderId).toMatch(/^ord_[a-z0-9]{10}$/);
  });

  it("returns REJECTED with reason ORDER_TOTAL_TOO_HIGH for large orders", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        items: [{ id: "item_3", quantity: 7 }], // 3150
        customer,
      });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "REJECTED",
      reason: "ORDER_TOTAL_TOO_HIGH",
      total: 3150,
    });
    expect(res.body.orderId).toMatch(/^ord_[a-z0-9]{10}$/);
  });

  it("rejects requests with no items (400)", async () => {
    const res = await request(app)
      .post("/orders")
      .send({ items: [], customer });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
    expect(res.body.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "items" }),
      ])
    );
  });

  it("rejects requests with quantity <= 0 (400)", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        items: [{ id: "item_1", quantity: 0 }],
        customer,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("rejects requests missing customer name/email (400)", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        items: [{ id: "item_1", quantity: 1 }],
        customer: { name: "", email: "not-an-email" },
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
    const paths = res.body.issues.map((i: { path: string }) => i.path);
    expect(paths).toEqual(
      expect.arrayContaining(["customer.name", "customer.email"])
    );
  });

  it("returns 400 UNKNOWN_ITEM for ids not in the catalog", async () => {
    const res = await request(app)
      .post("/orders")
      .send({
        items: [{ id: "ghost_item", quantity: 1 }],
        customer,
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "UNKNOWN_ITEM",
      itemId: "ghost_item",
    });
  });
});
