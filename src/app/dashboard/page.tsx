export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FolderKanban, Users, BookMarked, CreditCard, Clock, Coins, Wallet } from "lucide-react";
import { OverviewFlowchart } from "@/components/overview-flowchart";

type RecentProject = {
  id: string;
  slug: string;
  name: string;
  color: string;
  paymentFreq: string | null;
  members: { person: { id: string; name: string } }[];
};

type UpcomingPayment = {
  id: string;
  amount: number;
  currency: string;
  dueDate: Date;
  project: { id: string; name: string };
};

export default async function DashboardPage() {
  const [projects, people, prompts, overdue, timeSum, pendingLogs, billedLogs] = await Promise.all([
    prisma.project.count({ where: { status: "active" } }),
    prisma.person.count(),
    prisma.prompt.count(),
    prisma.payment.count({ where: { status: "pending", dueDate: { lt: new Date() } } }),
    prisma.timeLog.aggregate({
      where: { endTime: { not: null } },
      _sum: { durationSec: true },
    }),
    prisma.timeLog.findMany({
      where: { status: "pending", endTime: { not: null } },
      select: { durationSec: true, hourlyRate: true },
    }),
    prisma.timeLog.findMany({
      where: { status: "billed", endTime: { not: null } },
      select: { durationSec: true, hourlyRate: true },
    }),
  ]);

  const totalHours = (timeSum._sum.durationSec || 0) / 3600;

  const totalPendingHoursVal = pendingLogs.reduce((acc, log) => {
    const hrs = (log.durationSec || 0) / 3600;
    const rate = log.hourlyRate || 0;
    return acc + hrs * rate;
  }, 0);

  const totalBilledHoursVal = billedLogs.reduce((acc, log) => {
    const hrs = (log.durationSec || 0) / 3600;
    const rate = log.hourlyRate || 0;
    return acc + hrs * rate;
  }, 0);

  const recentProjects = await prisma.project.findMany({
    where: { status: "active" },
    orderBy: { updatedAt: "desc" },
    take: 5,
    include: { members: { include: { person: true } } },
  });

  const upcoming = await prisma.payment.findMany({
    where: { status: "pending", dueDate: { gte: new Date() } },
    orderBy: { dueDate: "asc" },
    take: 5,
    include: { project: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Visão Geral</h1>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Projetos ativos", value: projects, icon: FolderKanban },
          { label: "Pessoas", value: people, icon: Users },
          { label: "Prompts", value: prompts, icon: BookMarked },
          { label: "Pagamentos vencidos", value: overdue, icon: CreditCard, alert: overdue > 0 },
        ].map(({ label, value, icon: Icon, alert }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${alert ? "text-destructive" : ""}`}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* KPIs de Rastreamento de Horas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Horas Trabalhadas",
            value: `${totalHours.toFixed(2)}h`,
            icon: Clock,
            subtext: "Tempo acumulado nas sessões concluídas"
          },
          {
            label: "A Receber (Por Horas)",
            value: `R$ ${totalPendingHoursVal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
            icon: Coins,
            subtext: "Sessões marcadas como pendente",
            alert: totalPendingHoursVal > 0,
            alertClass: "text-amber-500"
          },
          {
            label: "Faturado (Por Horas)",
            value: `R$ ${totalBilledHoursVal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
            icon: Wallet,
            subtext: "Sessões marcadas como faturado",
            alertClass: "text-emerald-500"
          },
        ].map(({ label, value, icon: Icon, subtext, alert, alertClass }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${alertClass && (alert ?? true) ? alertClass : ""}`}>{value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{subtext}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent projects */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Projetos recentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentProjects.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum projeto ainda.</p>
            )}
            {recentProjects.map((p: RecentProject) => (
              <Link
                key={p.id}
                href={`/dashboard/projects/${p.slug}`}
                className="flex items-center justify-between rounded-md -mx-2 px-2 py-1 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: p.color }}
                  />
                  <span className="text-sm font-medium">{p.name}</span>
                </div>
                <Badge variant="secondary">{p.paymentFreq ?? "—"}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Upcoming payments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Próximos pagamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum pagamento pendente.</p>
            )}
            {upcoming.map((pay: UpcomingPayment) => (
              <div key={pay.id} className="flex items-center justify-between">
                <span className="text-sm">{pay.project.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {pay.currency} {pay.amount.toFixed(2)}
                  </span>
                  <Badge variant="outline">
                    {new Date(pay.dueDate).toLocaleDateString("pt-BR")}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Operation Map (Full Width) */}
      <div className="w-full">
        <OverviewFlowchart />
      </div>
    </div>
  );
}
