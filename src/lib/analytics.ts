import { addMonths, format, getDaysInMonth, parseISO } from "date-fns";
import { formatMonth, toNumeric } from "./format";
import type {
  Account,
  Budget,
  Category,
  Transaction,
} from "./domain";

export function computeAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const account of accounts) {
    balances[account.id] = toNumeric(account.initial_balance);
  }
  for (const tx of transactions) {
    if (!(tx.account_id in balances)) continue;
    const amount = toNumeric(tx.amount);
    balances[tx.account_id] += tx.type === "income" ? amount : -amount;
  }
  return balances;
}

export function inMonth(date: string, month: string): boolean {
  return date.slice(0, 7) === month.slice(0, 7);
}

export function computeMonthlyTotals(transactions: Transaction[], month: string) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (!inMonth(tx.occurred_on, month)) continue;
    const amount = toNumeric(tx.amount);
    if (tx.type === "income") income += amount;
    else expense += amount;
  }
  return { income, expense, net: income - expense };
}

export type BudgetProgress = {
  budget: Budget;
  category: Category | null;
  spent: number;
  percent: number;
};

export function computeBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  month: string,
): BudgetProgress[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  return budgets
    .filter((b) => inMonth(b.month, month))
    .map((budget) => {
      const spent = transactions
        .filter(
          (tx) =>
            tx.type === "expense" &&
            inMonth(tx.occurred_on, month) &&
            (budget.category_id
              ? tx.category_id === budget.category_id
              : true),
        )
        .reduce((sum, tx) => sum + toNumeric(tx.amount), 0);
      const limit = toNumeric(budget.limit_amount);
      return {
        budget,
        category: budget.category_id
          ? (categoryMap.get(budget.category_id) ?? null)
          : null,
        spent,
        percent: limit > 0 ? Math.round((spent / limit) * 100) : 0,
      };
    })
    .sort((a, b) => {
      if (a.category === null) return -1;
      if (b.category === null) return 1;
      return b.percent - a.percent;
    });
}

export type CategoryExpense = {
  id: string;
  name: string;
  color: string;
  amount: number;
  percent: number;
};

export function computeCategoryExpenses(
  transactions: Transaction[],
  categories: Category[],
  month: string,
): CategoryExpense[] {
  const map = new Map<string, number>();
  let total = 0;
  for (const tx of transactions) {
    if (tx.type !== "expense" || !inMonth(tx.occurred_on, month)) continue;
    const amount = toNumeric(tx.amount);
    map.set(tx.category_id, (map.get(tx.category_id) ?? 0) + amount);
    total += amount;
  }
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  return Array.from(map.entries())
    .map(([id, amount]) => {
      const category = categoryMap.get(id);
      return {
        id,
        name: category?.name ?? "Без категории",
        color: category?.color ?? "#64748b",
        amount,
        percent: total > 0 ? Math.round((amount / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function computeMonthlySeries(
  transactions: Transaction[],
  month: string,
  count = 6,
) {
  const start = parseISO(month);
  return Array.from({ length: count }, (_, index) => {
    const date = addMonths(start, index - count + 1);
    const key = format(date, "yyyy-MM-01");
    const { income, expense } = computeMonthlyTotals(transactions, key);
    return {
      month: key,
      label: formatMonth(key, "LLL"),
      income,
      expense,
      net: income - expense,
    };
  });
}

export function computeDailySeries(transactions: Transaction[], month: string) {
  const daysInMonth = getDaysInMonth(parseISO(month));
  const points = Array.from({ length: daysInMonth }, (_, index) => ({
    day: index + 1,
    label: String(index + 1),
    income: 0,
    expense: 0,
  }));

  for (const tx of transactions) {
    if (!inMonth(tx.occurred_on, month)) continue;
    const day = Number(tx.occurred_on.slice(8, 10));
    const point = points[day - 1];
    if (!point) continue;
    const amount = toNumeric(tx.amount);
    if (tx.type === "income") point.income += amount;
    else point.expense += amount;
  }

  return points;
}
