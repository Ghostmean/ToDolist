"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Pencil, Plus, Target, Trash2 } from "lucide-react";
import {
  copyPreviousMonthBudgets,
  deleteBudget,
  saveBudget,
} from "@/lib/actions/budgets";
import { computeBudgetProgress } from "@/lib/analytics";
import { currentMonth, formatMoney, formatMonth, toNumeric } from "@/lib/format";
import type {
  Budget,
  Category,
  Transaction,
} from "@/lib/domain";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const OVERALL = "__overall__";

export function BudgetsView({
  budgets,
  categories,
  transactions,
}: {
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
}) {
  const [month, setMonth] = useState(currentMonth());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string>(OVERALL);
  const [limit, setLimit] = useState("");
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories],
  );

  const progress = useMemo(
    () => computeBudgetProgress(budgets, transactions, categories, month),
    [budgets, transactions, categories, month],
  );

  const overall = progress.find((item) => item.category === null);
  const byCategory = new Map(
    progress
      .filter((item) => item.category !== null)
      .map((item) => [item.category!.id, item]),
  );

  const totalLimit = progress.reduce(
    (sum, item) => sum + toNumeric(item.budget.limit_amount),
    0,
  );
  const totalSpent = progress.reduce((sum, item) => sum + item.spent, 0);

  function openDialog(categoryId: string | null) {
    const existing = progress.find(
      (item) => (item.category?.id ?? null) === categoryId,
    );
    setEditingCategory(categoryId ?? OVERALL);
    setLimit(existing ? String(toNumeric(existing.budget.limit_amount)) : "");
    setError(null);
    setDialogOpen(true);
  }

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await saveBudget({
        category_id: editingCategory === OVERALL ? null : editingCategory,
        month,
        limit_amount: Number(limit),
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Бюджет сохранён");
      setDialogOpen(false);
    });
  }

  function handleCopy() {
    startTransition(async () => {
      const result = await copyPreviousMonthBudgets(month);
      if ("error" in result) toast.error(result.error);
      else toast.success("Бюджеты перенесены из прошлого месяца");
    });
  }

  function handleDelete() {
    if (!deleting) return;
    const id = deleting.id;
    startTransition(async () => {
      const result = await deleteBudget(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Бюджет удалён");
        setDeleting(null);
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Input
            type="month"
            value={month.slice(0, 7)}
            onChange={(e) =>
              setMonth(e.target.value ? `${e.target.value}-01` : currentMonth())
            }
            className="w-44"
            aria-label="Месяц"
          />
          <span className="text-sm text-muted-foreground">
            {formatMonth(month)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleCopy} disabled={isPending}>
            <Copy className="size-4" />
            Из прошлого месяца
          </Button>
          <Button onClick={() => openDialog(null)}>
            <Plus className="size-4" />
            Общий бюджет
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="size-4 text-primary" />
              <span className="font-medium">Сводка по бюджетам</span>
            </div>
            <span className="text-sm tabular-nums text-muted-foreground">
              {formatMoney(totalSpent)} / {formatMoney(totalLimit)}
            </span>
          </div>
          <Progress
            value={
              totalLimit > 0
                ? Math.min(Math.round((totalSpent / totalLimit) * 100), 100)
                : 0
            }
          />
          <p className="text-xs text-muted-foreground">
            Сумма лимитов по всем бюджетам на {formatMonth(month, "LLLL")}
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={overall ? "border-primary/40" : ""}>
          <CardContent className="space-y-3 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-medium">Общий лимит расходов</p>
                <p className="text-xs text-muted-foreground">
                  Все расходы за месяц
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => openDialog(null)}
                  aria-label="Изменить общий бюджет"
                >
                  <Pencil className="size-3.5" />
                </Button>
                {overall && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive"
                    onClick={() => setDeleting(overall.budget)}
                    aria-label="Удалить общий бюджет"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
            {overall ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span
                    className={`text-lg font-semibold tabular-nums ${
                      overall.percent > 100
                        ? "text-rose-600 dark:text-rose-400"
                        : ""
                    }`}
                  >
                    {formatMoney(overall.spent)}
                  </span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    из {formatMoney(toNumeric(overall.budget.limit_amount))} ·{" "}
                    {overall.percent}%
                  </span>
                </div>
                <Progress
                  value={Math.min(overall.percent, 100)}
                  className={
                    overall.percent > 100 ? "[&>div]:bg-rose-500" : undefined
                  }
                />
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => openDialog(null)}>
                Задать лимит
              </Button>
            )}
          </CardContent>
        </Card>

        {expenseCategories.map((category) => {
          const item = byCategory.get(category.id);
          return (
            <Card key={category.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="truncate font-medium">{category.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => openDialog(category.id)}
                      aria-label={`Изменить бюджет: ${category.name}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    {item && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive"
                        onClick={() => setDeleting(item.budget)}
                        aria-label={`Удалить бюджет: ${category.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
                {item ? (
                  <>
                    <div className="flex items-baseline justify-between">
                      <span
                        className={`text-lg font-semibold tabular-nums ${
                          item.percent > 100
                            ? "text-rose-600 dark:text-rose-400"
                            : ""
                        }`}
                      >
                        {formatMoney(item.spent)}
                      </span>
                      <span className="text-sm text-muted-foreground tabular-nums">
                        из {formatMoney(toNumeric(item.budget.limit_amount))} ·{" "}
                        {item.percent}%
                      </span>
                    </div>
                    <Progress
                      value={Math.min(item.percent, 100)}
                      className={
                        item.percent > 100 ? "[&>div]:bg-rose-500" : undefined
                      }
                    />
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openDialog(category.id)}
                  >
                    Задать лимит
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Бюджет на {formatMonth(month, "LLLL yyyy")}</DialogTitle>
            <DialogDescription>
              {editingCategory === OVERALL
                ? "Лимит на все расходы за месяц"
                : `Лимит для категории «${
                    expenseCategories.find((c) => c.id === editingCategory)?.name
                  }»`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {editingCategory === OVERALL && (
              <div className="space-y-2">
                <Label>Категория</Label>
                <Select value={editingCategory} onValueChange={setEditingCategory}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={OVERALL}>Общий бюджет</SelectItem>
                    {expenseCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="budget-limit">Лимит, ₽</Label>
              <Input
                id="budget-limit"
                type="number"
                min="0.01"
                step="0.01"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder="Например, 30000"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleSave} disabled={isPending}>
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить бюджет?</AlertDialogTitle>
            <AlertDialogDescription>
              Лимит будет удалён, история операций не изменится.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
