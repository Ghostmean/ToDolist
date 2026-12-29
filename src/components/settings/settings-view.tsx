"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Pencil, Plus, Star, Trash2, Wallet } from "lucide-react";
import {
  createAccount,
  deleteAccount,
  setDefaultAccount,
  updateAccount,
} from "@/lib/actions/accounts";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/actions/categories";
import { computeAccountBalances } from "@/lib/analytics";
import { formatMoney } from "@/lib/format";
import type {
  Account,
  Category,
  Transaction,
  TransactionType,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const COLORS = [
  "#22c55e",
  "#10b981",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#f97316",
  "#ef4444",
  "#06b6d4",
  "#64748b",
];

export function SettingsView({
  accounts,
  categories,
  transactions,
}: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
}) {
  const balances = useMemo(
    () => computeAccountBalances(accounts, transactions),
    [accounts, transactions],
  );
  const [isPending, startTransition] = useTransition();

  const [accountDialog, setAccountDialog] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [accountName, setAccountName] = useState("");
  const [accountBalance, setAccountBalance] = useState("0");
  const [accountColor, setAccountColor] = useState(COLORS[0]);
  const [accountDefault, setAccountDefault] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [categoryDialog, setCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryType, setCategoryType] = useState<TransactionType>("expense");
  const [categoryColor, setCategoryColor] = useState(COLORS[9]);

  function openAccountDialog(account: Account | null) {
    setEditingAccount(account);
    setAccountName(account?.name ?? "");
    setAccountBalance(account ? String(account.initial_balance) : "0");
    setAccountColor(account?.color ?? COLORS[0]);
    setAccountDefault(account?.is_default ?? false);
    setFormError(null);
    setAccountDialog(true);
  }

  function saveAccount(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const payload = {
      name: accountName,
      initial_balance: Number(accountBalance),
      color: accountColor,
      is_default: accountDefault,
    };
    startTransition(async () => {
      const result = editingAccount
        ? await updateAccount(editingAccount.id, payload)
        : await createAccount(payload);
      if ("error" in result) {
        setFormError(result.error);
        return;
      }
      toast.success(editingAccount ? "Счёт обновлён" : "Счёт добавлен");
      setAccountDialog(false);
    });
  }

  function confirmDeleteAccount() {
    if (!deletingAccount) return;
    const id = deletingAccount.id;
    startTransition(async () => {
      const result = await deleteAccount(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Счёт удалён");
        setDeletingAccount(null);
      }
    });
  }

  function openCategoryDialog(category: Category | null, type: TransactionType = "expense") {
    setEditingCategory(category);
    setCategoryName(category?.name ?? "");
    setCategoryType(category?.type ?? type);
    setCategoryColor(category?.color ?? COLORS[9]);
    setFormError(null);
    setCategoryDialog(true);
  }

  function saveCategory(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    const payload = {
      name: categoryName,
      type: categoryType,
      color: categoryColor,
      icon: "circle",
    };
    startTransition(async () => {
      const result = editingCategory
        ? await updateCategory(editingCategory.id, payload)
        : await createCategory(payload);
      if ("error" in result) {
        setFormError(result.error);
        return;
      }
      toast.success(editingCategory ? "Категория обновлена" : "Категория добавлена");
      setCategoryDialog(false);
    });
  }

  function confirmDeleteCategory() {
    if (!deletingCategory) return;
    const id = deletingCategory.id;
    startTransition(async () => {
      const result = await deleteCategory(id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Категория удалена");
        setDeletingCategory(null);
      }
    });
  }

  return (
    <Tabs defaultValue="accounts">
      <TabsList className="mb-5">
        <TabsTrigger value="accounts">Счета ({accounts.length})</TabsTrigger>
        <TabsTrigger value="categories">
          Категории ({categories.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="accounts" className="space-y-4">
        <div className="flex justify-end">
          <Button onClick={() => openAccountDialog(null)}>
            <Plus className="size-4" />
            Добавить счёт
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardContent className="flex items-center justify-between gap-3 pt-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: account.color }}
                  >
                    <Wallet className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-medium">{account.name}</p>
                      {account.is_default && (
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Начальный остаток: {formatMoney(account.initial_balance)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold tabular-nums">
                    {formatMoney(balances[account.id] ?? 0)}
                  </span>
                  {!account.is_default && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          const result = await setDefaultAccount(account.id);
                          if ("error" in result) toast.error(result.error);
                          else toast.success("Счёт по умолчанию изменён");
                        })
                      }
                      aria-label="Сделать счётом по умолчанию"
                    >
                      <Star className="size-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => openAccountDialog(account)}
                    aria-label="Редактировать счёт"
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive"
                    onClick={() => setDeletingAccount(account)}
                    aria-label="Удалить счёт"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="categories" className="space-y-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => openCategoryDialog(null, "income")}
          >
            <Plus className="size-4" />
            Доход
          </Button>
          <Button onClick={() => openCategoryDialog(null, "expense")}>
            <Plus className="size-4" />
            Расход
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {categories.map((category) => (
            <Card key={category.id}>
              <CardContent className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="truncate text-sm font-medium">
                    {category.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {category.type === "income" ? "доход" : "расход"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => openCategoryDialog(category)}
                    aria-label="Редактировать категорию"
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive"
                    onClick={() => setDeletingCategory(category)}
                    aria-label="Удалить категорию"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      <Dialog open={accountDialog} onOpenChange={setAccountDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingAccount ? "Редактировать счёт" : "Новый счёт"}
            </DialogTitle>
            <DialogDescription>
              Наличные, банковская карта или другой счёт в рублях
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveAccount} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="account-name">Название</Label>
              <Input
                id="account-name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Например, Тинькофф"
                maxLength={60}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-balance">Начальный остаток, ₽</Label>
              <Input
                id="account-balance"
                type="number"
                step="0.01"
                value={accountBalance}
                onChange={(e) => setAccountBalance(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Цвет</Label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => (
                  <button
                    type="button"
                    key={color}
                    onClick={() => setAccountColor(color)}
                    className="flex size-7 items-center justify-center rounded-full border-2 border-transparent transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      borderColor: accountColor === color ? "var(--foreground)" : "transparent",
                    }}
                    aria-label={`Цвет ${color}`}
                  >
                    {accountColor === color && (
                      <Check className="size-3.5 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={accountDefault}
                onChange={(e) => setAccountDefault(e.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              Счёт по умолчанию
            </label>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAccountDialog(false)}
              >
                Отмена
              </Button>
              <Button type="submit" disabled={isPending}>
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Редактировать категорию" : "Новая категория"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={saveCategory} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category-name">Название</Label>
              <Input
                id="category-name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                maxLength={60}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Тип</Label>
              <Select
                value={categoryType}
                onValueChange={(v) => setCategoryType(v as TransactionType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Расход</SelectItem>
                  <SelectItem value="income">Доход</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Цвет</Label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((color) => (
                  <button
                    type="button"
                    key={color}
                    onClick={() => setCategoryColor(color)}
                    className="flex size-7 items-center justify-center rounded-full border-2 border-transparent transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      borderColor:
                        categoryColor === color ? "var(--foreground)" : "transparent",
                    }}
                    aria-label={`Цвет ${color}`}
                  >
                    {categoryColor === color && (
                      <Check className="size-3.5 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCategoryDialog(false)}
              >
                Отмена
              </Button>
              <Button type="submit" disabled={isPending}>
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deletingAccount !== null}
        onOpenChange={(open) => !open && setDeletingAccount(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить счёт «{deletingAccount?.name}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Удаление возможно только если по счёту нет операций и он не единственный.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteAccount}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deletingCategory !== null}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Удалить категорию «{deletingCategory?.name}»?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Удаление возможно только если категория не используется в операциях и бюджетах.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteCategory}
              disabled={isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  );
}
