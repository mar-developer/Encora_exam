import { CheckCircle2, XCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatPesos } from "@/lib/utils";
import type { OrderResponse } from "@/schemas/order";

const REJECTION_COPY: Record<string, string> = {
  ORDER_TOTAL_TOO_HIGH:
    "The order total exceeds the allowed limit. Please reduce the quantity or remove items.",
};

export function OrderResult({ result }: { result: OrderResponse }) {
  if (result.status === "CONFIRMED") {
    return (
      <Alert variant="success" className="mt-6">
        <CheckCircle2 className="h-5 w-5" />
        <AlertTitle>Order confirmed</AlertTitle>
        <AlertDescription>
          <div className="mt-1 space-y-0.5 text-sm">
            <p>
              Order ID: <span className="font-mono">{result.orderId}</span>
            </p>
            <p>
              Total:{" "}
              <span className="font-medium">{formatPesos(result.total)}</span>
            </p>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert variant="destructive" className="mt-6">
      <XCircle className="h-5 w-5" />
      <AlertTitle>Order rejected</AlertTitle>
      <AlertDescription>
        <div className="mt-1 space-y-0.5 text-sm">
          <p>{REJECTION_COPY[result.reason] ?? result.reason}</p>
          <p className="text-muted-foreground">
            Order ID: <span className="font-mono">{result.orderId}</span>
            {typeof result.total === "number" && (
              <> · Calculated total: {formatPesos(result.total)}</>
            )}
          </p>
        </div>
      </AlertDescription>
    </Alert>
  );
}
