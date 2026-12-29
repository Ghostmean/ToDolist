import type { Database } from "./supabase/database.types";

export type TransactionType = "income" | "expense";
export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskType = "debt" | "income" | "task" | "meeting";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";

export type Account = Database["public"]["Tables"]["accounts"]["Row"];
export type Category = Omit<
  Database["public"]["Tables"]["categories"]["Row"],
  "type"
> & { type: TransactionType };
export type Transaction = Omit<
  Database["public"]["Tables"]["transactions"]["Row"],
  "type"
> & { type: TransactionType };
export type Budget = Database["public"]["Tables"]["budgets"]["Row"];
export type Task = Omit<
  Database["public"]["Tables"]["tasks"]["Row"],
  "status" | "priority" | "recurrence" | "type"
> & {
  status: TaskStatus;
  priority: TaskPriority;
  recurrence: Recurrence;
  type: TaskType;
};
export type Subtask = Database["public"]["Tables"]["subtasks"]["Row"];
