"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CredentialsTab } from "./credentials-tab";
import { LinksTab } from "./links-tab";
import { MembersTab } from "./members-tab";
import { PromptsTab } from "./prompts-tab";
import { PaymentsTab } from "./payments-tab";
import { CalendarClient } from "../calendar/calendar-client";
import { CreditCard, Link2, Users, Info, BookMarked, CalendarDays, Key, Clock } from "lucide-react";
import { TimeLogsTab } from "./time-logs-tab";

type Person = { id: string; name: string; email: string | null; role: string | null };
type Member = { projectId: string; personId: string; role: string; person: Person };
type Credential = { id: string; label: string; username: string | null; password: string; url: string | null; notes: string | null };
type ProjectLink = { id: string; label: string; url: string; category: string; icon: string | null; description: string | null; tags: string[]; screenshot: string | null };
type Project = {
  id: string;
  name: string;
  slug: string;
  color: string;
  status: string;
  description: string | null;
  paymentFreq: string | null;
  paymentAmt: number | null;
  paymentDay: number | null;
  hourlyRate: number | null;
  gcalId: string | null;
  clientId: string;
};
type PromptProject = { id: string; name: string; color: string };
type Prompt = { id: string; title: string; body: string; tags: string[]; model: string | null; updatedAt: Date | string; projects: PromptProject[] };
type CalEvent = {
  id: string; title: string; description: string | null; platform: string | null;
  status: string; scheduledAt: string | Date | null; contentUrl: string | null;
  project: { id: string; name: string; color: string };
};
type Payment = {
  id: string; amount: number; currency: string; dueDate: string | Date;
  paidAt: string | Date | null; status: string; notes: string | null;
};

type Props = {
  project: Project;
  credentials: Credential[];
  links: ProjectLink[];
  members: Member[];
  people: Person[];
  prompts: Prompt[];
  allPrompts: Prompt[];
  events: CalEvent[];
  payments: Payment[];
};

export function ProjectTabs({ project, credentials, links, members, people, prompts, allPrompts, events, payments }: Props) {
  return (
    <Tabs defaultValue="info">
      <TabsList className="print:hidden">
        <TabsTrigger value="info"><Info className="h-4 w-4 mr-1" />Info</TabsTrigger>
        <TabsTrigger value="credentials"><Key className="h-4 w-4 mr-1" />Credenciais</TabsTrigger>
        <TabsTrigger value="links"><Link2 className="h-4 w-4 mr-1" />Links</TabsTrigger>
        <TabsTrigger value="members"><Users className="h-4 w-4 mr-1" />Membros</TabsTrigger>
        <TabsTrigger value="prompts"><BookMarked className="h-4 w-4 mr-1" />Prompts</TabsTrigger>
        <TabsTrigger value="calendar"><CalendarDays className="h-4 w-4 mr-1" />Calendário</TabsTrigger>
        <TabsTrigger value="payments"><CreditCard className="h-4 w-4 mr-1" />Pagamentos</TabsTrigger>
        <TabsTrigger value="time-logs"><Clock className="h-4 w-4 mr-1" />Horas</TabsTrigger>
      </TabsList>

      <TabsContent value="info" className="mt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card: Geral */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <h3 className="font-semibold text-sm border-b pb-2 text-foreground/90">Geral</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Status</p>
                <div className="mt-1">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                    project.status === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
                      : project.status === "archived"
                      ? "bg-muted text-muted-foreground border-border"
                      : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
                  }`}>
                    {project.status === "active" ? "Ativo" : project.status === "archived" ? "Arquivado" : "Inativo"}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Identificador (Slug)</p>
                <p className="font-mono text-xs mt-1 text-foreground/80">{project.slug || "—"}</p>
              </div>
              {project.description && (
                <div className="col-span-2">
                  <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Descrição</p>
                  <p className="mt-1 text-foreground/80 leading-relaxed">{project.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Card: Faturamento */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <h3 className="font-semibold text-sm border-b pb-2 text-foreground/90">Faturamento & Pagamentos</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Frequência</p>
                <p className="font-medium mt-1 text-foreground/85">
                  {project.paymentFreq
                    ? project.paymentFreq.charAt(0).toUpperCase() + project.paymentFreq.slice(1)
                    : "Sem recorrência fixada"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Valor do Contrato</p>
                <p className="font-semibold mt-1 text-foreground/85">
                  {project.paymentAmt && project.paymentAmt > 0
                    ? `R$ ${project.paymentAmt.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                    : "Sob demanda / Variável"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Dia do Pagamento</p>
                <p className="font-medium mt-1 text-foreground/85">
                  {project.paymentDay ? `Dia ${project.paymentDay}` : "Não definido"}
                </p>
              </div>
            </div>
          </div>

          {/* Card: Rastreamento de Horas */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <h3 className="font-semibold text-sm border-b pb-2 text-foreground/90">Rastreamento de Horas</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Valor Cobrado por Hora</p>
                <p className="font-semibold mt-1 text-primary">
                  {project.hourlyRate && project.hourlyRate > 0
                    ? `R$ ${project.hourlyRate.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} / hora`
                    : "Taxa não configurada"}
                </p>
              </div>
            </div>
          </div>

          {/* Card: Integrações */}
          <div className="rounded-xl border bg-card p-5 space-y-4 shadow-xs">
            <h3 className="font-semibold text-sm border-b pb-2 text-foreground/90">Integrações</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2">
                <p className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">Google Calendar (Agenda)</p>
                <p className="font-mono text-xs mt-1 truncate text-foreground/85" title={project.gcalId || ""}>
                  {project.gcalId || "Nenhuma agenda associada"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="credentials" className="mt-4">
        <CredentialsTab projectId={project.id} credentials={credentials} />
      </TabsContent>

      <TabsContent value="links" className="mt-4">
        <LinksTab projectId={project.id} links={links} />
      </TabsContent>

      <TabsContent value="members" className="mt-4">
        <MembersTab projectId={project.id} members={members} people={people} />
      </TabsContent>

      <TabsContent value="prompts" className="mt-4">
        <PromptsTab projectId={project.id} prompts={prompts} allPrompts={allPrompts} clientId={project.clientId} />
      </TabsContent>

      <TabsContent value="calendar" className="mt-4">
        <CalendarClient
          events={events}
          projects={[{ id: project.id, name: project.name, color: project.color }]}
          filterProjectId={project.id}
        />
      </TabsContent>

      <TabsContent value="payments" className="mt-4">
        <PaymentsTab projectId={project.id} payments={payments} project={project} />
      </TabsContent>

      <TabsContent value="time-logs" className="mt-4">
        <TimeLogsTab
          projectId={project.id}
          projectName={project.name}
          projectSlug={project.slug}
          hourlyRate={project.hourlyRate}
        />
      </TabsContent>
    </Tabs>
  );
}
