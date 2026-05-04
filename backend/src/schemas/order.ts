import { z } from "zod";

export const OrderItemSchema = z.object({
  id: z.string().min(1, "Item id is required"),
  quantity: z
    .number({ invalid_type_error: "Quantity must be a number" })
    .int("Quantity must be an integer")
    .positive("Quantity must be greater than 0"),
});

export const CustomerSchema = z.object({
  name: z.string().trim().min(1, "Customer name is required"),
  email: z.string().email("A valid email is required"),
});

export const OrderRequestSchema = z.object({
  items: z.array(OrderItemSchema).min(1, "At least one item is required"),
  customer: CustomerSchema,
});

export type OrderItem = z.infer<typeof OrderItemSchema>;
export type Customer = z.infer<typeof CustomerSchema>;
export type OrderRequest = z.infer<typeof OrderRequestSchema>;

export type OrderConfirmedResponse = {
  orderId: string;
  status: "CONFIRMED";
  total: number;
};

export type OrderRejectedResponse = {
  orderId: string;
  status: "REJECTED";
  reason: "ORDER_TOTAL_TOO_HIGH";
  total: number;
};

export type OrderResponse = OrderConfirmedResponse | OrderRejectedResponse;
