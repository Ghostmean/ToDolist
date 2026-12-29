"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  computeCategoryExpenses,
  computeDailySeries,
  computeMonthlySeries,
  computeMonthlyTotals,
} from "@/lib/analytics";
import { currentMonth, formatMoney, formatMonth, toNumeric } from "@/lib/format";
import type { Category, Transaction } from "@/lib/domain";
import { CategoryPieChart } from "@/components/charts/category-pie-chart";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function ReportsView({
  categories,
  transactions,
}: {
  categories: Category[];
  transactions: Transaction[];
}) {
  const [month, setMonth] = useState(currentMonth());

  const totals = useMemo(
    () => computeMonthlyTotals(transactions, month),
    [transactions, month],
  );
  const series = useMemo(
    () => computeMonthlySeries(transactions, month, 6),
    [transactions, month],
  );
  const byCategory = useMemo(
    () => computeCategoryExpenses(transactions, categories, month),
    [transactions, categories, month],
  );
  const daily = useMemo(
    () => computeDailySeries(transactions, month),
    [transactions, month],
  );

  function exportCsv() {
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const rows = transactions
      .filter((tx) => tx.occurred_on.startsWith(month.slice(0, 7)))
      .map((tx) => [
        tx.occurred_on,
        tx.type === "income" ? "Доход" : "Расход",
        categoryMap.get(tx.category_id) ?? "",
        String(toNumeric(tx.amount)),
        `"${tx.note.replaceAll('"', '""')}"`,
      ]);
    const csv = [
      ["Дата", "Тип", "Категория", "Сумма", "Примечание"].join(";"),
      ...rows.map((row) => row.join(";")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `operations-${month.slice(0, 7)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={month.slice(0, 7)}
            onChange={(e) =>
              setMonth(e.target.value ? `${e.target.value}-01` : currentMonth())
            }
            className="w-44"
            aria-label="Месяц отчёта"
          />
          <span className="text-sm text-muted-foreground">
            {formatMonth(month)}
          </span>
        </div>
        <Button variant="outline" onClick={exportCsv}>
          <Download className="size-4" />
          Экспорт CSV
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Доходы</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{formatMoney(totals.income)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Расходы</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              −{formatMoney(totals.expense)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Финансовый результат</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {totals.net >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(totals.net))}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Динамика за 6 месяцев</CardTitle>
          <CardDescription>Сравнение доходов и расходов</CardDescription>
        </CardHeader>
        <CardContent>
          <CashflowChart data={series} height={280} />
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Расходы по категориям</CardTitle>
            <CardDescription>
              Структура расходов за {formatMonth(month, "LLLL")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Нет расходов за этот месяц.
              </p>
            ) : (
              <CategoryPieChart data={byCategory} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Операции по дням</CardTitle>
            <CardDescription>Накопленные расходы и доходы по дням месяца</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={daily}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  className="stroke-border"
                />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} interval={4} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  width={60}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `${Math.round(value / 1000)}к` : String(value)
                  }
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMoney(Number(value)),
                    name === "income" ? "Доходы" : "Расходы",
                  ]}
                  labelFormatter={(label) => `${label}-е число`}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid var(--border)",
                    background: "var(--popover)",
                    color: "var(--popover-foreground)",
                    fontSize: 13,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="var(--chart-1)"
                  fill="var(--chart-1)"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="var(--chart-4)"
                  fill="var(--chart-4)"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
