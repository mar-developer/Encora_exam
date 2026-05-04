import { z } from "zod";

export const orderFormSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1, "Name is required"),
    email: z.string().email("Enter a valid email"),
  }),
  items: z
    .array(
      z.object({
        id: z.string().min(1, "Pick an item"),
        quantity: z.coerce
          .number({ invalid_type_error: "Enter a quantity" })
          .int("Whole numbers only")
          .positive("Must be greater than 0"),
      })
    )
    .min(1, "Add at least one item"),
});

export type OrderFormValues = z.infer<typeof orderFormSchema>;

export type OrderResponse =
  | { orderId: string; status: "CONFIRMED"; total: number }
  | {
      orderId: string;
      status: "REJECTED";
      reason: "ORDER_TOTAL_TOO_HIGH";
      total?: number;
    };

export type ValidationIssue = { path: string; message: string };

export type ApiError =
  | { error: "VALIDATION_ERROR"; issues: ValidationIssue[] }
  | { error: "UNKNOWN_ITEM"; itemId: string }
  | { error: string };
