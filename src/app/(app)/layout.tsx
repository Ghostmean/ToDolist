import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return <AppShell email={data.user?.email}>{children}</AppShell>;
}
