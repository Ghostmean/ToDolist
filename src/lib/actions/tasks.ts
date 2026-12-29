"use server";

import { addDays, addMonths, addWeeks, format } from "date-fns";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { subtaskSchema, taskSchema } from "@/lib/validation";
import type { Recurrence } from "@/lib/domain";
import { actionError, dbError, type ActionResult } from "./types";

function nextDueDate(dueDate: string | null, recurrence: Recurrence): string {
  const base = dueDate ? new Date(`${dueDate}T00:00:00`) : new Date();
  const next =
    recurrence === "daily"
      ? addDays(base, 1)
      : recurrence === "weekly"
        ? addWeeks(base, 1)
        : addMonths(base, 1);
  return format(next, "yyyy-MM-dd");
}

function revalidateTasks() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createTask(input: unknown): Promise<ActionResult> {
  try {
    const parsed = taskSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { type: ___, ...rest } = parsed.data;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const unused = ___;
    const { error } = await supabase.from("tasks").insert({
      user_id: userId,
      ...rest,
      status: "todo",
    });

    if (error) return dbError(error.message, "Не удалось создать задачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateTask(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const parsed = taskSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { type: _, ...rest } = parsed.data;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const unused = _;
    const { error } = await supabase
      .from("tasks")
      .update(rest)
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось обновить задачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function setTaskStatus(
  id: string,
  status: "todo" | "in_progress" | "done",
): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { data: task, error: fetchError } = await supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) return dbError(fetchError.message, "Не удалось загрузить задачу");
    if (!task) return { error: "Задача не найдена" };

    const { error } = await supabase
      .from("tasks")
      .update({
        status,
        completed_at: status === "done" ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось изменить статус");

    if (
      status === "done" &&
      task.status !== "done" &&
      task.recurrence !== "none"
    ) {
      await supabase.from("tasks").insert({
        user_id: userId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        recurrence: task.recurrence,
        due_date: nextDueDate(task.due_date, task.recurrence as Recurrence),
        status: "todo",
      });
    }

    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteTask(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось удалить задачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function createSubtask(
  taskId: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const parsed = subtaskSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase.from("subtasks").insert({
      user_id: userId,
      task_id: taskId,
      title: parsed.data.title,
    });

    if (error) return dbError(error.message, "Не удалось добавить подзадачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function setSubtaskDone(
  id: string,
  isDone: boolean,
): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("subtasks")
      .update({ is_done: isDone })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось обновить подзадачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteSubtask(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("subtasks")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось удалить подзадачу");
    revalidateTasks();
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}
