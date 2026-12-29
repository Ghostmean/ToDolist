"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { accountSchema } from "@/lib/validation";
import { actionError, dbError, type ActionResult } from "./types";

export async function createAccount(input: unknown): Promise<ActionResult> {
  try {
    const parsed = accountSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    const { count } = await supabase
      .from("accounts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    const isDefault = parsed.data.is_default || (count ?? 0) === 0;
    if (isDefault) {
      await supabase
        .from("accounts")
        .update({ is_default: false })
        .eq("user_id", userId)
        .eq("is_default", true);
    }

    const { error } = await supabase.from("accounts").insert({
      user_id: userId,
      name: parsed.data.name,
      initial_balance: parsed.data.initial_balance,
      color: parsed.data.color,
      is_default: isDefault,
    });

    if (error) return dbError(error.message, "Не удалось создать счёт");
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function updateAccount(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const parsed = accountSchema.safeParse(input);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Проверьте данные" };
    }

    const userId = await requireUser();
    const supabase = await createClient();

    if (parsed.data.is_default) {
      await supabase
        .from("accounts")
        .update({ is_default: false })
        .eq("user_id", userId)
        .eq("is_default", true);
    }

    const { error } = await supabase
      .from("accounts")
      .update({
        name: parsed.data.name,
        initial_balance: parsed.data.initial_balance,
        color: parsed.data.color,
        is_default: parsed.data.is_default,
      })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось обновить счёт");
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function setDefaultAccount(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    await supabase
      .from("accounts")
      .update({ is_default: false })
      .eq("user_id", userId)
      .eq("is_default", true);

    const { error } = await supabase
      .from("accounts")
      .update({ is_default: true })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) return dbError(error.message, "Не удалось выбрать счёт по умолчанию");
    revalidatePath("/settings");
    revalidatePath("/finances");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();

    const { count } = await supabase
      .from("accounts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    if ((count ?? 0) <= 1) {
      return { error: "Нельзя удалить единственный счёт" };
    }

    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      return {
        error: "Сначала удалите или перенесите операции этого счёта",
      };
    }

    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/finances");
    return { ok: true };
  } catch (error) {
    return actionError(error);
  }
}
