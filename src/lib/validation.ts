import { z } from "zod";

const uuid = z.string().uuid();
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Некорректная дата");
const monthString = z
  .string()
  .regex(/^\d{4}-\d{2}-01$/, "Некорректный месяц");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Некорректный цвет");

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Укажите название").max(60),
  initial_balance: z.coerce.number().finite().default(0),
  color: hexColor.default("#22c55e"),
  is_default: z.boolean().default(false),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Укажите название").max(60),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().max(40).default("circle"),
  color: hexColor.default("#64748b"),
});

export const transactionSchema = z.object({
  account_id: uuid,
  category_id: uuid,
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive("Сумма должна быть больше нуля"),
  occurred_on: dateString,
  note: z.string().trim().max(500).default(""),
});

export const budgetSchema = z.object({
  category_id: uuid.nullable(),
  month: monthString,
  limit_amount: z.coerce.number().positive("Лимит должен быть больше нуля"),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Укажите название").max(200),
  description: z.string().trim().max(2000).default(""),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  due_date: dateString.nullable(),
  recurrence: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
  type: z.enum(["debt", "income", "task", "meeting"]).optional().default("task"),
});

export const subtaskSchema = z.object({
  title: z.string().trim().min(1, "Укажите название").max(200),
});
