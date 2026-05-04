import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrderForm } from "@/components/OrderForm";
import * as api from "@/lib/api";

afterEach(() => vi.restoreAllMocks());

// Submit handler enforces a 2s minimum loading duration for UX, so any assertion
// that waits for the post-submit UI needs a longer findBy timeout than the 1s default.
const AFTER_SUBMIT = { timeout: 4000 };

async function fillValidCustomer(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/name/i), "Jane Doe");
  await user.type(screen.getByLabelText(/email/i), "jane@example.com");
}

async function pickFirstItem(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox", { name: /item 1/i }));
  const option = await screen.findByRole("option", { name: /coffee beans/i });
  await user.click(option);
}

function getEstimatedTotalRow() {
  return screen.getByText(/estimated total/i).parentElement!;
}

describe("OrderForm", () => {
  it("blocks submit and shows validation errors when fields are invalid", async () => {
    const submitSpy = vi.spyOn(api, "submitOrder");
    const user = userEvent.setup();
    render(<OrderForm />);

    await user.type(screen.getByLabelText(/email/i), "not-an-email");
    await user.click(screen.getByRole("button", { name: /submit order/i }));

    expect(await screen.findByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it("submits a valid order and renders the confirmation", async () => {
    const submitSpy = vi.spyOn(api, "submitOrder").mockResolvedValue({
      orderId: "ord_test123456",
      status: "CONFIRMED",
      total: 15,
    });
    const user = userEvent.setup();
    render(<OrderForm />);

    await user.type(screen.getByLabelText(/name/i), "Jane Doe");
    await user.type(screen.getByLabelText(/email/i), "jane@example.com");

    // pick the first catalog item via the select
    await user.click(screen.getByRole("combobox", { name: /item 1/i }));
    const option = await screen.findByRole("option", {
      name: /coffee beans/i,
    });
    await user.click(option);

    await user.click(screen.getByRole("button", { name: /submit order/i }));

    await waitFor(() => expect(submitSpy).toHaveBeenCalledOnce());
    expect(submitSpy.mock.calls[0]?.[0]).toMatchObject({
      customer: { name: "Jane Doe", email: "jane@example.com" },
      items: [{ id: "item_1", quantity: 1 }],
    });

    expect(
      await screen.findByText(/order confirmed/i, undefined, AFTER_SUBMIT)
    ).toBeInTheDocument();
    expect(screen.getByText(/ord_test123456/)).toBeInTheDocument();
  });

  it("renders the rejection alert with the humanised reason copy", async () => {
    vi.spyOn(api, "submitOrder").mockResolvedValue({
      orderId: "ord_rejected001",
      status: "REJECTED",
      reason: "ORDER_TOTAL_TOO_HIGH",
      total: 900,
    });
    const user = userEvent.setup();
    render(<OrderForm />);

    await fillValidCustomer(user);
    await pickFirstItem(user);
    await user.click(screen.getByRole("button", { name: /submit order/i }));

    expect(
      await screen.findByText(/order rejected/i, undefined, AFTER_SUBMIT)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/order total exceeds the allowed limit/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/ord_rejected001/)).toBeInTheDocument();
    expect(screen.getByText(/₱900\.00/)).toBeInTheDocument();
  });

  it("estimated total sums every row, not just the first", async () => {
    const user = userEvent.setup();
    render(<OrderForm />);

    // Row 1 — Ceramic Mug ($22) × 1 (default qty)
    await user.click(screen.getByRole("combobox", { name: /item 1/i }));
    await user.click(await screen.findByRole("option", { name: /ceramic mug/i }));
    await waitFor(() =>
      expect(getEstimatedTotalRow()).toHaveTextContent(/₱22\.00/)
    );

    // Row 2 — Espresso Machine ($450) × 5
    await user.click(screen.getByRole("button", { name: /add item/i }));
    await user.click(screen.getByRole("combobox", { name: /item 2/i }));
    await user.click(
      await screen.findByRole("option", { name: /espresso machine/i })
    );
    const qty2 = screen.getByRole("spinbutton", { name: /quantity for item 2/i });
    await user.clear(qty2);
    await user.type(qty2, "5");

    // 22 + (450 × 5) = 2,272
    await waitFor(() =>
      expect(getEstimatedTotalRow()).toHaveTextContent(/₱2,272\.00/)
    );
  });

  it("adds and removes item rows; remove is disabled with one row left", async () => {
    const user = userEvent.setup();
    render(<OrderForm />);

    expect(screen.getAllByRole("combobox", { name: /item \d+/i })).toHaveLength(
      1
    );
    expect(screen.getByRole("button", { name: /remove item 1/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /add item/i }));
    await user.click(screen.getByRole("button", { name: /add item/i }));
    expect(screen.getAllByRole("combobox", { name: /item \d+/i })).toHaveLength(
      3
    );

    await user.click(screen.getByRole("button", { name: /remove item 2/i }));
    expect(screen.getAllByRole("combobox", { name: /item \d+/i })).toHaveLength(
      2
    );

    await user.click(screen.getByRole("button", { name: /remove item 2/i }));
    const lastRemove = screen.getByRole("button", { name: /remove item 1/i });
    expect(lastRemove).toBeDisabled();
  });

  it("shows a friendly error when the network request fails", async () => {
    vi.spyOn(api, "submitOrder").mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    render(<OrderForm />);

    await fillValidCustomer(user);
    await pickFirstItem(user);
    await user.click(screen.getByRole("button", { name: /submit order/i }));

    const alert = await screen.findByRole("alert", undefined, AFTER_SUBMIT);
    expect(within(alert).getByText(/submission failed/i)).toBeInTheDocument();
    expect(
      within(alert).getByText(/could not reach the server/i)
    ).toBeInTheDocument();
  });

  it("surfaces the API error message when the server returns a typed error", async () => {
    const { OrderApiError } = await import("@/lib/api");
    vi.spyOn(api, "submitOrder").mockRejectedValue(
      new OrderApiError(400, { error: "UNKNOWN_ITEM", itemId: "item_999" })
    );
    const user = userEvent.setup();
    render(<OrderForm />);

    await fillValidCustomer(user);
    await pickFirstItem(user);
    await user.click(screen.getByRole("button", { name: /submit order/i }));

    const alert = await screen.findByRole("alert", undefined, AFTER_SUBMIT);
    expect(within(alert).getByText(/unknown item: item_999/i)).toBeInTheDocument();
  });
});
