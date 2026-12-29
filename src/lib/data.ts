import { requireUser } from "./auth";
import { createClient } from "./supabase/server";
import type {
  Account,
  Budget,
  Category,
  Subtask,
  Task,
  Transaction,
} from "./domain";


export type FinanceData = {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
};

export type TasksData = {
  tasks: Task[];
  subtasks: Subtask[];
};

async function unwrap<T>(
  query: PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getFinanceData(userId?: string): Promise<FinanceData> {
  const uid = userId ?? (await requireUser());
  const supabase = await createClient();

  const [accounts, categories, transactions, budgets] = await Promise.all([
    unwrap(
      supabase
        .from("accounts")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: true }),
    ),
    unwrap(
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", uid)
        .order("type", { ascending: true })
        .order("name", { ascending: true }),
    ),
    unwrap(
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", uid)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
    ),
    unwrap(
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: true }),
    ),
  ]);

  return {
    accounts,
    categories: categories as Category[],
    transactions: transactions as Transaction[],
    budgets,
  };
}

export async function getTasksData(userId?: string): Promise<TasksData> {
  const uid = userId ?? (await requireUser());
  const supabase = await createClient();

  const [tasks, subtasks] = await Promise.all([
    unwrap(
      supabase
        .from("tasks")
        .select("*")
        .eq("user_id", uid)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ),
    unwrap(
      supabase
        .from("subtasks")
        .select("*")
        .eq("user_id", uid)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ),
  ]);

  return { tasks: tasks as Task[], subtasks };
}
