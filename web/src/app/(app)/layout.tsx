import { AppShell } from "@/components/AppShell";
import { requireUserId } from "@/lib/session";

/** Telas do app: exigem login e mostram a navegação. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUserId();
  return <AppShell>{children}</AppShell>;
}
