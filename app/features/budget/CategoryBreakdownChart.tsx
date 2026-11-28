import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EXPENSE_CATEGORY_LABELS } from "./expense-category";
import type { CategoryBreakdownRow } from "./budget-helpers";

export function CategoryBreakdownChart({ rows }: { rows: CategoryBreakdownRow[] }) {
  const data = rows.map((row) => ({
    category: EXPENSE_CATEGORY_LABELS[row.category],
    Allocated: row.allocated,
    Actual: row.actual,
  }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }} barGap={2}>
        <CartesianGrid
          horizontal={false}
          stroke="var(--color-border)"
          strokeDasharray="0"
        />
        <XAxis
          type="number"
          stroke="var(--color-muted-foreground)"
          tick={{ fontSize: 12 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="category"
          stroke="var(--color-muted-foreground)"
          tick={{ fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={96}
        />
        <Tooltip
          contentStyle={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-sm)",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          dataKey="Allocated"
          fill="var(--chart-allocated)"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
        />
        <Bar
          dataKey="Actual"
          fill="var(--chart-actual)"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
