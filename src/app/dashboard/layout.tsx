import { Sidebar } from "@/components/sidebar";
import { prisma } from "@/lib/db";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const companyNameSetting = await prisma.systemSetting.findUnique({
    where: { key: "companyName" },
  });
  const companyName = companyNameSetting?.value ?? "KDG Labs";

  return (
    <div className="flex min-h-screen">
      <Sidebar companyName={companyName} />
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}

