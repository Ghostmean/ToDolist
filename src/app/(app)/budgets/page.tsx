import { getFinanceData } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { BudgetsView } from "@/components/budgets/budgets-view";

export default async function BudgetsPage() {
  const { budgets, categories, transactions } = await getFinanceData();

  return (
    <>
      <PageHeader
        title="Бюджеты"
        description="Лимиты расходов на месяц по категориям и общий"
      />
      <BudgetsView
        budgets={budgets}
        categories={categories}
        transactions={transactions}
      />
    </>
  );
}
