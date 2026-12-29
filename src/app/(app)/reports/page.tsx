import { getFinanceData } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { ReportsView } from "@/components/reports/reports-view";

export default async function ReportsPage() {
  const { categories, transactions } = await getFinanceData();

  return (
    <>
      <PageHeader title="Отчёты" description="Аналитика доходов и расходов" />
      <ReportsView categories={categories} transactions={transactions} />
    </>
  );
}
