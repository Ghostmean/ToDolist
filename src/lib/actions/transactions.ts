"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { transactionSchema } from "@/lib/validation";
import { actionError, dbError, type ActionResult } from "./types";

export async function createTransaction(input: unknown): Promise<ActionResult> {
  try {
    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase.from("transactions").insert({
      user_id: userId,
      ...parsed.data,
    });

    if (error) return dbError(error.message, "Не удалось создать операцию");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    revalidatePath("/reports");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateTransaction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("transactions")
      .update(parsed.data)
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось обновить операцию");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    revalidatePath("/reports");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось удалить операцию");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    revalidatePath("/reports");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}
