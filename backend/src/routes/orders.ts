import { Router, type Request, type Response } from "express";
import { ZodError } from "zod";
import { OrderRequestSchema } from "../schemas/order.js";
import { processOrder, UnknownItemError } from "../services/orderService.js";

export const ordersRouter = Router();

ordersRouter.post("/orders", (req: Request, res: Response) => {
  const parsed = OrderRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      issues: formatIssues(parsed.error),
    });
  }

  try {
    const response = processOrder(parsed.data);
    return res.status(200).json(response);
  } catch (err) {
    if (err instanceof UnknownItemError) {
      return res.status(400).json({
        error: "UNKNOWN_ITEM",
        itemId: err.itemId,
      });
    }
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

function formatIssues(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}
