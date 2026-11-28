import { Download, Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { Input } from "~/components/ui/Input";
import { Select } from "~/components/ui/Select";

import { AllocationsForm } from "~/features/budget/AllocationsForm";
import {
  computeCategoryBreakdown,
  computeDailySpend,
  summarizeBudget,
} from "~/features/budget/budget-helpers";
import { CategoryBreakdownChart } from "~/features/budget/CategoryBreakdownChart";
import { DailySpendChart } from "~/features/budget/DailySpendChart";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUSES,
  EXPENSE_STATUS_LABELS,
} from "~/features/budget/expense-category";
import { allocationsPayloadSchema } from "~/features/budget/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/budget";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} budget — Trailbook`
      : "Budget — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("id, name, budget_amount, budget_currency")
    .eq("id", params.tripId)
    .single();

  if (tripError || !trip) throw new Response("Trip not found.", { status: 404 });

  const url = new URL(request.url);
  const category = url.searchParams.get("category") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const q = url.searchParams.get("q")?.trim() ?? "";

  let expensesQuery = supabase
    .from("expenses")
    .select("*, places(id, name)")
    .eq("trip_id", params.tripId)
    .order("expense_at", { ascending: false });
  if (category) expensesQuery = expensesQuery.eq("category", category);
  if (status) expensesQuery = expensesQuery.eq("status", status);
  if (q) expensesQuery = expensesQuery.ilike("title", `%${q}%`);

  const [{ data: expenses, error: expensesError }, { data: allocations }] =
    await Promise.all([
      expensesQuery,
      supabase
        .from("budget_allocations")
        .select("category, amount")
        .eq("trip_id", params.tripId!),
    ]);

  if (expensesError) {
    throw new Response("Could not load expenses.", { status: 500 });
  }

  // Unfiltered expenses for the summary/charts — filters apply only to
  // the list below, not the totals above it.
  const { data: allExpenses } = await supabase
    .from("expenses")
    .select("amount, currency, category, status, expense_at")
    .eq("trip_id", params.tripId!);

  const allocationsByCategory: Record<string, number> = {};
  for (const a of allocations ?? []) allocationsByCategory[a.category] = Number(a.amount);

  const summary = summarizeBudget(
    trip.budget_amount,
    trip.budget_currency,
    allocations ?? [],
    allExpenses ?? [],
  );
  const categoryBreakdown = computeCategoryBreakdown(
    trip.budget_currency,
    allocations ?? [],
    allExpenses ?? [],
  );
  const dailySpend = computeDailySpend(trip.budget_currency, allExpenses ?? []);

  return {
    trip,
    expenses: expenses ?? [],
    allocationsByCategory,
    summary,
    categoryBreakdown,
    dailySpend,
    filters: { category, status, q },
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "save_allocations") {
    const raw: Record<string, number | null> = {};
    for (const category of EXPENSE_CATEGORIES) {
      const value = formData.get(`category_${category}`);
      if (typeof value !== "string" || value.trim() === "") {
        raw[category] = null;
        continue;
      }
      const n = Number(value);
      if (Number.isNaN(n)) {
        return data(
          { error: `Enter a valid number for ${EXPENSE_CATEGORY_LABELS[category]}.` },
          { headers, status: 400 },
        );
      }
      raw[category] = n;
    }

    const parsed = allocationsPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return data(
        { error: parsed.error.issues[0]?.message ?? "Invalid allocation." },
        { headers, status: 400 },
      );
    }

    const toDelete = Object.entries(parsed.data)
      .filter(([, amount]) => amount === null)
      .map(([category]) => category);
    const toUpsert = Object.entries(parsed.data)
      .filter(([, amount]) => amount !== null)
      .map(([category, amount]) => ({
        trip_id: params.tripId!,
        category,
        amount: amount!,
      }));

    const [deleteResult, upsertResult] = await Promise.all([
      toDelete.length > 0
        ? supabase
            .from("budget_allocations")
            .delete()
            .eq("trip_id", params.tripId!)
            .in("category", toDelete)
        : Promise.resolve({ error: null }),
      toUpsert.length > 0
        ? supabase.from("budget_allocations").upsert(
            toUpsert.map((row) => ({ ...row, user_id: userId! })),
            { onConflict: "trip_id,category" },
          )
        : Promise.resolve({ error: null }),
    ]);

    if (deleteResult.error || upsertResult.error) {
      return data(
        { error: (deleteResult.error ?? upsertResult.error)!.message },
        { headers, status: 400 },
      );
    }
    return data(null, { headers });
  }

  if (intent === "delete_expense") {
    const expenseId = formData.get("expense_id");
    if (typeof expenseId !== "string") {
      return data({ error: "Missing expense." }, { headers, status: 400 });
    }
    const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

export default function Budget({ loaderData, actionData }: Route.ComponentProps) {
  const {
    trip,
    expenses,
    allocationsByCategory,
    summary,
    categoryBreakdown,
    dailySpend,
    filters,
  } = loaderData;

  const currencyLabel = trip.budget_currency ?? "";

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      <PageHeader
        title="Budget & expenses"
        description="Planned vs. actual spending for this trip."
        actions={
          <>
            <a
              href={`/trips/${trip.id}/budget/export.csv`}
              className={buttonClasses("secondary", "sm")}
            >
              <Download aria-hidden="true" className="size-4" />
              Export CSV
            </a>
            <Link
              to={`/trips/${trip.id}/budget/expenses/new`}
              className={buttonClasses()}
            >
              <Plus aria-hidden="true" className="size-4" />
              Add expense
            </Link>
          </>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      {trip.budget_currency == null ? (
        <Card className="mb-6">
          <p className="text-muted-foreground text-sm">
            This trip has no budget currency set yet. Expenses can still be logged in any
            currency, but the summary below only compares amounts that share one currency.{" "}
            <Link to={`/trips/${trip.id}/edit`} className="text-primary hover:underline">
              Set a trip currency
            </Link>
            .
          </p>
        </Card>
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card>
            <p className="text-muted-foreground text-xs">Budget</p>
            <p className="text-foreground text-xl font-semibold">
              {summary.budgetAmount != null
                ? `${currencyLabel} ${summary.budgetAmount.toLocaleString()}`
                : "Not set"}
            </p>
          </Card>
          <Card>
            <p className="text-muted-foreground text-xs">Actual spend</p>
            <p className="text-foreground text-xl font-semibold">
              {currencyLabel} {summary.actualTotal.toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-muted-foreground text-xs">Planned</p>
            <p className="text-foreground text-xl font-semibold">
              {currencyLabel} {summary.plannedTotal.toLocaleString()}
            </p>
          </Card>
          <Card>
            <p className="text-muted-foreground text-xs">Remaining</p>
            <p className="text-foreground text-xl font-semibold">
              {summary.remaining != null
                ? `${currencyLabel} ${summary.remaining.toLocaleString()}`
                : "—"}
            </p>
          </Card>
        </div>
      )}

      {Object.keys(summary.otherCurrencyTotals).length > 0 && (
        <p className="text-muted-foreground mb-6 text-xs">
          Also spent, in other currencies (not included above):{" "}
          {Object.entries(summary.otherCurrencyTotals)
            .map(([currency, amount]) => `${currency} ${amount.toLocaleString()}`)
            .join(" · ")}
        </p>
      )}

      {categoryBreakdown.length > 0 && (
        <Card className="mb-6">
          <h2 className="text-foreground mb-2 font-medium">Category breakdown</h2>
          <CategoryBreakdownChart rows={categoryBreakdown} />
        </Card>
      )}

      {dailySpend.length > 0 && (
        <Card className="mb-6">
          <h2 className="text-foreground mb-2 font-medium">Daily spending</h2>
          <DailySpendChart points={dailySpend} />
        </Card>
      )}

      <Card className="mb-6">
        <h2 className="text-foreground mb-3 font-medium">Category allocations</h2>
        <AllocationsForm
          allocations={allocationsByCategory}
          currency={trip.budget_currency}
        />
      </Card>

      <h2 className="text-foreground mb-3 font-medium">Expenses</h2>
      <Form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          name="q"
          defaultValue={filters.q}
          placeholder="Search expenses"
          aria-label="Search expenses"
          className="max-w-xs"
        />
        <Select
          name="category"
          defaultValue={filters.category}
          aria-label="Filter by category"
          className="max-w-xs"
        >
          <option value="">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {EXPENSE_CATEGORY_LABELS[c]}
            </option>
          ))}
        </Select>
        <Select
          name="status"
          defaultValue={filters.status}
          aria-label="Filter by status"
          className="max-w-xs"
        >
          <option value="">All statuses</option>
          {EXPENSE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {EXPENSE_STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonClasses("secondary", "sm")}>
          Filter
        </button>
      </Form>

      {expenses.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={filters.q ? "No expenses match your search" : "No expenses yet"}
          description="Log your first expense to start tracking actual spend against the budget."
        />
      ) : (
        <div className="space-y-2">
          {expenses.map((expense) => (
            <Card key={expense.id} className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/trips/${trip.id}/budget/expenses/${expense.id}`}
                    className="text-foreground font-medium hover:underline"
                  >
                    {expense.title}
                  </Link>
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
                  {expense.receipt_path && (
                    <Badge>
                      <Receipt aria-hidden="true" className="mr-1 size-3" />
                      Receipt
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                  <span>
                    {expense.currency} {Number(expense.amount).toLocaleString()}
                  </span>
                  <span>{new Date(expense.expense_at).toLocaleDateString()}</span>
                  {expense.merchant && <span>{expense.merchant}</span>}
                  {expense.places?.name && <span>{expense.places.name}</span>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Link
                  to={`/trips/${trip.id}/budget/expenses/${expense.id}/edit`}
                  className={buttonClasses("ghost", "icon")}
                  aria-label={`Edit ${expense.title}`}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Link>
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(`Delete "${expense.title}"?`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="expense_id" value={expense.id} />
                  <input type="hidden" name="intent" value="delete_expense" />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${expense.title}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </Form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
