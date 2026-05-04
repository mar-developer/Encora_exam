import { Trash2, Plus } from "lucide-react";
import {
  useFieldArray,
  useFormContext,
  type Control,
  type FieldErrors,
} from "react-hook-form";
import { CATALOG } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrderFormValues } from "@/schemas/order";

export function ItemsField() {
  const { control, register, setValue, watch, formState } =
    useFormContext<OrderFormValues>();
  const { fields, append, remove } = useFieldArray({
    control: control as Control<OrderFormValues>,
    name: "items",
  });

  const errors: FieldErrors<OrderFormValues> = formState.errors;
  const itemsError = errors.items;
  const watchedItems = watch("items");

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <Label>Items</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ id: "", quantity: 1 })}
        >
          <Plus className="mr-1 h-4 w-4" /> Add item
        </Button>
      </div>

      <div className="space-y-2">
        {fields.map((field, index) => {
          const idError = errors.items?.[index]?.id?.message;
          const qtyError = errors.items?.[index]?.quantity?.message;
          const currentId = watchedItems?.[index]?.id ?? "";

          return (
            <div
              key={field.id}
              className="grid grid-cols-[minmax(0,1fr)_110px_auto] gap-2"
            >
              <div className="min-w-0">
                <Select
                  value={currentId}
                  onValueChange={(value) =>
                    setValue(`items.${index}.id`, value, {
                      shouldValidate: true,
                      shouldDirty: true,
                      shouldTouch: true,
                    })
                  }
                >
                  <SelectTrigger
                    aria-label={`Item ${index + 1}`}
                    className={cn(idError && "border-destructive")}
                  >
                    <SelectValue placeholder="Select an item" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATALOG.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} —{" "}
                        {(item.price).toLocaleString("en-PH", {
                          style: "currency",
                          currency: "PHP",
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {idError && (
                  <p className="mt-1 text-xs text-destructive">{idError}</p>
                )}
              </div>

              <div>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  aria-label={`Quantity for item ${index + 1}`}
                  className={cn(qtyError && "border-destructive")}
                  {...register(`items.${index}.quantity`, {
                    valueAsNumber: true,
                  })}
                />
                {qtyError && (
                  <p className="mt-1 text-xs text-destructive">{qtyError}</p>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove item ${index + 1}`}
                onClick={() => remove(index)}
                disabled={fields.length === 1}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </div>

      {itemsError && typeof itemsError.message === "string" && (
        <p className="text-xs text-destructive">{itemsError.message}</p>
      )}
    </div>
  );
}
