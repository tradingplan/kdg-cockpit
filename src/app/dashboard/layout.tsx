import { Sidebar } from "@/components/sidebar";
import { prisma } from "@/lib/db";
import { TimerProvider } from "@/components/providers/timer-provider";
import { GlobalTimerWidget } from "@/components/providers/global-timer-widget";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let companyName = "KDG Labs";
  try {
    const companyNameSetting = await prisma.systemSetting.findUnique({
      where: { key: "companyName" },
    });
    if (companyNameSetting?.value) {
      companyName = companyNameSetting.value;
    }
  } catch (err) {
    console.warn("Error fetching companyName from DB:", err);
  }

  const hasLocalVault = !!process.env.OBSIDIAN_VAULT_PATH;

  return (
    <TimerProvider>
      <div className="flex min-h-screen">
        <Sidebar companyName={companyName} hasLocalVault={hasLocalVault} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
      <GlobalTimerWidget />
    </TimerProvider>
  );
}


