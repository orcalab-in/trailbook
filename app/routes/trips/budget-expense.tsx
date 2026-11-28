import { Pencil, Trash2 } from "lucide-react";
import { Form, Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";

import { ReceiptUpload } from "~/features/budget/ReceiptUpload";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "~/features/budget/expense-category";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/budget-expense";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData ? `${loaderData.expense.title} — Trailbook` : "Expense — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const { data: expense, error } = await supabase
    .from("expenses")
    .select("*, places(id, name)")
    .eq("id", params.expenseId)
    .single();

  if (error || !expense) throw new Response("Expense not found.", { status: 404 });

  return { expense, userId: userId! };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const { data: expense } = await supabase
    .from("expenses")
    .select("trip_id, receipt_path")
    .eq("id", params.expenseId)
    .single();

  const { error } = await supabase.from("expenses").delete().eq("id", params.expenseId);
  if (error) return data({ error: error.message }, { headers, status: 400 });

  if (expense?.receipt_path) {
    await supabase.storage.from("receipts").remove([expense.receipt_path]);
  }

  return redirect(`/trips/${params.tripId}/budget`, { headers });
}

export default function ExpenseDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { expense, userId } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${expense.trip_id}/budget`} label="Budget & expenses" />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-semibold tracking-tight">
              {expense.title}
            </h1>
            <Badge>
              {EXPENSE_CATEGORY_LABELS[
                expense.category as keyof typeof EXPENSE_CATEGORY_LABELS
              ] ?? expense.category}
            </Badge>
            <Badge>
              {EXPENSE_STATUS_LABELS[
                expense.status as keyof typeof EXPENSE_STATUS_LABELS
              ] ?? expense.status}
            </Badge>
          </div>
          <p className="text-foreground mt-1 text-xl font-semibold">
            {expense.currency} {Number(expense.amount).toLocaleString()}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to={`/trips/${expense.trip_id}/budget/expenses/${expense.id}/edit`}
            className={buttonClasses("secondary")}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Delete "${expense.title}"? This cannot be undone.`)) {
                e.preventDefault();
              }
            }}
          >
            <Button type="submit" variant="danger">
              <Trash2 aria-hidden="true" className="size-4" />
              Delete
            </Button>
          </Form>
        </div>
      </div>

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {expense.notes && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Notes</h2>
              <p className="text-muted-foreground text-sm">{expense.notes}</p>
            </Card>
          )}

          <Card>
            <h2 className="text-foreground mb-2 font-medium">Receipt</h2>
            <ReceiptUpload
              userId={userId}
              expenseId={expense.id}
              receiptPath={expense.receipt_path}
            />
          </Card>

          {(expense.base_amount != null || expense.exchange_rate != null) && (
            <Card className="space-y-1 text-sm">
              <h2 className="text-foreground mb-1 font-medium">Currency conversion</h2>
              {expense.base_amount != null && (
                <p className="text-muted-foreground">
                  Home currency amount:{" "}
                  <span className="text-foreground">
                    {expense.base_currency} {Number(expense.base_amount).toLocaleString()}
                  </span>
                </p>
              )}
              {expense.exchange_rate != null && (
                <p className="text-muted-foreground">
                  Rate: <span className="text-foreground">{expense.exchange_rate}</span>
                  {expense.exchange_rate_date && ` on ${expense.exchange_rate_date}`}
                  {expense.exchange_rate_source && ` (${expense.exchange_rate_source})`}
                </p>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="text-foreground font-medium">Details</h2>
            <p className="text-muted-foreground">
              Date:{" "}
              <span className="text-foreground">
                {new Date(expense.expense_at).toLocaleString()}
              </span>
            </p>
            {expense.merchant && (
              <p className="text-muted-foreground">
                Merchant: <span className="text-foreground">{expense.merchant}</span>
              </p>
            )}
            {expense.payment_method && (
              <p className="text-muted-foreground">
                Payment:{" "}
                <span className="text-foreground">
                  {PAYMENT_METHOD_LABELS[
                    expense.payment_method as keyof typeof PAYMENT_METHOD_LABELS
                  ] ?? expense.payment_method}
                </span>
              </p>
            )}
            {expense.places?.name && (
              <p className="text-muted-foreground">
                Place: <span className="text-foreground">{expense.places.name}</span>
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
