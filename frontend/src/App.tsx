import { OrderForm } from "@/components/OrderForm";

export default function App() {
  return (
    <main className="min-h-full bg-gradient-to-b from-background to-secondary/40 px-4 py-12">
      <div className="mx-auto flex flex-col items-center">
        <header className="mb-8 max-w-xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Order Submission
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A small demo of POST /orders — validation, pricing, and threshold
            rejection in one form.
          </p>
        </header>
        <OrderForm />
      </div>
    </main>
  );
}
