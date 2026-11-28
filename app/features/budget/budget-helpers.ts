import type { Tables } from "~/lib/supabase/database.types";

import { EXPENSE_CATEGORIES, type ExpenseCategory } from "./expense-category";

type Allocation = Pick<Tables<"budget_allocations">, "category" | "amount">;
type Expense = Pick<
  Tables<"expenses">,
  "amount" | "currency" | "category" | "status" | "expense_at"
>;

/** `void` expenses never count toward anything — they were corrected
 * away, not actually planned or spent. */
function isLive(expense: Expense): boolean {
  return expense.status !== "void";
}

/** Combines an expense form's separate `date`/`time` fields into the
 * literal UTC wall-clock instant `expenses.expense_at` stores — see
 * `app/features/budget/schema.ts`'s note on why there's no timezone
 * column. Shared by the route action (online) and the offline mutation
 * queue's enqueue step, so the two paths can never compute this
 * differently. */
export function toExpenseAt(date: string, time: string): string {
  return new Date(`${date}T${time || "12:00"}:00Z`).toISOString();
}

export interface BudgetSummary {
  budgetAmount: number | null;
  budgetCurrency: string | null;
  allocatedTotal: number;
  /** `actual` + `reimbursable` — both are real money already spent. */
  actualTotal: number;
  plannedTotal: number;
  remaining: number | null;
  /** Live expenses in a currency other than the trip's budget currency —
   * kept separate rather than forced into one number, since converting
   * them would need an exchange rate the app doesn't fetch (spec 7.11:
   * "Currency conversion API is optional. The app must work without
   * one."). Keyed by currency, actual+reimbursable+planned combined. */
  otherCurrencyTotals: Record<string, number>;
}

export function summarizeBudget(
  budgetAmount: number | null,
  budgetCurrency: string | null,
  allocations: Allocation[],
  expenses: Expense[],
): BudgetSummary {
  const allocatedTotal = allocations.reduce((sum, a) => sum + Number(a.amount), 0);

  let actualTotal = 0;
  let plannedTotal = 0;
  const otherCurrencyTotals: Record<string, number> = {};

  for (const expense of expenses) {
    if (!isLive(expense)) continue;
    const amount = Number(expense.amount);

    if (budgetCurrency && expense.currency !== budgetCurrency) {
      otherCurrencyTotals[expense.currency] =
        (otherCurrencyTotals[expense.currency] ?? 0) + amount;
      continue;
    }

    if (expense.status === "planned") {
      plannedTotal += amount;
    } else {
      actualTotal += amount;
    }
  }

  return {
    budgetAmount,
    budgetCurrency,
    allocatedTotal,
    actualTotal,
    plannedTotal,
    remaining: budgetAmount != null ? budgetAmount - actualTotal - plannedTotal : null,
    otherCurrencyTotals,
  };
}

export interface CategoryBreakdownRow {
  category: ExpenseCategory;
  allocated: number;
  actual: number;
}

/** Only amounts already in the trip's budget currency are comparable on
 * one chart — see `summarizeBudget`'s `otherCurrencyTotals` note. Rows
 * with neither an allocation nor spend are omitted. */
export function computeCategoryBreakdown(
  budgetCurrency: string | null,
  allocations: Allocation[],
  expenses: Expense[],
): CategoryBreakdownRow[] {
  const allocatedByCategory = new Map<string, number>();
  for (const a of allocations) {
    allocatedByCategory.set(a.category, Number(a.amount));
  }

  const actualByCategory = new Map<string, number>();
  for (const expense of expenses) {
    if (!isLive(expense)) continue;
    if (budgetCurrency && expense.currency !== budgetCurrency) continue;
    actualByCategory.set(
      expense.category,
      (actualByCategory.get(expense.category) ?? 0) + Number(expense.amount),
    );
  }

  return EXPENSE_CATEGORIES.map((category) => ({
    category,
    allocated: allocatedByCategory.get(category) ?? 0,
    actual: actualByCategory.get(category) ?? 0,
  })).filter((row) => row.allocated > 0 || row.actual > 0);
}

export interface DailySpendPoint {
  date: string;
  amount: number;
}

/** One point per calendar day (UTC) that has at least one live expense in
 * the trip's budget currency, sorted chronologically — feeds the daily
 * spending chart. */
export function computeDailySpend(
  budgetCurrency: string | null,
  expenses: Expense[],
): DailySpendPoint[] {
  const byDay = new Map<string, number>();
  for (const expense of expenses) {
    if (!isLive(expense)) continue;
    if (budgetCurrency && expense.currency !== budgetCurrency) continue;
    const day = expense.expense_at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + Number(expense.amount));
  }
  return [...byDay.entries()]
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
