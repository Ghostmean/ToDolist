import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ListTodo,
  Target,
  Wallet,
} from "lucide-react";
import { getFinanceData, getTasksData } from "@/lib/data";
import {
  computeAccountBalances,
  computeBudgetProgress,
  computeMonthlySeries,
  computeMonthlyTotals,
} from "@/lib/analytics";
import { currentMonth, formatDate, formatMoney, toNumeric } from "@/lib/format";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: rawMonth } = await searchParams;
  const month =
    rawMonth && /^\d{4}-\d{2}$/.test(rawMonth)
      ? `${rawMonth}-01`
      : currentMonth();

  const [{ accounts, categories, transactions, budgets }, { tasks }] =
    await Promise.all([getFinanceData(), getTasksData()]);

  const balances = computeAccountBalances(accounts, transactions);
  const totalBalance = Object.values(balances).reduce((a, b) => a + b, 0);
  const { income, expense, net } = computeMonthlyTotals(transactions, month);
  const series = computeMonthlySeries(transactions, month);
  const budgetProgress = computeBudgetProgress(
    budgets,
    transactions,
    categories,
    month,
  );
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const activeTasks = tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    })
    .slice(0, 5);

  const today = new Date().toISOString().slice(0, 10);

  const getAccountColorClass = (name: string) => {
    const lower = name.toLowerCase();
    if (/alfa|alpha/.test(lower)) return "rose-600";
    if (/tbank|тбанк|tinkoff/.test(lower)) return "amber-600";
    if (/sber/.test(lower)) return "emerald-600";
    if (/vtb/.test(lower)) return "sky-600";
    return "gray-600";
  };

  return (
    <>
      <PageHeader
        title="Обзор"
        description="Ключевые показатели финансов и ближайшие дела"
        actions={
          <Link
            href="/finances"
            className="text-sm font-medium text-primary hover:underline"
          >
            Все операции →
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="col-span-1 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription>Счета</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {accounts.map((account) => {
                const colorClass = getAccountColorClass(account.name);
                return (
                  <div
                    key={account.id}
                    className={`flex items-center gap-2 rounded-lg p-2 ${colorClass}-opacity-20 ${colorClass}-bg`}
                  >
                    <span
                      className="size-4.5 rounded-full"
                      style={{ backgroundColor: account.color }}
                    />
                    <span>{account.name}</span>
                    {account.is_default && (
                      <Target className="size-3 text-muted-foreground" />
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Общий баланс</CardDescription>
            <Wallet className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(totalBalance)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Счетов: {accounts.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Доходы за месяц</CardDescription>
            <ArrowDownLeft className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{formatMoney(income)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Расходы за месяц</CardDescription>
            <ArrowUpRight className="size-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
              −{formatMoney(expense)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Остаток за месяц</CardDescription>
            <ListTodo className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-semibold tabular-nums ${
                net >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {net >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(net))}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Активных задач: {tasks.filter((t) => t.status !== "done").length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Денежный поток</CardTitle>
              <CardDescription>Доходы и расходы по месяцам</CardDescription>
            </CardHeader>
            <CardContent>
              <CashflowChart data={series} height={240} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Последние операции</CardTitle>
              <Link
                href="/finances"
                className="text-xs font-medium text-primary hover:underline"
              >
                Все
              </Link>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="Операций пока нет"
                  description="Добавьте первую операцию в разделе «Операции»"
                />
              ) : (
                <div className="divide-y">
                  {transactions.slice(0, 6).map((tx) => {
                    const category = categoryMap.get(tx.category_id);
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: category?.color ?? "#64748b",
                            }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {tx.note || category?.name || "Операция"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {category?.name ?? "—"} · {formatDate(tx.occurred_on)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-medium tabular-nums ${
                            tx.type === "income"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : ""
                          }`}
                        >
                          {tx.type === "income" ? "+" : "−"}
                          {formatMoney(toNumeric(tx.amount))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Бюджеты</CardTitle>
              <Link
                href="/budgets"
                className="text-xs font-medium text-primary hover:underline"
              >
                Настроить
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {budgetProgress.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Бюджеты на этот месяц не заданы.
                </p>
              ) : (
                budgetProgress.slice(0, 5).map((item) => (
                  <div key={item.budget.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate">
                        {item.category?.name ?? "Общий бюджет"}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatMoney(item.spent)} /{" "}
                        {formatMoney(toNumeric(item.budget.limit_amount))}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(item.percent, 100)}
                      className={
                        item.percent > 100 ? "[&>div]:bg-rose-500" : undefined
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Ближайшие задачи</CardTitle>
              <Link
                href="/tasks"
                className="text-xs font-medium text-primary hover:underline"
              >
                Все
              </Link>
            </CardHeader>
            <CardContent>
              {activeTasks.length === 0 ? (
                <EmptyState icon={ListTodo} title="Все задачи выполнены" />
              ) : (
                <div className="space-y-3">
                  {activeTasks.map((task) => {
                    const overdue =
                      task.due_date !== null && task.due_date < today;
                    return (
                      <div
                        key={task.id}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {task.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {task.due_date
                              ? formatDate(task.due_date, "d MMM")
                              : "Без срока"}
                          </p>
                        </div>
                        {overdue ? (
                          <Badge variant="destructive">Просрочено</Badge>
                        ) : task.priority === "high" ? (
                          <Badge variant="secondary">Важно</Badge>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Счета</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: account.color }}
                    />
                    <span>{account.name}</span>
                    {account.is_default && (
                      <Target className="size-3 text-muted-foreground" />
                    )}
                  </div>
                  <span className="font-medium tabular-nums">
                    {formatMoney(balances[account.id] ?? 0)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
