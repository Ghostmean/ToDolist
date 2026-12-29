import { getFinanceData } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { FinancesView } from "@/components/finance/finances-view";

export default async function FinancesPage() {
  const { accounts, categories, transactions } = await getFinanceData();

  return (
    <>
      <PageHeader
        title="Операции"
        description="Доходы и расходы по счетам и категориям"
      />
      <FinancesView
        accounts={accounts}
        categories={categories}
        transactions={transactions}
      />
    </>
  );
}
