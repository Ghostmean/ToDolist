import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

const moneyFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatMoney(value: number | string, currency = "₽"): string {
  return `${moneyFormatter.format(Number(value))} ${currency}`;
}

export function formatDate(value: string | null, pattern = "d MMM yyyy"): string {
  if (!value) return "—";
  try {
    return format(parseISO(value), pattern, { locale: ru });
  } catch {
    return value;
  }
}

export function formatMonth(value: string, pattern = "LLLL yyyy"): string {
  try {
    const result = format(parseISO(value), pattern, { locale: ru });
    return result.charAt(0).toUpperCase() + result.slice(1);
  } catch {
    return value;
  }
}

export function currentMonth(): string {
  return format(new Date(), "yyyy-MM-01");
}

export function toNumeric(value: string | number | null | undefined): number {
  if (typeof value === "number") return value;
  if (!value) return 0;
  return Number(value);
}
