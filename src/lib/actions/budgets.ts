"use server";

import { addMonths, format, parseISO } from "date-fns";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { budgetSchema } from "@/lib/validation";
import { actionError, dbError, type ActionResult } from "./types";

export async function saveBudget(input: unknown): Promise<ActionResult> {
  try {
    const parsed = budgetSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();
    const { category_id, month, limit_amount } = parsed.data;

    let existingQuery = supabase
      .from("budgets")
      .select("id")
      .eq("user_id", userId)
      .eq("month", month);

    existingQuery = category_id
      ? existingQuery.eq("category_id", category_id)
      : existingQuery.is("category_id", null);

    const { data: existing } = await existingQuery.maybeSingle();

    const { error } = existing
      ? await supabase
          .from("budgets")
          .update({ limit_amount })
          .eq("id", existing.id)
          .eq("user_id", userId)
      : await supabase.from("budgets").insert({
          user_id: userId,
          category_id,
          month,
          limit_amount,
        });

    if (error) return dbError(error.message, "Не удалось сохранить бюджет");
    revalidatePath("/budgets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось удалить бюджет");
    revalidatePath("/budgets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function copyPreviousMonthBudgets(
  month: string,
): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const previousMonth = format(
      addMonths(parseISO(month), -1),
      "yyyy-MM-01",
    );

    const { data: previous, error: prevError } = await supabase
      .from("budgets")
      .select("category_id, limit_amount")
      .eq("user_id", userId)
      .eq("month", previousMonth);

    if (prevError) return dbError(prevError.message, "Не удалось загрузить бюджеты");
    if (!previous?.length) {
      return { error: "В прошлом месяце не было бюджетов" };
    }

    const { data: current, error: curError } = await supabase
      .from("budgets")
      .select("category_id")
      .eq("user_id", userId)
      .eq("month", month);

    if (curError) return dbError(curError.message, "Не удалось загрузить бюджеты");

    const existingKeys = new Set(
      (current ?? []).map((row) => row.category_id ?? "__overall__"),
    );
    const toInsert = previous.filter(
      (row) => !existingKeys.has(row.category_id ?? "__overall__"),
    );

    if (!toInsert.length) {
      return { error: "Все бюджеты прошлого месяца уже перенесены" };
    }

    const { error } = await supabase.from("budgets").insert(
      toInsert.map((row) => ({
        user_id: userId,
        category_id: row.category_id,
        month,
        limit_amount: row.limit_amount,
      })),
    );

    if (error) return dbError(error.message, "Не удалось перенести бюджеты");
    revalidatePath("/budgets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}
