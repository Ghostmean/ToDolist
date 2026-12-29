"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  createTransaction,
  updateTransaction,
} from "@/lib/actions/transactions";
import type {
  Account,
  Category,
  Transaction,
  TransactionType,
} from "@/lib/domain";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  categories: Category[];
  transaction?: Transaction | null;
  defaultAccountId?: string;
  defaultType?: TransactionType;
};

export function TransactionDialog(props: DialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && (
        <TransactionForm key={props.transaction?.id ?? "new"} {...props} />
      )}
    </Dialog>
  );
}

function TransactionForm({
  onOpenChange,
  accounts,
  categories,
  transaction,
  defaultAccountId,
  defaultType = "expense",
}: DialogProps) {
  const initialType = transaction?.type ?? defaultType;
  const [type, setType] = useState<TransactionType>(initialType);
  const [accountId, setAccountId] = useState(
    transaction?.account_id ??
      defaultAccountId ??
      accounts.find((a) => a.is_default)?.id ??
      accounts[0]?.id ??
      "",
  );
  const [categoryId, setCategoryId] = useState(
    categories.find(
      (c) => c.id === transaction?.category_id && c.type === initialType,
    )?.id ??
      categories.find((c) => c.type === initialType)?.id ??
      "",
  );
  const [amount, setAmount] = useState(
    transaction ? String(transaction.amount) : "",
  );
  const [occurredOn, setOccurredOn] = useState(
    transaction?.occurred_on ?? format(new Date(), "yyyy-MM-dd"),
  );
  const [note, setNote] = useState(transaction?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredCategories = categories.filter((c) => c.type === type);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      account_id: accountId,
      category_id: categoryId,
      type,
      amount: Number(amount),
      occurred_on: occurredOn,
      note,
    };

    startTransition(async () => {
      const result = transaction
        ? await updateTransaction(transaction.id, payload)
        : await createTransaction(payload);

      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success(transaction ? "Операция обновлена" : "Операция добавлена");
      onOpenChange(false);
    });
  }

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {transaction ? "Редактировать операцию" : "Новая операция"}
        </DialogTitle>
        <DialogDescription>
          Укажите сумму, счёт и категорию операции
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={type === "expense" ? "default" : "outline"}
            onClick={() => {
              setType("expense");
              setCategoryId(
                categories.find((c) => c.type === "expense")?.id ?? "",
              );
            }}
          >
            Расход
          </Button>
          <Button
            type="button"
            variant={type === "income" ? "default" : "outline"}
            onClick={() => {
              setType("income");
              setCategoryId(
                categories.find((c) => c.type === "income")?.id ?? "",
              );
            }}
          >
            Доход
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tx-amount">Сумма, ₽</Label>
          <Input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="tx-category">Категория</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="tx-category" className="w-full">
                <SelectValue placeholder="Выберите" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-account">Счёт</Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger id="tx-account" className="w-full">
                <SelectValue placeholder="Выберите" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tx-date">Дата</Label>
          <Input
            id="tx-date"
            type="date"
            value={occurredOn}
            onChange={(e) => setOccurredOn(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tx-note">Примечание</Label>
          <Textarea
            id="tx-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Необязательно"
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Отмена
          </Button>
          <Button type="submit" disabled={isPending}>
            {transaction ? "Сохранить" : "Добавить"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
