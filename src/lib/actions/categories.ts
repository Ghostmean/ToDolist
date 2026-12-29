"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/validation";
import { actionError, dbError, type ActionResult } from "./types";

export async function createCategory(input: unknown): Promise<ActionResult> {
  try {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase.from("categories").insert({
      user_id: userId,
      ...parsed.data,
    });

    if (error) {
      return dbError(
        error.code === "23505"
          ? "Категория с таким названием уже существует"
          : error.message,
        "Не удалось создать категорию",
      );
    }

    revalidatePath("/settings");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateCategory(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("categories")
      .update(parsed.data)
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      return dbError(
        error.code === "23505"
          ? "Категория с таким названием уже существует"
          : error.message,
        "Не удалось обновить категорию",
      );
    }

    revalidatePath("/settings");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      return {
        error: "Сначала удалите или перенесите операции и бюджеты этой категории",
      };
    }

    revalidatePath("/settings");
    revalidatePath("/finances");
    revalidatePath("/budgets");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}
