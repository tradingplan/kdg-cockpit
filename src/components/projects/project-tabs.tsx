"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CredentialsTab } from "./credentials-tab";
import { LinksTab } from "./links-tab";
import { MembersTab } from "./members-tab";
import { PromptsTab } from "./prompts-tab";
import { PaymentsTab } from "./payments-tab";
import { CalendarClient } from "../calendar/calendar-client";
import { CreditCard, Link2, Users, Info, BookMarked, CalendarDays, Key } from "lucide-react";

type Person = { id: string; name: string; email: string | null; role: string | null };
type Member = { projectId: string; personId: string; role: string; person: Person };
type Credential = { id: string; label: string; username: string | null; password: string; url: string | null; notes: string | null };
type ProjectLink = { id: string; label: string; url: string; category: string; icon: string | null };
type Project = { id: string; name: string; color: string; paymentFreq: string | null; paymentAmt: number | null; paymentDay: number | null };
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
      <TabsList>
        <TabsTrigger value="info"><Info className="h-4 w-4 mr-1" />Info</TabsTrigger>
        <TabsTrigger value="credentials"><Key className="h-4 w-4 mr-1" />Credenciais</TabsTrigger>
        <TabsTrigger value="links"><Link2 className="h-4 w-4 mr-1" />Links</TabsTrigger>
        <TabsTrigger value="members"><Users className="h-4 w-4 mr-1" />Membros</TabsTrigger>
        <TabsTrigger value="prompts"><BookMarked className="h-4 w-4 mr-1" />Prompts</TabsTrigger>
        <TabsTrigger value="calendar"><CalendarDays className="h-4 w-4 mr-1" />Calendário</TabsTrigger>
        <TabsTrigger value="payments"><CreditCard className="h-4 w-4 mr-1" />Pagamentos</TabsTrigger>
      </TabsList>

      <TabsContent value="info" className="mt-4">
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          {project.paymentFreq && (
            <div><p className="text-muted-foreground text-xs uppercase tracking-wide">Frequência</p><p className="font-medium capitalize">{project.paymentFreq}</p></div>
          )}
          {project.paymentAmt && (
            <div><p className="text-muted-foreground text-xs uppercase tracking-wide">Valor</p><p className="font-medium">R$ {project.paymentAmt.toFixed(2)}</p></div>
          )}
          {project.paymentDay && (
            <div><p className="text-muted-foreground text-xs uppercase tracking-wide">Dia pagamento</p><p className="font-medium">Dia {project.paymentDay}</p></div>
          )}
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
        <PromptsTab projectId={project.id} prompts={prompts} allPrompts={allPrompts} />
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
    </Tabs>
  );
}
