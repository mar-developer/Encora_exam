import type { ApiError, OrderFormValues, OrderResponse } from "@/schemas/order";

export class OrderApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiError
  ) {
    super(formatApiError(body));
    this.name = "OrderApiError";
  }
}

export async function submitOrder(
  values: OrderFormValues
): Promise<OrderResponse> {
  const res = await fetch("/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(values),
  });

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new OrderApiError(res.status, {
      error: "INVALID_RESPONSE",
    } as ApiError);
  }

  if (!res.ok) {
    throw new OrderApiError(res.status, body as ApiError);
  }
  return body as OrderResponse;
}

function formatApiError(body: ApiError): string {
  if (body.error === "VALIDATION_ERROR" && "issues" in body) {
    return body.issues.map((i) => `${i.path}: ${i.message}`).join("; ");
  }
  if (body.error === "UNKNOWN_ITEM" && "itemId" in body) {
    return `Unknown item: ${body.itemId}`;
  }
  return body.error || "Request failed";
}
