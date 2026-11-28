import { Receipt } from "lucide-react";
import { Link } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/expenses";

export const meta: Route.MetaFunction = () => [{ title: "Expenses — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trips } = await supabase
    .from("trips")
    .select(
      "id, name, budget_amount, budget_currency, expenses(amount, currency, status)",
    )
    .is("archived_at", null)
    .order("name");

  const rows = (trips ?? []).map((trip) => {
    const totalsByCurrency: Record<string, number> = {};
    for (const expense of trip.expenses) {
      if (expense.status === "actual" || expense.status === "reimbursable") {
        totalsByCurrency[expense.currency] =
          (totalsByCurrency[expense.currency] ?? 0) + Number(expense.amount);
      }
    }
    return {
      id: trip.id,
      name: trip.name,
      budgetAmount: trip.budget_amount,
      budgetCurrency: trip.budget_currency,
      totalsByCurrency,
    };
  });

  return { rows };
}

export default function Expenses({ loaderData }: Route.ComponentProps) {
  const { rows } = loaderData;
  const hasAnySpend = rows.some((r) => Object.keys(r.totalsByCurrency).length > 0);

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Expenses"
        description="Actual spending by trip. Amounts aren't converted between currencies — see each trip's budget page for the full breakdown."
      />
      {!hasAnySpend ? (
        <EmptyState
          icon={Receipt}
          title="No expenses yet"
          description="Log an expense from a trip's budget page to see it here."
        />
      ) : (
        <div className="space-y-2">
          {rows
            .filter((row) => Object.keys(row.totalsByCurrency).length > 0)
            .map((row) => (
              <Card
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <Link
                  to={`/trips/${row.id}/budget`}
                  className="text-foreground font-medium hover:underline"
                >
                  {row.name}
                </Link>
                <p className="text-muted-foreground text-sm">
                  {Object.entries(row.totalsByCurrency)
                    .map(([currency, amount]) => `${currency} ${amount.toLocaleString()}`)
                    .join(" · ")}
                  {row.budgetAmount != null &&
                    row.budgetCurrency &&
                    ` of ${row.budgetCurrency} ${Number(row.budgetAmount).toLocaleString()}`}
                </p>
              </Card>
            ))}
        </div>
      )}
    </div>
  );
}
