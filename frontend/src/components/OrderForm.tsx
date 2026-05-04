import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ItemsField } from "@/components/ItemsField";
import { OrderResult } from "@/components/OrderResult";
import { OrderApiError, submitOrder } from "@/lib/api";
import { findCatalogItem } from "@/lib/catalog";
import { formatPesos } from "@/lib/utils";
import {
  orderFormSchema,
  type OrderFormValues,
  type OrderResponse,
} from "@/schemas/order";

const MIN_LOADING_MS = 2000;

function computeTotalPesos(
  items: OrderFormValues["items"] | undefined
): number {
  return (items ?? []).reduce((sum, line) => {
    const item = line?.id ? findCatalogItem(line.id) : undefined;
    const qty = Number(line?.quantity);
    if (!item || !Number.isFinite(qty) || qty <= 0) return sum;
    return sum + item.price * qty;
  }, 0);
}

// Lives inside FormProvider so its own watch() subscription fires reliably
// for setValue calls anywhere in the form tree (the same pattern ItemsField uses).
function EstimatedTotal() {
  const { watch } = useFormContext<OrderFormValues>();
  const items = watch("items");
  return (
    <div className="flex items-center justify-between rounded-md bg-secondary px-3 py-2 text-sm">
      <span className="text-muted-foreground">Estimated total</span>
      <span className="font-medium">
        {formatPesos(computeTotalPesos(items))}
      </span>
    </div>
  );
}

function ensureMinDuration(startedAt: number, minMs: number): Promise<void> {
  const remaining = minMs - (Date.now() - startedAt);
  return remaining > 0
    ? new Promise((resolve) => setTimeout(resolve, remaining))
    : Promise.resolve();
}

export function OrderForm() {
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customer: { name: "", email: "" },
      items: [{ id: "", quantity: 1 }],
    },
    mode: "onTouched",
  });

  const [result, setResult] = useState<OrderResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function onSubmit(values: OrderFormValues) {
    setSubmitError(null);
    setResult(null);
    const startedAt = Date.now();
    try {
      const res = await submitOrder(values);
      await ensureMinDuration(startedAt, MIN_LOADING_MS);
      setResult(res);
    } catch (err) {
      await ensureMinDuration(startedAt, MIN_LOADING_MS);
      if (err instanceof OrderApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Could not reach the server. Make sure the backend is running."
        );
      }
    }
  }

  const isSubmitting = form.formState.isSubmitting;
  const nameError = form.formState.errors.customer?.name?.message;
  const emailError = form.formState.errors.customer?.email?.message;

  return (
    <div className="w-full max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle>Place an order</CardTitle>
          <CardDescription>
            Submit a customer name, email, and items. Orders over ₱3,000 are
            rejected.
          </CardDescription>
        </CardHeader>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <CardContent className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground">
                  Customer
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-name">Name</Label>
                    <Input
                      id="customer-name"
                      autoComplete="name"
                      {...form.register("customer.name")}
                      aria-invalid={!!nameError}
                    />
                    {nameError && (
                      <p className="text-xs text-destructive">{nameError}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="customer-email">Email</Label>
                    <Input
                      id="customer-email"
                      type="email"
                      autoComplete="email"
                      {...form.register("customer.email")}
                      aria-invalid={!!emailError}
                    />
                    {emailError && (
                      <p className="text-xs text-destructive">{emailError}</p>
                    )}
                  </div>
                </div>
              </section>

              <Separator />

              <ItemsField />

              <EstimatedTotal />


              {submitError && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-5 w-5" />
                  <AlertTitle>Submission failed</AlertTitle>
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}
            </CardContent>

            <CardFooter className="justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "Submitting…" : "Submit Order"}
              </Button>
            </CardFooter>
          </form>
        </FormProvider>
      </Card>

      {result && <OrderResult result={result} />}
    </div>
  );
}
