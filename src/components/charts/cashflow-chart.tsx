"use client";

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
import { formatMoney } from "@/lib/format";

export type CashflowPoint = {
  label: string;
  income: number;
  expense: number;
};

export function CashflowChart({
  data,
  height = 280,
}: {
  data: CashflowPoint[];
  height?: number;
}) {
  if (!data.length) return null;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={12}
          width={64}
          tickFormatter={(value: number) =>
            value >= 1000 ? `${Math.round(value / 1000)}к` : String(value)
          }
        />
        <Tooltip
          formatter={(value, name) => [
            formatMoney(Number(value)),
            name === "income" ? "Доходы" : "Расходы",
          ]}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid var(--border)",
            background: "var(--popover)",
            color: "var(--popover-foreground)",
            fontSize: 13,
          }}
        />
        <Legend
          formatter={(value) => (value === "income" ? "Доходы" : "Расходы")}
          wrapperStyle={{ fontSize: 12 }}
        />
        <Bar dataKey="income" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
