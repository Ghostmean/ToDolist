import { getFinanceData } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { SettingsView } from "@/components/settings/settings-view";

export default async function SettingsPage() {
  const { accounts, categories, transactions } = await getFinanceData();

  return (
    <>
      <PageHeader
        title="Настройки"
        description="Счета, категории и параметры учёта"
      />
      <SettingsView
        accounts={accounts}
        categories={categories}
        transactions={transactions}
      />
    </>
  );
}
